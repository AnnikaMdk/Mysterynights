"use client";

import LeafCanvas from "@/components/leaves/LeafCanvas";
import RahasyaLanding from "@/components/rahasya/RahasyaLanding";
import type { Player, Session } from "@/lib/types";
import type { Settings } from "@/lib/settings";
import type { Theme } from "@/lib/theme";

/**
 * The front door for the Indian themes.
 *
 * The same door as 1947 — the same words, the same two buttons, the same
 * line saying who is signed in — without the clock and the fog. In Old
 * India a few leaves drift across it, on the field kit's fog switch, and
 * hold still for reduced motion. Modern India has its own front door,
 * Rahasya Nagar's opening (src/components/rahasya/).
 */
export default function IndianLanding({
  theme,
  onEnter,
  onQuit,
  user,
  player,
  session,
  loading,
  settings,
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
  const signedIn = loading
    ? ""
    : player
      ? `SIGNED IN AS ${player.name.toUpperCase()}`
      : "";

  if (theme === "bazaar") {
    return (
      <RahasyaLanding
        enter={enter}
        signedIn={signedIn}
        onEnter={onEnter}
        onQuit={onQuit}
      />
    );
  }

  return (
    <div className="desk landing relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="lamp-glow pointer-events-none absolute inset-0"
      />
      {settings.fog && theme === "pichwai" && (
        <LeafCanvas
          key={theme}
          theme={theme}
          mode="drift"
          className="z-0 opacity-70"
        />
      )}
      {settings.grain && (
        <div
          aria-hidden
          className="grain pointer-events-none absolute inset-0 z-10"
        />
      )}

      <div className="relative z-20 flex min-h-screen flex-col items-center justify-center px-5 py-16 sm:px-6">
        <span
          aria-hidden
          className="mb-8 block h-px w-24 bg-[var(--th-accent-soft)]"
        />

        <h1 className="typewriter text-center text-[clamp(2.2rem,8vw,4.2rem)] leading-tight text-[var(--th-text-bright)]">
          MYSTERY NIGHTS
        </h1>
        <p className="mt-4 max-w-md text-center text-[15px] leading-relaxed text-[var(--th-text-dim)]">
          SOMEBODY IS ALWAYS LYING. EVERYTHING ELSE FOLLOWS FROM THAT.
        </p>

        <div className="mt-10 flex w-full max-w-xs flex-col items-stretch justify-center gap-4 sm:mt-12 sm:max-w-none sm:flex-row sm:gap-5">
          <button
            type="button"
            onClick={onEnter}
            className="btn btn-primary min-w-[13rem] py-4 text-sm sm:py-3"
          >
            {enter}
          </button>

          <button
            type="button"
            onClick={onQuit}
            className="btn btn-ghost min-w-[13rem] py-4 text-sm sm:py-3"
          >
            QUIT
          </button>
        </div>

        <p className="typewriter mt-10 h-4 text-center text-[13px] text-[var(--th-mute)]">
          {signedIn}
        </p>
      </div>
    </div>
  );
}
