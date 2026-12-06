import { useConvex, useQuery } from "convex/react";
import { anyApi } from "convex/server";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  clearSessionToken,
  readSessionToken,
  saveSessionToken,
} from "@/services/session-storage";
import { clearAppMode } from "@/services/app-mode-storage";

export type SessionUser = {
  _id: string;
  firstName: string;
  lastName: string;
  phone: string;
};

type SessionContextValue = {
  user: SessionUser | null;
  /** Present when the user has a stored Convex session (for authenticated queries). */
  sessionToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isProfileComplete: boolean;
  requestOtp: (phone: string) => Promise<{ devOtp?: string }>;
  verifyOtp: (phone: string, code: string) => Promise<SessionUser>;
  completeProfile: (profile: { firstName: string; lastName: string }) => Promise<SessionUser>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const convex = useConvex();
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [optimisticUser, setOptimisticUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await readSessionToken();
      if (!active) return;
      setSessionToken(saved ?? null);
      setBootstrapped(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const viewer = useQuery(
    anyApi.auth.viewer,
    bootstrapped && sessionToken ? { token: sessionToken } : "skip",
  );
  const resolvedViewerUser: SessionUser | null = viewer
    ? {
        _id: String(viewer._id),
        firstName: viewer.firstName,
        lastName: viewer.lastName,
        phone: viewer.phone,
      }
    : null;
  const user = resolvedViewerUser ?? optimisticUser;

  const requestOtp = useCallback(
    async (phone: string) => {
      const res = await convex.mutation(anyApi.auth.requestOtp, { phone });
      return { devOtp: res.devOtp };
    },
    [convex],
  );

  const verifyOtp = useCallback(
    async (phone: string, code: string) => {
      const result = await convex.mutation(anyApi.auth.verifyOtp, { phone, code });
      await saveSessionToken(result.token);
      setSessionToken(result.token);
      const nextUser = {
        _id: String(result.user._id),
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        phone: result.user.phone,
      };
      setOptimisticUser(nextUser);
      return nextUser;
    },
    [convex],
  );

  const completeProfile = useCallback(
    async ({ firstName, lastName }: { firstName: string; lastName: string }) => {
      if (!sessionToken) throw new Error("Missing session. Please sign in again.");
      const result = await convex.mutation(anyApi.auth.updateProfile, {
        token: sessionToken,
        firstName,
        lastName,
      });
      const nextUser = {
        _id: String(result.user._id),
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        phone: result.user.phone,
      };
      setOptimisticUser(nextUser);
      return nextUser;
    },
    [convex, sessionToken],
  );

  const signOut = useCallback(async () => {
    try {
      if (sessionToken) {
        await convex.mutation(anyApi.auth.signOut, { token: sessionToken });
      }
    } finally {
      await clearSessionToken();
      setSessionToken(null);
      setOptimisticUser(null);
    }
  }, [convex, sessionToken]);

  const deleteAccount = useCallback(async () => {
    if (!sessionToken) {
      throw new Error("Missing session. Please sign in again.");
    }
    await convex.mutation(anyApi.auth.deleteAccount, { token: sessionToken });
    await clearSessionToken();
    await clearAppMode();
    setSessionToken(null);
    setOptimisticUser(null);
  }, [convex, sessionToken]);

  const isLoading =
    !bootstrapped ||
    (sessionToken !== null && viewer === undefined && optimisticUser === null);
  const isProfileComplete = Boolean(user?.firstName.trim() && user?.lastName.trim());

  const value = useMemo(
    () => ({
      user,
      sessionToken,
      isLoading,
      isAuthenticated: user !== null,
      isProfileComplete,
      requestOtp,
      verifyOtp,
      completeProfile,
      signOut,
      deleteAccount,
    }),
    [
      completeProfile,
      deleteAccount,
      isLoading,
      isProfileComplete,
      requestOtp,
      sessionToken,
      signOut,
      user,
      verifyOtp,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return ctx;
}
