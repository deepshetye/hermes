import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

import { lightTheme, type Theme, type ThemeMode } from "@/constants/theme/tokens";

type ThemePreference = ThemeMode | "system";

export type { ThemePreference };

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  themePreference: ThemePreference;
  setThemePreference: (preference: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ProduxThemeProvider({ children }: { children: ReactNode }) {
  const setThemePreference = useCallback(async (_preference: ThemePreference) => {
    // Dark mode is disabled — preference is ignored for now.
  }, []);

  const toggleTheme = useCallback(() => {
    // Dark mode is disabled.
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: lightTheme,
      isDark: false,
      themePreference: "light",
      setThemePreference,
      toggleTheme,
    }),
    [setThemePreference, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ProduxThemeProvider");
  }
  return ctx;
}
