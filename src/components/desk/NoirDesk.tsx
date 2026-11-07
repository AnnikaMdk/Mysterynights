"use client";

import { useState } from "react";
import Link from "next/link";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import DeskFolder from "@/components/DeskFolder";
import DeskFloorPlan from "@/components/DeskFloorPlan";
import DeskLock from "@/components/DeskLock";
import DeskDevice from "@/components/DeskDevice";
import DeskAccusation from "@/components/DeskAccusation";
import DeskNotepad from "@/components/DeskNotepad";
import EvidenceDrawer from "@/components/EvidenceDrawer";
import BagButton from "@/components/BagButton";
import PinboardLink from "@/components/PinboardLink";
import type { DeskItem } from "@/lib/types";
import type { DeskProps } from "@/components/desk/types";
import SlidesFirst from "@/components/desk/SlidesFirst";

/**
 * The 1947 desk: manila folders on dark wood under a lamp, at slight
 * rotations, drifting.
 *
 * This is the screen /table has always been — lifted out of the page
 * unchanged so that the CIA terminal can stand beside it rather than
 * replace it. It renders and nothing else: every query, subscription and
 * piece of state stays in src/app/table/page.tsx, which hands both desks
 * the same props.
 */
export default function NoirDesk({
  player,
  session,
  items,
  solvedLocks,
  openedDevices,
  justArrived,
  stage,
  filed,
  waitingOn,
  live,
  busy,
  error,
  isAdmin,
  grain,
  place,
  hasMap,
  showInterviews,
  showRequests,
  showEvidence,
  showStandings,
  briefingUnread,
}: DeskProps) {
  const [drawer, setDrawer] = useState(false);

  // Grouped rather than in one run. Files, scenes and locks are three
  // different things to do, and laid out one after another they read as a
  // single undifferentiated pile — a player looking for the lock they were
  // just told about had to scan the whole desk for it.
  const folders = items.filter((i) => i.kind === "folder");
  const plans = items.filter((i) => i.kind === "floorplan");
  const locks = items.filter((i) => i.kind === "lock");
  const devices = items.filter((i) => i.kind === "device");

  const groups: { key: string; heading: string; note: string; of: DeskItem[] }[] = [
    { key: "folders", heading: "THE FILES", note: "READ THEM", of: folders },
    { key: "plans", heading: "THE SCENES", note: "SEARCH THEM", of: plans },
    { key: "locks", heading: "WHAT IS LOCKED", note: "OPEN THEM", of: locks },
    { key: "devices", heading: "WHAT WAS ON HIM", note: "GO THROUGH THEM", of: devices },
  ];

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <Notebook showStud={false} />
      <StoryBeats />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 pr-16 sm:px-6 sm:py-14 sm:pr-20">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--th-brass)]/30 pb-4">
          <div>
            <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-mute-warm)]">
              {place
                ? (place.subtitle ?? "").toUpperCase()
                : `THE TABLE${session ? ` · ${session.name.toUpperCase()}` : ""}`}
            </p>
            <h1 className="typewriter mt-1 text-xl leading-tight tracking-[0.1em] text-[var(--th-text-bright)] sm:text-3xl sm:tracking-[0.1em]">
              {place
                ? place.title.toUpperCase()
                : player
                  ? `EVENING, ${player.name.toUpperCase()}`
                  : "…"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="flex items-center gap-2 font-mono text-[12px] text-[var(--th-mute-warm)]">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  live ? "animate-pulse bg-[var(--th-ok)]" : "bg-[var(--th-danger)]"
                }`}
              />
              {live ? "LIVE" : "OFFLINE"}
            </span>
            {place && (
              <Link href="/table" className="btn btn-ghost btn-sm">
                ‹ YOUR DESK
              </Link>
            )}
            {hasMap && (
              <Link href="/map" className="btn btn-primary btn-sm">
                THE MAP
              </Link>
            )}
            {isAdmin && (
              <Link href="/manager" className="btn btn-danger btn-sm">
                CONTROL ROOM
              </Link>
            )}
            {showEvidence && (
              <button
                type="button"
                onClick={() => setDrawer(true)}
                className="btn btn-ghost btn-sm"
              >
                EVIDENCE
              </button>
            )}
            <BagButton here={place?.id ?? null} className="btn btn-ghost btn-sm" />
            <PinboardLink label="THE BOARD" className="btn btn-ghost btn-sm" />
            {showInterviews && (
              <Link href="/interviews" className="btn btn-ghost btn-sm">
                INTERVIEW ROOM
              </Link>
            )}
            {showRequests && (
              <Link href="/requests" className="btn btn-ghost btn-sm">
                REQUEST DESK
              </Link>
            )}
            {showStandings && (
              <Link href="/scoreboard" className="btn btn-ghost btn-sm">
                STANDINGS
              </Link>
            )}
          </div>
        </header>

        {error && (
          <p className="mt-8 font-mono text-xs text-[var(--th-thread)]">
            {error} — have you run every file in supabase/, in order?
          </p>
        )}

        {!busy && !place && (
          <DeskAccusation stage={stage} filed={filed} waitingOn={waitingOn} />
        )}

        {busy ? (
          <p className="typewriter mt-24 text-center text-xs tracking-[0.18em] text-[var(--th-mute)]">
            SEARCHING THE DRAWER…
          </p>
        ) : briefingUnread > 0 ? (
          <SlidesFirst count={briefingUnread} />
        ) : items.length === 0 ? (
          <div className="mt-20 flex flex-col items-center text-center">
            <div className="paper grain animate-[riseIn_.6s_ease-out] w-full max-w-md rotate-[-1deg] p-7 shadow-[0_20px_50px_rgba(0,0,0,.8)] sm:p-8">
              <div className="relative z-10">
                <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                  NOTE, LEFT ON THE DESK
                </p>
                <p className="dossier-body mt-4">
                  {
                    "Nothing has been released to you yet.\n\nThe table stays as it is until the manager opens a\ndrawer. When they do, it will appear here — you\nwon't need to do anything."
                  }
                </p>
                <p className="typewriter mt-6 text-[12px] tracking-[0.12em] text-[var(--th-danger)]">
                  — THE HOUSE
                </p>
              </div>
            </div>

            {/* The one thing on this desk that doesn't wait on the manager. */}
            <div className="mt-16">
              <DeskNotepad index={0} />
            </div>
          </div>
        ) : (
          <div className="mt-10 flex flex-col gap-12 sm:mt-12 sm:gap-14">
            {groups
              .filter((g) => g.of.length > 0)
              .map((group) => (
                <section key={group.key}>
                  <p className="typewriter flex items-baseline gap-3 border-b border-[var(--th-brass)]/20 pb-2 text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                    {group.heading}
                    <span className="text-[12px] tracking-[0.1em] text-[var(--th-mute)]">
                      {group.note} · {group.of.length}
                    </span>
                  </p>

                  <div className="mt-8 flex flex-wrap items-start justify-center gap-x-8 gap-y-14 sm:justify-start sm:gap-x-10 sm:gap-y-16">
                    {group.of.map((item: DeskItem, i: number) =>
                      item.kind === "folder" ? (
                        <DeskFolder
                          key={item.data.id}
                          folder={item.data}
                          index={i}
                          isNew={justArrived.has(item.data.id)}
                        />
                      ) : item.kind === "floorplan" ? (
                        <DeskFloorPlan
                          key={item.data.id}
                          plan={item.data}
                          index={i}
                          isNew={justArrived.has(item.data.id)}
                        />
                      ) : item.kind === "device" ? (
                        <DeskDevice
                          key={item.data.id}
                          device={item.data}
                          index={i}
                          isNew={justArrived.has(item.data.id)}
                          opened={openedDevices.has(item.data.id)}
                        />
                      ) : (
                        <DeskLock
                          key={item.data.id}
                          lock={item.data}
                          index={i}
                          isNew={justArrived.has(item.data.id)}
                          solved={solvedLocks.has(item.data.id)}
                        />
                      ),
                    )}
                  </div>
                </section>
              ))}

            {/* Yours, not theirs, and so not in any of the groups above. */}
            <section>
              <p className="typewriter border-b border-[var(--th-brass)]/20 pb-2 text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                YOUR OWN
              </p>
              <div className="mt-8 flex flex-wrap items-start justify-center gap-x-10 sm:justify-start">
                <DeskNotepad index={0} />
              </div>
            </section>
          </div>
        )}

      </div>

      {/* No onPin: on the desk the drawer is for reading what you have been
          given. Pinning belongs to the board. */}
      <EvidenceDrawer open={drawer} onClose={() => setDrawer(false)} />
    </main>
  );
}
