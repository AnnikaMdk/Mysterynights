"use client";

import FogBackground from "@/components/FogBackground";
import OldClock from "@/components/OldClock";
import type { Player, Session } from "@/lib/types";
import type { Settings } from "@/lib/settings";

export default function ClassicNoirLanding({
  onEnter,
  onQuit,
  user,
  player,
  session,
  loading,
  settings,
}: {
  onEnter: () => void;
  onQuit: () => void;
  user: unknown;
  player: Player | null;
  session: Session | null;
  loading: boolean;
  settings: Settings;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070605]">
      {settings.fog ? (
        <FogBackground />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,#241d16_0%,#100d0a_45%,#050404_100%)]"
        />
      )}

      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-10 ${
          settings.fog ? "vignette-soft" : "vignette"
        }`}
      />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0 z-10" />
      )}

      <div className="relative z-20 flex min-h-screen flex-col items-center justify-center px-5 py-16 sm:px-6">
        <p className="typewriter mb-6 text-center text-[12px] tracking-[0.18em] text-[var(--th-label)] sm:text-xs sm:tracking-[0.18em]">
          CONFIDENTIAL · DO NOT REMOVE FROM PREMISES
        </p>

        <div className="flicker drift relative">
          <OldClock className="h-[clamp(180px,44vmin,340px)] w-[clamp(180px,44vmin,340px)] drop-shadow-[0_18px_50px_rgba(0,0,0,0.9)]" />
        </div>

        <h1 className="typewriter mt-8 text-center text-[clamp(1.6rem,7vw,3rem)] leading-tight tracking-[0.12em] text-[#d9cbb0] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:tracking-[0.18em]">
          MYSTERY NIGHTS
        </h1>
        <p className="mt-3 max-w-md text-center text-[12px] leading-relaxed tracking-[0.1em] text-[#8d7f66] sm:text-xs sm:tracking-[0.1em]">
          SOMEBODY IS ALWAYS LYING. EVERYTHING ELSE FOLLOWS FROM THAT.
        </p>

        <div className="mt-10 flex w-full max-w-xs flex-col items-stretch justify-center gap-4 sm:mt-12 sm:max-w-none sm:flex-row sm:gap-6">
          <button
            type="button"
            onClick={onEnter}
            className="btn btn-primary min-w-[13rem] py-4 text-sm tracking-[0.12em] transition-transform duration-300 hover:-translate-y-0.5 sm:py-3"
          >
            {user ? (session ? "RESUME CASE" : "ENTER TABLE") : "ENTER GAME"}
          </button>

          <button
            type="button"
            onClick={onQuit}
            className="btn btn-ghost min-w-[13rem] py-4 text-sm tracking-[0.12em] transition-transform duration-300 hover:-translate-y-0.5 sm:py-3"
          >
            QUIT
          </button>
        </div>

        <p className="typewriter mt-10 h-4 text-center text-[12px] tracking-[0.12em] text-[var(--th-hairline)] sm:text-[12px] sm:tracking-[0.12em]">
          {loading
            ? ""
            : player
              ? `SIGNED IN AS ${player.name.toUpperCase()}`
              : ""}
        </p>
      </div>
    </div>
  );
}
