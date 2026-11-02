"use client";

import RahasyaLanding from "@/components/rahasya/RahasyaLanding";
import { RAHASYA_NAGAR, TEMPLE_WALK } from "@/components/rahasya/Hero";
import type { Player, Session } from "@/lib/types";
import type { Settings } from "@/lib/settings";
import type { Theme } from "@/lib/theme";

/**
 * The front door for the Indian themes: a filmed opening played by the
 * scroll (src/components/rahasya/), ending on the same words and buttons
 * as 1947's door and the same line saying who is signed in. Modern India
 * walks onto a railway platform at night; Old India walks to a temple at
 * dusk.
 */
export default function IndianLanding({
  theme,
  onEnter,
  onQuit,
  user,
  player,
  session,
  loading,
}: {
  theme: Theme;
  onEnter: () => void;
  onQuit: () => void;
  user: unknown;
  player: Player | null;
  session: Session | null;
  loading: boolean;
  settings: Settings;
}) {
  const enter = user ? (session ? "RESUME CASE" : "ENTER TABLE") : "ENTER GAME";
  const signedIn = loading ? "" : player ? `SIGNED IN AS ${player.name.toUpperCase()}` : "";

  return (
    <RahasyaLanding
      film={theme === "pichwai" ? TEMPLE_WALK : RAHASYA_NAGAR}
      look={theme === "pichwai" ? "temple" : undefined}
      enter={enter}
      signedIn={signedIn}
      onEnter={onEnter}
      onQuit={onQuit}
    />
  );
}
