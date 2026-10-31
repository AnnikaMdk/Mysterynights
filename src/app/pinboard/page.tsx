"use client";

import Link from "next/link";
import { useState } from "react";
import { useFeatureGate } from "@/lib/caseSettings";
import PinBoard from "@/components/PinBoard";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import { useSession } from "@/components/SessionProvider";

/**
 * The pinboard, for a case the game manager has given it to.
 *
 * It was switched off for every case because it is heavy on the live
 * connection: every move on the board is sent to everybody on it. It is now
 * a tool a case can be given (schema-v61), so it only runs where somebody
 * chose it. Without it, this page sends them back to the desk.
 */
export default function PinboardPage() {
  const { player, session, user, loading } = useSession();
  const { allowed: enabled } = useFeatureGate("pinboard");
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
      <Notebook />
      <StoryBeats />

      <header className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pr-16 sm:px-5 sm:pr-20">
        <Link
          href="/table"
          className="typewriter text-[11px] tracking-[0.2em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
        >
          ‹ BACK TO THE TABLE
        </Link>

        <div className="flex items-center gap-3">
          {session && (
            <button
              type="button"
              onClick={copyCode}
              title="Share this code so others can join your board"
              className="btn btn-ghost btn-sm"
            >
              {copied ? "COPIED" : `CODE ${session.join_code}`}
            </button>
          )}
          <h1 className="typewriter text-[11px] tracking-[0.22em] text-[var(--th-text-bright)] sm:text-sm">
            THE PINBOARD
          </h1>
        </div>
      </header>

      <div className="mt-3 min-h-0 flex-1">
        {loading ? (
          <p className="typewriter mt-20 text-center text-xs tracking-[0.3em] text-[var(--th-mute)]">
            CHECKING YOUR BADGE…
          </p>
        ) : player && session && user && enabled ? (
          <PinBoard player={player} session={session} userId={user.id} />
        ) : (
          <div className="mt-20 text-center">
            <p className="typewriter text-xs tracking-[0.24em] text-[var(--th-mute)]">
              YOU&apos;RE NOT ON A CASE YET.
            </p>
            <Link
              href="/storylines"
              className="btn btn-primary mt-4"
            >
              PICK ONE
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
