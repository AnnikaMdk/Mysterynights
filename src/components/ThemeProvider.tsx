"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import { applyTheme, resolveTheme, type Theme } from "@/lib/theme";
import CaseLook from "@/components/CaseLook";

type ThemeValue = {
  /** The theme in force: the case's, or the house setting at the front door. */
  theme: Theme;
  /**
   * Whether this account may preview the other world. Admins only, and a
   * preview is ephemeral — there is no stored override any more.
   */
  canPreview: boolean;
};

const ThemeContext = createContext<ThemeValue>({
  theme: "noir",
  canPreview: false,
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
  const { storylineTheme, isAdmin } = useSession();

  const pathname = usePathname();
  // The front door is the house setting's, even for a player on a case: the
  // manager picks it on purpose, and it should not settle back to the case's
  // world a moment after it loads. The case's world starts at the desk.
  const frontDoor = pathname === "/";
  const theme = frontDoor ? houseTheme : resolveTheme(storylineTheme, houseTheme, initialTheme);

  // Again on every new page, not only when the theme changes. The front
  // door's preview and /preview/theme repaint <html> without saving it, and
  // with [theme] alone nothing painted the real theme back when the player
  // moved on: RESUME CASE after previewing Old India drew the CIA desk in
  // Old India's colours, cream text on cream paper.
  //
  // The cookie remembers the game's theme for the next first frame, so the
  // front door does not write it: the server paints the front door from the
  // house setting anyway.
  useEffect(() => {
    applyTheme(theme, { persist: !frontDoor });
  }, [theme, pathname, frontDoor]);

  const value = useMemo(
    () => ({ theme, canPreview: isAdmin }),
    [theme, isAdmin],
  );

  return (
    <ThemeContext.Provider value={value}>
      {/* A case's own colours and fonts over its preset, if it has any. */}
      <CaseLook />
      {children}
    </ThemeContext.Provider>
  );
}
