"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import { applyTheme, resolveTheme, type Theme } from "@/lib/theme";

type ThemeValue = {
  /** The theme actually in force right now. */
  theme: Theme;
  /**
   * Set an admin's own override; null hands control back to the case and the
   * house setting. A no-op for a player — see canOverride.
   */
  setOverride: (theme: Theme | null) => void;
  /** Whether this account may switch worlds by hand. Admins only. */
  canOverride: boolean;
};

const ThemeContext = createContext<ThemeValue>({
  theme: "noir",
  setOverride: () => {},
  canOverride: false,
});

export const useTheme = () => useContext(ThemeContext);

/**
 * Resolves the three inputs to one theme, and keeps <html data-theme> and the
 * mn_theme cookie in step with it.
 *
 * `initialTheme` is what the server already painted, read from the cookie in
 * the root layout. It matters because the other two inputs are unreadable
 * during SSR — localStorage isn't there and Supabase hasn't answered — so
 * without it the server resolves noir, the client resolves something else,
 * and React reports a hydration mismatch a frame after paint.
 *
 * Screens must not sniff the DOM for the current theme. Reading
 * document.documentElement during render is impure and diverges between
 * server and client in exactly the way this component exists to prevent.
 * Call useTheme() instead.
 */
export default function ThemeProvider({
  initialTheme,
  houseTheme,
  children,
}: {
  /** What the server already painted, from app_settings or the cookie. */
  initialTheme: Theme;
  /** The game manager's setting for the front door, from app_settings. */
  houseTheme: Theme;
  children: React.ReactNode;
}) {
  const { settings, update } = useSettings();
  const { storylineTheme, isAdmin } = useSession();

  // A stored override from an account that is no longer an admin is ignored
  // rather than cleared — demoting someone should not silently rewrite what
  // is in their browser, and it stops applying either way.
  const override = isAdmin ? settings.theme : null;

  const theme = resolveTheme(override, storylineTheme, houseTheme, initialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      canOverride: isAdmin,
      setOverride: (next: Theme | null) => {
        if (!isAdmin) return;
        update({ theme: next });
      },
    }),
    [theme, isAdmin, update],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
