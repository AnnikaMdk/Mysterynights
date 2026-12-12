"use client";

import { useState } from "react";
import Link from "next/link";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import DeskAccusation from "@/components/DeskAccusation";
import PalmLeaf from "./temple/PalmLeaf";
import ClothMap from "./temple/ClothMap";
import BrassLock from "./temple/BrassLock";
import Casket from "./temple/Casket";
import Slate from "./temple/Slate";
import EvidenceDrawer from "@/components/EvidenceDrawer";
import BagButton from "@/components/BagButton";
import PinboardLink from "@/components/PinboardLink";
import type { DeskItem } from "@/lib/types";
import type { DeskProps } from "@/components/desk/types";
import SlidesFirst from "@/components/desk/SlidesFirst";
import { DeskTable, Pile, Scatter } from "@/components/desk/DeskSpread";
import { Niche } from "./temple/Arch";

/** What a pile is, in a label painted on the cloth. */
function Label({ heading, note, count }: { heading: string; note?: string; count?: number }) {
  return (
    <p className="tn-cart">
      <span className="tn-ink text-[18px] leading-none">{heading}</span>
      {note && (
        <span className="tn-read text-[11.5px] font-semibold">
          {note}
          {count !== undefined ? ` · ${count}` : ""}
        </span>
      )}
    </p>
  );
}

/**
 * Old India's desk: the temple's record room at dusk. The lit temple shows
 * through an arch in the wall, and the case is laid out on a painted cloth
 * on the floor: a lotus pond, with a woven border round it. Files are
 * palm-leaf manuscripts, scenes are maps painted on cloth, locks are brass
 * fish locks on teak boxes, devices are kept in sandalwood caskets, and the
 * notepad is a writing slate.
 *
 * The same words as the 1947 desk (NoirDesk), and the same props: it
 * renders and nothing else.
 */
export default function TempleDesk({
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
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      {grain && <div aria-hidden className="grain pointer-events-none absolute inset-0 z-10" />}

      <SettingsMenu />

      <Notebook showStud={false} />
      <StoryBeats />

      <div className="tn-wall">
        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-10 pb-8 pr-16 sm:px-6 sm:pr-20">
          {/* The temple at dusk, through an arch standing on the skirting. */}
          <div aria-hidden className="absolute bottom-0 left-1/2 hidden w-[11.5rem] -translate-x-1/2 xl:block">
            <Niche band="#1f5a5a">
              {/* eslint-disable-next-line @next/next/no-img-element -- a frame of our own film, already the right size */}
              <img src="/themes/pichwai/opening/pw190.webp" alt="" className="h-full w-full object-cover" />
            </Niche>
          </div>
        <header className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="typewriter text-[12px] tracking-[0.18em] text-[#4f3018]">
              {place
                ? (place.subtitle ?? "").toUpperCase()
                : `THE TABLE${session ? ` · ${session.name.toUpperCase()}` : ""}`}
            </p>
            <h1 className="typewriter mt-1 max-w-[22rem] text-2xl leading-tight tracking-[0.1em] text-[#4a1512] sm:text-4xl sm:tracking-[0.1em]">
              {place
                ? place.title.toUpperCase()
                : player
                  ? `EVENING, ${player.name.toUpperCase()}`
                  : "…"}
            </h1>
          </div>

          {/* Where to go from the desk: palm-leaf strips on red threads. The
              words are the same as on every desk. */}
          <nav aria-label="Leave the desk" className="w-full max-w-[23rem]">
              <p className="flex items-center gap-2 tn-read text-[12px] font-semibold tracking-[0.12em] text-[#4a2a18]">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    live ? "animate-pulse bg-[#2f8a4a]" : "bg-[#a3221f]"
                  }`}
                />
                {live ? "LIVE" : "OFFLINE"}
              </p>
              <ul className="tn-strips mt-2">
                {place && (
                  <li>
                    <Link href="/table" className="tn-strip">
                      ‹ YOUR DESK
                    </Link>
                  </li>
                )}
                {hasMap && (
                  <li>
                    <Link href="/map" className="tn-strip">
                      THE MAP
                    </Link>
                  </li>
                )}
                {isAdmin && (
                  <li>
                    <Link href="/manager" className="tn-strip" data-red>
                      CONTROL ROOM
                    </Link>
                  </li>
                )}
                {showEvidence && (
                  <li>
                    <button type="button" onClick={() => setDrawer(true)} className="tn-strip">
                      EVIDENCE
                    </button>
                  </li>
                )}
                <li>
                  <BagButton here={place?.id ?? null} className="tn-strip" />
                </li>
                <li>
                  <PinboardLink label="THE BOARD" className="tn-strip" />
                </li>
                {showInterviews && (
                  <li>
                    <Link href="/interviews" className="tn-strip">
                      INTERVIEW ROOM
                    </Link>
                  </li>
                )}
                {showRequests && (
                  <li>
                    <Link href="/requests" className="tn-strip">
                      REQUEST DESK
                    </Link>
                  </li>
                )}
                {showStandings && (
                  <li>
                    <Link href="/scoreboard" className="tn-strip">
                      STANDINGS
                    </Link>
                  </li>
                )}
              </ul>
          </nav>
        </header>

        {error && (
          <p className="mt-8 font-mono text-xs text-[var(--th-thread)]">
            {error} — have you run every file in supabase/, in order?
          </p>
        )}
        </div>
      </div>

      <div className="tn-floor relative flex-1">
        <div className="mx-auto max-w-7xl px-2 py-6 pr-14 sm:px-6 sm:py-9 sm:pr-20">
        {!busy && !place && (
          <div className="mb-6 bg-[#fbf3df] [--th-err-lit:#8c1712] [--th-ink-mute:#33241a] [&>a]:mt-0">
            <DeskAccusation stage={stage} filed={filed} waitingOn={waitingOn} />
          </div>
        )}

          <div className="tn-cloth p-3 pb-10 sm:p-8 sm:pb-12">
        {busy ? (
          <p className="typewriter py-24 text-center text-sm tracking-[0.18em] text-[#f4e6c3]">
            SEARCHING THE DRAWER…
          </p>
        ) : briefingUnread > 0 ? (
          <div className="pb-20">
              <SlidesFirst count={briefingUnread} />
            </div>
        ) : items.length === 0 ? (
          <div className="py-16 flex flex-col items-center text-center">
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
              <Slate index={0} />
            </div>
          </div>
        ) : (
          <DeskTable className="grid gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]">
            {/* The files in piles on one side; everything else set down on
                the other. A label by each says what it is. */}
            {folders.length > 0 && (
              <section className={others ? "" : "lg:col-span-2"}>
                <Label heading={groups[0].heading} note={groups[0].note} count={folders.length} />
                <div className="mt-6">
                  <Pile
                    itemWidth={256}
                    narrowWidth={224}
                    itemHeight={118}
                    step={70}
                    items={folders.map((f, i) => ({
                      id: f.data.id,
                      node: <PalmLeaf folder={f.data} index={i} isNew={justArrived.has(f.data.id)} />,
                    }))}
                  />
                </div>
              </section>
            )}

            {others && (
              <div className="flex flex-col gap-12">
                {groups.slice(1).filter((g) => g.of.length > 0).map((group) => (
                  <section key={group.key}>
                    <Label heading={group.heading} note={group.note} count={group.of.length} />
                    <div className="mt-5">
                      <Scatter
                        start={folders.length}
                        items={group.of.map((item, i) => ({
                          id: item.data.id,
                          node:
                            item.kind === "floorplan" ? (
                              <ClothMap plan={item.data} index={i} isNew={justArrived.has(item.data.id)} />
                            ) : item.kind === "device" ? (
                              <Casket
                                device={item.data}
                                index={i}
                                isNew={justArrived.has(item.data.id)}
                                opened={openedDevices.has(item.data.id)}
                              />
                            ) : item.kind === "lock" ? (
                              <BrassLock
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
              <Label heading="YOUR OWN" />
              <div className="mt-5">
                <Scatter items={[{ id: "own-notepad", node: <Slate index={0} /> }]} />
              </div>
            </section>
          </DeskTable>
        )}
          </div>
        </div>
      </div>

      {/* No onPin: on the desk the drawer is for reading what you have been
          given. Pinning belongs to the board. */}
      <EvidenceDrawer open={drawer} onClose={() => setDrawer(false)} />
    </main>
  );
}
