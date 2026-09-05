import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Special_Elite, Courier_Prime } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import SessionProvider from "@/components/SessionProvider";
import FogTransition from "@/components/FogTransition";
import Ambience from "@/components/Ambience";
import BadgeIntake from "@/components/BadgeIntake";
import ThemeProvider from "@/components/ThemeProvider";
import { coerceTheme, DEFAULT_THEME, THEME_COOKIE } from "@/lib/theme";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const specialElite = Special_Elite({
  variable: "--font-special-elite",
  weight: "400",
  subsets: ["latin"],
});

const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mystery Nights",
  description: "An investigation. Bring your own conclusions.",
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
  width: "device-width",
  initialScale: 1,
  // The pinboard has its own pan/zoom, but the rest of the app should still
  // let people pinch to read.
  maximumScale: 5,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The theme has to be on <html> in the very first byte the server sends.
  // localStorage is not readable during SSR, so a client-only resolve would
  // paint noir, hydrate, and visibly snap to the other theme on every load.
  //
  // The house setting is read here rather than in the browser so that even a
  // visitor with no cookie — a first arrival, the projector at an event —
  // gets the manager's entrance on the first frame instead of a flash of
  // noir. It is a public row, so this works signed out.
  const [cookieStore, supabase] = await Promise.all([cookies(), createClient()]);

  const { data: house, error: houseError } = await supabase
    .from("app_settings")
    .select("landing_theme")
    .maybeSingle();

  // Say so, loudly. Swallowing this error is worse than it looks: the theme
  // falls back to the cookie, and ThemeProvider then writes the resolved
  // theme *back* to that cookie — so whatever it already said gets pinned,
  // and the control room appears to have stopped working. The symptom is a
  // front door that snaps back on every refresh with nothing in the console
  // to explain it.
  if (houseError) {
    console.error(
      "[mn] could not read app_settings.landing_theme — the front door is " +
        "falling back to the mn_theme cookie and the control room's setting " +
        "will look like it is being ignored. Run supabase/schema-v14.sql. " +
        "Postgres said: " +
        houseError.message,
    );
  }

  // The cookie is the fallback, not the answer: it is a mirror of whatever
  // was resolved last time, and only matters while app_settings is
  // unreadable.
  const cookieTheme = cookieStore.get(THEME_COOKIE)?.value;
  const houseTheme = house?.landing_theme ?? cookieTheme ?? DEFAULT_THEME;
  const theme = coerceTheme(houseTheme);

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${specialElite.variable} ${courierPrime.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[var(--th-night)]">
        <SessionProvider>
          <ThemeProvider initialTheme={theme} houseTheme={coerceTheme(house?.landing_theme ?? theme)}>
            <Ambience />
            <BadgeIntake />
            <FogTransition>{children}</FogTransition>
          </ThemeProvider>
        </SessionProvider>
        <Analytics />
      </body>
    </html>
  );
}
