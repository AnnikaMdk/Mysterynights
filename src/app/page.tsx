"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FogBackground from "@/components/FogBackground";
import OldClock from "@/components/OldClock";
import SettingsMenu from "@/components/SettingsMenu";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";

export default function StartScreen() {
  const router = useRouter();
  const { settings } = useSettings();
  const { user, player, loading } = useSession();
  const [quit, setQuit] = useState(false);

  function enterGame() {
    router.push(user ? "/table" : "/login");
  }

  function quitGame() {
    setQuit(true);
    // A tab the browser didn't open via script usually refuses to close, so the
    // blackout below is the real "quit". This is just best effort.
    window.setTimeout(() => window.close(), 900);
  }

  if (quit) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center bg-black px-6">
        <p className="typewriter animate-pulse text-center text-xs tracking-[0.4em] text-[#6b5836] sm:text-sm">
          THE LIGHT GOES OUT.
        </p>
        <button
          type="button"
          onClick={() => setQuit(false)}
          className="typewriter mt-8 text-[11px] tracking-[0.25em] text-[#3a3128] transition hover:text-[#8a6a2e]"
        >
          [ COME BACK ]
        </button>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070605]">
      {settings.fog ? (
        <FogBackground />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,#241d16_0%,#100d0a_45%,#050404_100%)]"
        />
      )}

      <div aria-hidden className="vignette pointer-events-none absolute inset-0 z-10" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0 z-10" />
      )}

      <SettingsMenu />

      <div className="relative z-20 flex min-h-screen flex-col items-center justify-center px-5 py-16 sm:px-6">
        <p className="typewriter mb-6 text-center text-[9px] tracking-[0.4em] text-[#6b5836] sm:text-xs sm:tracking-[0.55em]">
          CONFIDENTIAL · DO NOT REMOVE FROM PREMISES
        </p>

        <div className="flicker drift relative">
          <OldClock className="h-[clamp(180px,44vmin,340px)] w-[clamp(180px,44vmin,340px)] drop-shadow-[0_18px_50px_rgba(0,0,0,0.9)]" />
        </div>

        <h1 className="typewriter mt-8 text-center text-[clamp(1.6rem,7vw,3rem)] leading-tight tracking-[0.22em] text-[#d9cbb0] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:tracking-[0.3em]">
          MYSTERY NIGHTS
        </h1>
        <p className="mt-3 max-w-md text-center text-[10px] leading-relaxed tracking-[0.16em] text-[#8d7f66] sm:text-xs sm:tracking-[0.18em]">
          SOMEBODY MOVED THE HANDS. EVERYTHING ELSE FOLLOWS FROM THAT.
        </p>

        <div className="mt-10 flex w-full max-w-xs flex-col items-stretch justify-center gap-4 sm:mt-12 sm:max-w-none sm:flex-row sm:gap-6">
          <button
            type="button"
            onClick={enterGame}
            className="typewriter group relative min-w-[13rem] border border-[#8a6a2e] bg-[#171310]/70 px-8 py-4 text-sm tracking-[0.24em] text-[#e8dcc4] backdrop-blur-[2px] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d8b268] hover:bg-[#241c11]/85 hover:text-[#ffe9bd] hover:shadow-[0_10px_30px_rgba(216,178,104,.18)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b268] sm:py-3 sm:tracking-[0.28em]"
          >
            {user ? "RESUME" : "ENTER GAME"}
          </button>

          <button
            type="button"
            onClick={quitGame}
            className="typewriter min-w-[13rem] border border-[#4a3a2a] bg-transparent px-8 py-4 text-sm tracking-[0.24em] text-[#7d7160] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#7d1f16] hover:text-[#b4231a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7d1f16] sm:py-3 sm:tracking-[0.28em]"
          >
            QUIT
          </button>
        </div>

        <p className="typewriter mt-10 h-4 text-center text-[9px] tracking-[0.22em] text-[#5c5344] sm:text-[10px] sm:tracking-[0.25em]">
          {loading
            ? ""
            : player
              ? `SIGNED IN AS ${player.name.toUpperCase()}`
              : ""}
        </p>
      </div>
    </main>
  );
}
