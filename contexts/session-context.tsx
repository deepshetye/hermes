import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/lib/supabase";
import { clearAppMode } from "@/services/app-mode-storage";

export type SessionUser = {
  _id: string;
  firstName: string;
  lastName: string;
  phone: string;
};

type SessionContextValue = {
  user: SessionUser | null;
  /** Supabase access token — present while signed in. */
  sessionToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isProfileComplete: boolean;
  /** No-code login: the phone number IS the account (dev stand-in, unverified). */
  signInWithPhone: (phone: string) => Promise<SessionUser>;
  completeProfile: (profile: {
    firstName: string;
    lastName: string;
  }) => Promise<SessionUser>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function userFromSession(session: Session | null): SessionUser | null {
  if (!session?.user) return null;
  const m = session.user.user_metadata ?? {};
  return {
    _id: session.user.id,
    firstName: str(m.firstName),
    lastName: str(m.lastName),
    phone: str(m.phone),
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setBootstrapped(true);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setBootstrapped(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const user = userFromSession(session);

  const signInWithPhone = useCallback(
    async (phone: string): Promise<SessionUser> => {
      if (!supabase) throw new Error("Supabase is not configured yet.");
      const normalized = phone.replace(/\D/g, "");
      if (!normalized) throw new Error("Enter a valid phone number.");

      // Deterministic credentials keyed off the phone — same number, same account.
      const email = `${normalized}@phone.produx.app`;
      const password = `produx:${normalized}:v1`;

      const signIn = await supabase.auth.signInWithPassword({ email, password });
      let next = signIn.data.session;

      if (signIn.error) {
        // First time for this number — create the account.
        const signUp = await supabase.auth.signUp({
          email,
          password,
          options: { data: { phone: normalized } },
        });
        if (signUp.error) throw signUp.error;
        next = signUp.data.session;
        if (!next) {
          throw new Error(
            "Disable “Confirm email” in Supabase Auth settings to allow instant sign-in.",
          );
        }
      }

      setSession(next);
      const u = userFromSession(next);
      if (!u) throw new Error("Sign-in failed. Please try again.");
      return u;
    },
    [],
  );

  const completeProfile = useCallback(
    async ({ firstName, lastName }: { firstName: string; lastName: string }) => {
      if (!supabase) throw new Error("Supabase is not configured yet.");
      const { error } = await supabase.auth.updateUser({
        data: { firstName, lastName },
      });
      if (error) throw error;
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
      const u = userFromSession(data.session);
      if (!u) throw new Error("Could not update profile.");
      return u;
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    // A client can't delete its own auth user (needs service_role). For now we
    // sign out + clear local state; wire a real delete via an Edge Function later.
    if (supabase) await supabase.auth.signOut();
    await clearAppMode();
    setSession(null);
  }, []);

  const isProfileComplete = Boolean(
    user?.firstName.trim() && user?.lastName.trim(),
  );

  const value = useMemo(
    () => ({
      user,
      sessionToken: session?.access_token ?? null,
      isLoading: !bootstrapped,
      isAuthenticated: user !== null,
      isProfileComplete,
      signInWithPhone,
      completeProfile,
      signOut,
      deleteAccount,
    }),
    [
      user,
      session,
      bootstrapped,
      isProfileComplete,
      signInWithPhone,
      completeProfile,
      signOut,
      deleteAccount,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used within SessionProvider");
  }
  return ctx;
}
