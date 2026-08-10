"use client";

import Link from "next/link";
import PinBoard from "@/components/PinBoard";
import SettingsMenu from "@/components/SettingsMenu";
import { useSession } from "@/components/SessionProvider";

export default function PinboardPage() {
  const { player, user, loading } = useSession();

  return (
    <main className="flex h-[100dvh] flex-col bg-[#0d0b09]">
      <SettingsMenu />

      <header className="flex items-center justify-between gap-4 px-4 pt-4 pr-16 sm:px-5 sm:pr-20">
        <Link
          href="/table"
          className="typewriter text-[11px] tracking-[0.2em] text-[#8a7b60] transition hover:text-[#d8b268]"
        >
          ‹ BACK TO THE TABLE
        </Link>
        <h1 className="typewriter text-[11px] tracking-[0.22em] text-[#e8dcc4] sm:text-sm sm:tracking-[0.24em]">
          THE PINBOARD
        </h1>
      </header>

      <div className="mt-3 min-h-0 flex-1">
        {loading ? (
          <p className="typewriter mt-20 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
            CHECKING YOUR BADGE…
          </p>
        ) : player && user ? (
          <PinBoard player={player} userId={user.id} />
        ) : (
          <p className="typewriter mt-20 text-center text-xs tracking-[0.24em] text-[#6b5f4a]">
            NO PROFILE FOUND.
          </p>
        )}
      </div>
    </main>
  );
}
