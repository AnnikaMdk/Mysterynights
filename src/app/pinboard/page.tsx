"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PinBoard from "@/components/PinBoard";
import SettingsMenu from "@/components/SettingsMenu";
import { getStoredPlayer } from "@/lib/playerSession";
import type { Player } from "@/lib/types";

export default function PinboardPage() {
  const router = useRouter();
  const [player, setPlayer] = useState<Player | null>(null);

  useEffect(() => {
    const p = getStoredPlayer();
    if (!p) {
      router.replace("/profile");
      return;
    }
    setPlayer(p);
  }, [router]);

  return (
    <main className="flex h-screen flex-col bg-[#0d0b09]">
      <SettingsMenu />

      <header className="flex items-center justify-between gap-4 px-5 pt-4 pr-20">
        <Link
          href="/table"
          className="typewriter text-[11px] tracking-[0.22em] text-[#8a7b60] transition hover:text-[#d8b268]"
        >
          ‹ BACK TO THE TABLE
        </Link>
        <h1 className="typewriter text-sm tracking-[0.24em] text-[#e8dcc4]">
          THE PINBOARD
        </h1>
      </header>

      <div className="mt-3 min-h-0 flex-1">
        {player ? (
          <PinBoard player={player} />
        ) : (
          <p className="typewriter mt-20 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
            CHECKING YOUR BADGE…
          </p>
        )}
      </div>
    </main>
  );
}
