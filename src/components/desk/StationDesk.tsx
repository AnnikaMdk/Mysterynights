"use client";

import { useState } from "react";
import Link from "next/link";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import DeskAccusation from "@/components/DeskAccusation";
import RailFile from "./station/RailFile";
import RailPlan from "./station/RailPlan";
import RailPadlock from "./station/RailPadlock";
import RailPhone from "./station/RailPhone";
import RailChart from "./station/RailChart";
import EvidenceDrawer from "@/components/EvidenceDrawer";
import BagButton from "@/components/BagButton";
import PinboardLink from "@/components/PinboardLink";
import type { DeskItem } from "@/lib/types";
import type { DeskProps } from "@/components/desk/types";
import SlidesFirst from "@/components/desk/SlidesFirst";
import { DeskTable, Pile, Scatter } from "@/components/desk/DeskSpread";

/** What a pile is, on a slip of paper taped down beside it. */
function Slip({ heading, note, count, tilt }: { heading: string; note?: string; count?: number; tilt: number }) {
  return (
    <p className="sm-slip" style={{ "--slip-tilt": `${tilt}deg` } as React.CSSProperties}>
      <span className="sm-hand text-[17px] leading-none">{heading}</span>
      {note && (
        <span className="sm-print text-[11px] tracking-[0.1em]">
          {note}
          {count !== undefined ? ` · ${count}` : ""}
        </span>
      )}
    </p>
  );
}

/**
 * Modern India's desk: the station master's office at night. The platform
 * shows through the window behind; the table is green baize under a glass
 * top and a lamp. Files are khaki government files tied with red tape,
 * scenes are blueprint sheets, locks are trunk padlocks, devices lie in
 * evidence bags, and the notepad is a reservation chart on a clipboard.
 *
 * The same words and the same layout as the 1947 desk (NoirDesk), and the
 * same props: it renders and nothing else.
 */
export default function StationDesk({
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

  const others = plans.length + locks.length + devices.length > 0;

  const groups: { key: string; heading: string; note: string; of: DeskItem[] }[] = [
    { key: "folders", heading: "THE FILES", note: "READ THEM", of: folders },
    { key: "plans", heading: "THE SCENES", note: "SEARCH THEM", of: plans },
    { key: "locks", heading: "WHAT IS LOCKED", note: "OPEN THEM", of: locks },
    { key: "devices", heading: "WHAT WAS ON HIM", note: "GO THROUGH THEM", of: devices },
  ];

  return (
    <main className="sm-office relative min-h-screen overflow-hidden">
      <div aria-hidden className="sm-window pointer-events-none absolute inset-x-0 top-0" />
      <div aria-hidden className="sm-lamp pointer-events-none absolute inset-0" />
      {grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <Notebook showStud={false} />
      <StoryBeats />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 pr-16 sm:px-6 sm:py-14 sm:pr-20">
        <header className="flex flex-wrap items-start justify-between gap-6">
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

          {/* Where to go from the desk: a chit pinned up by the window, not a
              row of buttons. The words are the same as on every desk. */}
          <nav aria-label="Leave the desk" className="sm-chit-wrap w-full max-w-[22rem] sm:w-auto">
            <div className="sm-chit">
              <span aria-hidden className="sm-chit-pin" />
              <p className="flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[#5a4630]">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    live ? "animate-pulse bg-[#2f8a4a]" : "bg-[#a3221f]"
                  }`}
                />
                {live ? "LIVE" : "OFFLINE"}
              </p>
              <ul className="mt-1 grid grid-cols-2 gap-x-6">
                {place && (
                  <li>
                    <Link href="/table" className="sm-chit-link">
                      ‹ YOUR DESK
                    </Link>
                  </li>
                )}
                {hasMap && (
                  <li>
                    <Link href="/map" className="sm-chit-link" data-ring>
                      THE MAP
                    </Link>
                  </li>
                )}
                {isAdmin && (
                  <li>
                    <Link href="/manager" className="sm-chit-link" data-red>
                      CONTROL ROOM
                    </Link>
                  </li>
                )}
                {showEvidence && (
                  <li>
                    <button type="button" onClick={() => setDrawer(true)} className="sm-chit-link">
                      EVIDENCE
                    </button>
                  </li>
                )}
                <li>
                  <BagButton here={place?.id ?? null} className="sm-chit-link" />
                </li>
                <li>
                  <PinboardLink label="THE BOARD" className="sm-chit-link" />
                </li>
                {showInterviews && (
                  <li>
                    <Link href="/interviews" className="sm-chit-link">
                      INTERVIEW ROOM
                    </Link>
                  </li>
                )}
                {showRequests && (
                  <li>
                    <Link href="/requests" className="sm-chit-link">
                      REQUEST DESK
                    </Link>
                  </li>
                )}
                {showStandings && (
                  <li>
                    <Link href="/scoreboard" className="sm-chit-link">
                      STANDINGS
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </nav>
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
            <div className="paper animate-[riseIn_.6s_ease-out] w-full max-w-md rotate-[-1deg] p-7 shadow-[0_20px_50px_rgba(0,0,0,.8)] sm:p-8">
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
              <RailChart index={0} />
            </div>
          </div>
        ) : (
          <DeskTable className="mt-12 grid gap-x-12 gap-y-14 lg:grid-cols-2">
            {/* The files in piles on one side; everything else set down on
                the other. A slip by each says what it is. */}
            {folders.length > 0 && (
              <section className={others ? "" : "lg:col-span-2"}>
                <Slip heading={groups[0].heading} note={groups[0].note} count={folders.length} tilt={-2.5} />
                <div className="mt-6">
                  <Pile
                    items={folders.map((f, i) => ({
                      id: f.data.id,
                      node: <RailFile folder={f.data} index={i} isNew={justArrived.has(f.data.id)} />,
                    }))}
                  />
                </div>
              </section>
            )}

            {others && (
              <div className="flex flex-col gap-12">
                {groups.slice(1).filter((g) => g.of.length > 0).map((group, gi) => (
                  <section key={group.key}>
                    <Slip heading={group.heading} note={group.note} count={group.of.length} tilt={gi % 2 ? 1.8 : -1.2} />
                    <div className="mt-5">
                      <Scatter
                        start={folders.length}
                        items={group.of.map((item, i) => ({
                          id: item.data.id,
                          node:
                            item.kind === "floorplan" ? (
                              <RailPlan plan={item.data} index={i} isNew={justArrived.has(item.data.id)} />
                            ) : item.kind === "device" ? (
                              <RailPhone
                                device={item.data}
                                index={i}
                                isNew={justArrived.has(item.data.id)}
                                opened={openedDevices.has(item.data.id)}
                              />
                            ) : item.kind === "lock" ? (
                              <RailPadlock
                                lock={item.data}
                                index={i}
                                isNew={justArrived.has(item.data.id)}
                                solved={solvedLocks.has(item.data.id)}
                              />
                            ) : null,
                        }))}
                      />
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* Yours, not theirs, and so not with any of the others. */}
            <section className="lg:col-span-2">
              <Slip heading="YOUR OWN" tilt={1.5} />
              <div className="mt-5">
                <Scatter items={[{ id: "own-notepad", node: <RailChart index={0} /> }]} />
              </div>
            </section>
          </DeskTable>
        )}

      </div>

      {/* No onPin: on the desk the drawer is for reading what you have been
          given. Pinning belongs to the board. */}
      <EvidenceDrawer open={drawer} onClose={() => setDrawer(false)} />
    </main>
  );
}
