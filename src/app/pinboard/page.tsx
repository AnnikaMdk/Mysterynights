"use client";

import Link from "next/link";
import { useState } from "react";
import PinBoard from "@/components/PinBoard";
import SettingsMenu from "@/components/SettingsMenu";
import { useSession } from "@/components/SessionProvider";

export default function PinboardPage() {
  const { player, session, user, loading } = useSession();
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(session.join_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked — the code is on screen anyway
    }
  }

  return (
    <main className="flex h-[100dvh] flex-col bg-[#0d0b09]">
      <SettingsMenu />

      <header className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pr-16 sm:px-5 sm:pr-20">
        <Link
          href="/table"
          className="typewriter text-[11px] tracking-[0.2em] text-[#8a7b60] transition hover:text-[#d8b268]"
        >
          ‹ BACK TO THE TABLE
        </Link>

        <div className="flex items-center gap-3">
          {session && (
            <button
              type="button"
              onClick={copyCode}
              title="Share this code so others can join your board"
              className="typewriter border border-[#4a3a2a] px-2.5 py-1 text-[10px] tracking-[0.2em] text-[#8a7b60] transition hover:border-[#8a6a2e] hover:text-[#d8b268]"
            >
              {copied ? "COPIED" : `CODE ${session.join_code}`}
            </button>
          )}
          <h1 className="typewriter text-[11px] tracking-[0.22em] text-[#e8dcc4] sm:text-sm">
            THE PINBOARD
          </h1>
        </div>
      </header>

      <div className="mt-3 min-h-0 flex-1">
        {loading ? (
          <p className="typewriter mt-20 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
            CHECKING YOUR BADGE…
          </p>
        ) : player && session && user ? (
          <PinBoard player={player} session={session} userId={user.id} />
        ) : (
          <div className="mt-20 text-center">
            <p className="typewriter text-xs tracking-[0.24em] text-[#6b5f4a]">
              YOU&apos;RE NOT ON A CASE YET.
            </p>
            <Link
              href="/storylines"
              className="typewriter mt-4 inline-block border border-[#8a6a2e] px-4 py-2 text-[11px] tracking-[0.2em] text-[#d8b268] hover:bg-[#8a6a2e]/20"
            >
              PICK ONE
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
