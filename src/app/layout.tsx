import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Special_Elite, Courier_Prime, Tiro_Devanagari_Hindi, Noto_Serif, Yatra_One, Mukta, Teko, Rozha_One, Kalam, Marcellus } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import SessionProvider from "@/components/SessionProvider";
import FogTransition from "@/components/FogTransition";
import Ambience from "@/components/Ambience";
import BadgeIntake from "@/components/BadgeIntake";
import ThemeProvider from "@/components/ThemeProvider";
import { coerceTheme, DEFAULT_THEME, FRONT_DOOR_HEADER, THEME_COOKIE } from "@/lib/theme";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";
// After globals.css on purpose: same layers, so at equal specificity it wins.
import "./themes/indian.css";
import "./themes/bazaar.css";
import "./themes/rahasya.css";
import "./themes/station.css";
import "./themes/station-rooms.css";
import "./themes/temple.css";
import "./themes/temple-rooms.css";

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

// The Indian themes' faces. Not preloaded: most nights are played in the
// other two worlds, and a font nobody uses should not cost the first paint.
// Each one covers Devanagari as well as Latin.
const tiro = Tiro_Devanagari_Hindi({
  variable: "--font-tiro",
  weight: "400",
  subsets: ["latin", "devanagari"],
  preload: false,
});

const notoSerif = Noto_Serif({
  variable: "--font-noto-serif",
  subsets: ["latin"],
  preload: false,
});

// Modern India's headings: the hand-painted lettering of a shop sign.
const yatra = Yatra_One({
  variable: "--font-yatra",
  weight: "400",
  subsets: ["latin", "devanagari"],
  preload: false,
});

const mukta = Mukta({
  variable: "--font-mukta",
  weight: ["400", "600"],
  subsets: ["latin", "devanagari"],
  preload: false,
});

// Rahasya Nagar's title: the tall, narrow letters of a railway sign.
const teko = Teko({
  variable: "--font-teko",
  weight: ["500", "600"],
  subsets: ["latin", "devanagari"],
  preload: false,
});

// Old India's front-door title: a high-contrast display face drawn for
// Devanagari and Latin alike.
const rozha = Rozha_One({
  variable: "--font-rozha",
  weight: "400",
  subsets: ["latin", "devanagari"],
  preload: false,
});

// Handwriting on the Indian desks: a hand written across files and tags.
const kalam = Kalam({
  variable: "--font-kalam",
  weight: ["400", "700"],
  subsets: ["latin", "devanagari"],
  preload: false,
});

// The buttons on Old India's front door: carved capitals, like a temple
// inscription, readable over the lit gate.
const marcellus = Marcellus({
  variable: "--font-marcellus",
  weight: "400",
  subsets: ["latin"],
  preload: false,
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
  const [cookieStore, headerStore, supabase] = await Promise.all([cookies(), headers(), createClient()]);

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

  // The first frame is the theme this browser resolved last time, which is
  // the case's theme for a player on a case. Painting the house setting
  // first instead flashed the front door's world on every reload: a player
  // on a CIA case with Modern India as the house setting got the train,
  // then the terminal. The cookie can no longer be pinned by a preview
  // (previews never write it), and ThemeProvider writes it again on every
  // page, so a changed house setting shows from the next frame for anyone
  // not on a case. A first arrival, with no cookie, gets the house setting.
  //
  // The front door itself is always the house setting: that is what the
  // manager picks for it, and a player on a case gets the case's world from
  // the desk on. proxy.ts marks a request for the front door.
  const cookieTheme = cookieStore.get(THEME_COOKIE)?.value;
  const houseTheme = coerceTheme(house?.landing_theme ?? cookieTheme ?? DEFAULT_THEME);
  const frontDoor = headerStore.get(FRONT_DOOR_HEADER) === "1";
  const theme = frontDoor ? houseTheme : coerceTheme(cookieTheme ?? houseTheme);

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${specialElite.variable} ${courierPrime.variable} ${tiro.variable} ${notoSerif.variable} ${yatra.variable} ${mukta.variable} ${teko.variable} ${rozha.variable} ${kalam.variable} ${marcellus.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[var(--th-night)]">
        <SessionProvider>
          <ThemeProvider initialTheme={theme} houseTheme={houseTheme}>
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
