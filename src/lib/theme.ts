/**
 * Which visual world a screen is painted in.
 *
 * Every colour that differs between the two lives in CSS custom properties
 * under `[data-theme]` in globals.css, so components read tokens
 * (`var(--th-accent)`) and never branch on the theme themselves. Adding a
 * third theme should be a block of CSS and a string here.
 */
export type Theme = "noir" | "cyber_cia" | "pichwai" | "bazaar";

export const THEMES: Theme[] = ["noir", "cyber_cia", "pichwai", "bazaar"];

export const DEFAULT_THEME: Theme = "noir";

export const THEME_LABELS: Record<Theme, string> = {
  noir: "1947 · PAPER AND FOG",
  cyber_cia: "CIA · TERMINAL",
  pichwai: "OLD INDIA · PICHWAI",
  bazaar: "MODERN INDIA · BAZAAR",
};

/**
 * How a screen arrives. The two older worlds come out of fog. Old India
 * arrives behind a pass of falling leaves (src/components/leaves); modern
 * India behind a local train rushing past (src/components/train).
 */
export function arrivalOf(theme: Theme): "fog" | "leaves" | "train" {
  if (theme === "pichwai") return "leaves";
  if (theme === "bazaar") return "train";
  return "fog";
}

/**
 * The cookie is not the source of truth — the storyline is. It exists so the
 * server can paint the first frame in the right colours, because localStorage
 * is not readable during SSR and a wrong first paint is a visible flash.
 * Client code writes it whenever the resolved theme changes.
 */
export const THEME_COOKIE = "mn_theme";

/**
 * Set by proxy.ts on a request for the front door, so the root layout paints
 * the house theme there rather than the case's. See layout.tsx.
 */
export const FRONT_DOOR_HEADER = "x-mn-front-door";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as string[]).includes(value);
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
 * There is deliberately no stored per-browser override. There was one, and it
 * was a mistake: it outranked both of the above and never expired, so one
 * click on the landing page's preview button pinned a theme in that browser
 * and the control room appeared to stop working. The preview is now ephemeral
 * state on the landing page, forgotten on reload. See resolveTheme's only
 * callers — nothing else may add an input to this.
 */
export function resolveTheme(
  storyline: Theme | null,
  house: Theme | null,
  last: Theme | null,
): Theme {
  return storyline ?? house ?? last ?? DEFAULT_THEME;
}

/**
 * Mirror a theme onto <html>, and optionally into the cookie.
 *
 * `persist` is false for a preview: the tokens have to switch so the screen
 * actually changes, but nothing about it may outlive the page. Writing the
 * cookie there is what made a preview look permanent.
 */
export function applyTheme(theme: Theme, { persist = true } = {}) {
  if (typeof document === "undefined") return;
  if (document.documentElement.dataset.theme !== theme) {
    document.documentElement.dataset.theme = theme;
  }
  if (!persist) return;
  // A year, path-wide, lax: it is a display preference, never read for auth.
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}
