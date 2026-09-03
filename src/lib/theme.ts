/**
 * Which visual world a screen is painted in.
 *
 * Every colour that differs between the two lives in CSS custom properties
 * under `[data-theme]` in globals.css, so components read tokens
 * (`var(--th-accent)`) and never branch on the theme themselves. Adding a
 * third theme should be a block of CSS and a string here.
 */
export type Theme = "noir" | "cyber_cia";

export const THEMES: Theme[] = ["noir", "cyber_cia"];

export const DEFAULT_THEME: Theme = "noir";

export const THEME_LABELS: Record<Theme, string> = {
  noir: "1947 · PAPER AND FOG",
  cyber_cia: "CIA · TERMINAL",
};

/**
 * The cookie is not the source of truth — the storyline is. It exists so the
 * server can paint the first frame in the right colours, because localStorage
 * is not readable during SSR and a wrong first paint is a visible flash.
 * Client code writes it whenever the resolved theme changes.
 */
export const THEME_COOKIE = "mn_theme";

export function isTheme(value: unknown): value is Theme {
  return value === "noir" || value === "cyber_cia";
}

/** Anything unrecognised — an old cookie, a hand-typed query — reads as noir. */
export function coerceTheme(value: unknown): Theme {
  return isTheme(value) ? value : DEFAULT_THEME;
}

/**
 * Which world to paint.
 *
 * `storyline` is what the case being played asks for, and wins whenever there
 * is one — everyone at one table has to see the same thing. `house` is the
 * game manager's setting for the front door, from app_settings, used when
 * nobody is on a case. `last` is the cookie, i.e. whatever was painted
 * before, and only stands in while the other two are still loading.
 *
 * `override` is an admin's own look-at-the-other-one switch and outranks the
 * lot. It is deliberately not offered to players: the entrance is the
 * manager's to set, not something the last person to click decides. See
 * supabase/schema-v14.sql.
 */
export function resolveTheme(
  override: Theme | null,
  storyline: Theme | null,
  house: Theme | null,
  last: Theme | null,
): Theme {
  return override ?? storyline ?? house ?? last ?? DEFAULT_THEME;
}

/** Mirror the resolved theme onto <html> and into the cookie, in that order. */
export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  if (document.documentElement.dataset.theme !== theme) {
    document.documentElement.dataset.theme = theme;
  }
  // A year, path-wide, lax: it is a display preference, never read for auth.
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}
