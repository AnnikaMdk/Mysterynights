"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FogBackground from "@/components/FogBackground";
import OldClock from "@/components/OldClock";
import SettingsMenu from "@/components/SettingsMenu";
import { useSettings } from "@/lib/settings";
import { getStoredPlayer } from "@/lib/playerSession";
import type { Player } from "@/lib/types";

export default function StartScreen() {
  const router = useRouter();
  const { settings } = useSettings();
  const [player, setPlayer] = useState<Player | null>(null);
  const [quit, setQuit] = useState(false);

  useEffect(() => {
    const sync = () => setPlayer(getStoredPlayer());
    sync();
    window.addEventListener("mn:player-changed", sync);
    return () => window.removeEventListener("mn:player-changed", sync);
  }, []);

  function enterGame() {
    router.push(getStoredPlayer() ? "/table" : "/profile");
  }

  function quitGame() {
    setQuit(true);
    // A tab the browser didn't open via script usually refuses to close, so the
    // blackout screen below is the real "quit". This is just best effort.
    window.setTimeout(() => window.close(), 900);
  }

  if (quit) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center bg-black">
        <p className="typewriter animate-pulse text-sm tracking-[0.4em] text-[#6b5836]">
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

      <div className="relative z-20 flex min-h-screen flex-col items-center justify-center px-6 py-16">
        <p className="typewriter mb-6 text-[10px] tracking-[0.55em] text-[#6b5836] sm:text-xs">
          CONFIDENTIAL · DO NOT REMOVE FROM PREMISES
        </p>

        <div className="flicker relative">
          <OldClock className="h-[clamp(200px,42vmin,340px)] w-[clamp(200px,42vmin,340px)] drop-shadow-[0_18px_50px_rgba(0,0,0,0.9)]" />
        </div>

        <h1 className="typewriter mt-8 text-center text-3xl tracking-[0.3em] text-[#d9cbb0] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:text-5xl">
          MYSTERY NIGHTS
        </h1>
        <p className="mt-3 max-w-md text-center text-[11px] leading-relaxed tracking-[0.18em] text-[#8d7f66] sm:text-xs">
          SOMEBODY MOVED THE HANDS. EVERYTHING ELSE FOLLOWS FROM THAT.
        </p>

        <div className="mt-12 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <button
            type="button"
            onClick={enterGame}
            className="typewriter group relative min-w-[13rem] border border-[#8a6a2e] bg-[#171310]/70 px-8 py-3 text-sm tracking-[0.28em] text-[#e8dcc4] backdrop-blur-[2px] transition hover:border-[#d8b268] hover:bg-[#241c11]/85 hover:text-[#ffe9bd] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b268]"
          >
            ENTER GAME
            <span className="absolute inset-0 -z-10 opacity-0 blur-md transition group-hover:opacity-60 bg-[#d8b268]/20" />
          </button>

          <button
            type="button"
            onClick={quitGame}
            className="typewriter min-w-[13rem] border border-[#4a3a2a] bg-transparent px-8 py-3 text-sm tracking-[0.28em] text-[#7d7160] transition hover:border-[#7d1f16] hover:text-[#b4231a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7d1f16]"
          >
            QUIT
          </button>
        </div>

        <p className="typewriter mt-10 h-4 text-[10px] tracking-[0.25em] text-[#5c5344]">
          {player ? `SIGNED IN AS ${player.name.toUpperCase()}` : ""}
        </p>
      </div>
    </main>
  );
}
