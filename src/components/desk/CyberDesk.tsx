"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import CyberRecord from "./CyberRecord";
import CyberScene from "./CyberScene";
import CyberCipher from "./CyberCipher";
import CyberDevice from "./CyberDevice";
import CyberNotepad from "./CyberNotepad";
import EvidenceDrawer from "@/components/EvidenceDrawer";
import BagButton from "@/components/BagButton";
import PinboardLink from "@/components/PinboardLink";
import type { DeskProps } from "@/components/desk/types";


/**
 * The CIA analyst terminal workstation.
 * Replaces the wooden desk with a classified intelligence console.
 */
export default function CyberDesk({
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
  briefingUnread,
  place,
  hasMap,
  showInterviews,
  showRequests,
  showEvidence,
  showStandings,
}: DeskProps) {
  // Safe hydration: start empty and hydrate UTC timestamp on client mount
  const [utcTime, setUtcTime] = useState("");
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setUtcTime(
        now.toISOString().replace("T", " ").substring(0, 19) + " UTC",
      );
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  const folderCount = items.filter((i) => i.kind === "folder").length;
  const planCount = items.filter((i) => i.kind === "floorplan").length;
  const lockCount = items.filter((i) => i.kind === "lock").length;
  const deviceCount = items.filter((i) => i.kind === "device").length;

  const loudAccusation = stage === "open" && !filed;

  /**
   * Hale's cuttings are six whole newspaper pages rather than a dossier, so
   * they live on their own screen (src/app/cuttings/page.tsx) and are reached
   * from here. The link is tied to the lock the case releases alongside them:
   * before that slide there is nothing to read and no reason to hint that
   * there will be. Matched by title because the cuttings are the one item on
   * this desk that is a document and a lock at the same time.
   */
  const cuttingsReleased = items.some(
    (i) => i.kind === "lock" && i.data.title === "The cuttings",
  );

  return (
    <main className="crt-screen crt-scanlines relative min-h-screen overflow-x-hidden bg-[var(--th-night)] text-[var(--th-text)]">
      {/* Background ambient radar glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_50%_25%,var(--th-torch-edge)_0%,transparent_65%)]"
      />

      {/* Film grain overlay if enabled in field-kit settings */}
      {grain && (
        <div
          aria-hidden
          className="grain pointer-events-none absolute inset-0 z-20"
        />
      )}

      {/* Field-kit settings menu stud */}
      <SettingsMenu />

      {/* Modal overlays */}
      <Notebook showStud={false} />
      <StoryBeats />

      <div className="relative z-30 mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Terminal Top Rail & Telemetry Bar */}
        <header className="border-b border-[var(--th-line)] pb-5 font-mono">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] tracking-[0.12em] text-[var(--th-text-dim)]">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className={`inline-block h-2 w-2 rounded-full ${
                  live
                    ? "cyber-signal-pulse bg-[var(--th-accent)] shadow-[0_0_8px_var(--th-glow)]"
                    : "bg-[var(--th-danger)] shadow-[0_0_8px_var(--th-glow-danger)]"
                }`}
              />
              <span
                className={
                  live
                    ? "font-bold text-[var(--th-accent)]"
                    : "font-bold text-[var(--th-danger)]"
                }
              >
                {live ? "UPLINK: SYNCHRONIZED" : "UPLINK: DISCONNECTED"}
              </span>
              <span className="text-[var(--th-text-faint)]">|</span>
              <span>NODE // LANGLEY-STATION-4</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[var(--th-thread)]">
                {utcTime || "SYNCHRONIZING CLOCK..."}
              </span>
              <span className="rounded border border-[var(--th-line)] bg-[var(--th-night-soft)] px-1.5 py-0.5 text-[11px] tracking-widest text-[var(--th-accent-soft)]">
                DEFCON 4
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] tracking-[0.18em] text-[var(--th-thread)]">
                {place
                  ? "LOCATION"
                  : session
                    ? `OPERATION // ${session.name.toUpperCase()} [CODE: ${session.join_code}]`
                    : "DIRECTIVE TERMINAL // STANDBY"}
              </p>
              <h1 className="mt-1 text-xl font-extrabold tracking-[0.1em] text-[var(--th-text-bright)] sm:text-3xl">
                {place
                  ? place.title.toUpperCase()
                  : player
                    ? `ANALYST: ${player.name.toUpperCase()}`
                    : "ANALYST CONSOLE"}
              </h1>
              <p className="mt-1 text-[13px] text-[var(--th-text-dim)]">
                {place
                  ? (place.subtitle ?? "")
                  : player?.badge_no
                    ? `CLEARANCE: ${player.badge_no} · STATION: ${player.station ?? "LANGLEY"}`
                    : "TERMINAL OPERATIVE · CLASSIFIED DESK"}
              </p>
            </div>

            {/* Quick action rails */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {place && (
                <Link
                  href="/table"
                  className="rounded border border-[var(--th-line)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-accent)] hover:text-[var(--th-accent)]"
                >
                  ‹ YOUR DESK
                </Link>
              )}
              {hasMap && (
                <Link
                  href="/map"
                  className="rounded border border-[var(--th-accent)] bg-[var(--th-glow)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-accent)] transition-all hover:bg-[var(--th-accent)] hover:text-[var(--th-night)]"
                >
                  MAP ›
                </Link>
              )}
              {isAdmin && (
                <Link
                  href="/manager"
                  className="rounded border border-[var(--th-mark)] bg-[var(--th-glow)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-mark)] transition-all hover:bg-[var(--th-mark)] hover:text-[var(--th-night)]"
                >
                  CONTROL ROOM ›
                </Link>
              )}
              {showEvidence && (
                <button
                  type="button"
                  onClick={() => setDrawer(true)}
                  className="rounded border border-[var(--th-line)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-thread)] hover:text-[var(--th-thread)]"
                >
                  EVIDENCE ›
                </button>
              )}
              <BagButton here={place?.id ?? null} />
              <PinboardLink
                label="PINBOARD ›"
                className="rounded border border-[var(--th-line)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-thread)] hover:text-[var(--th-thread)]"
              />
              {showStandings && (
                <Link
                  href="/scoreboard"
                  className="rounded border border-[var(--th-line)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-brass-lit)] hover:text-[var(--th-brass-lit)]"
                >
                  STANDINGS ›
                </Link>
              )}
              {showInterviews && (
                <Link
                  href="/interviews"
                  className="rounded border border-[var(--th-line)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-thread)] hover:text-[var(--th-thread)]"
                >
                  INTERVIEW ROOM ›
                </Link>
              )}
              {showRequests && (
                <Link
                  href="/requests"
                  className="rounded border border-[var(--th-line)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-thread)] hover:text-[var(--th-thread)]"
                >
                  REQUEST DESK ›
                </Link>
              )}
              {cuttingsReleased && (
                <Link
                  href="/cuttings"
                  className="rounded border border-[var(--th-brass-lit)] px-3 py-1.5 text-xs font-bold tracking-wider text-[var(--th-brass-lit)] transition-all hover:bg-[var(--th-brass-lit)] hover:text-[var(--th-night)]"
                >
                  THE CUTTINGS ›
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Error Alert Diagnostic */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded border border-[var(--th-danger)] bg-[var(--th-glow-danger)] p-4 font-mono text-xs text-[var(--th-danger)]"
          >
            <p className="font-bold tracking-wider">
              TRANSMISSION ERROR: {error}
            </p>
            <p className="mt-1 text-[13px] text-[var(--th-text-dim)]">
              Diagnostic instruction: verify all migrations in supabase/ have
              been executed in order.
            </p>
          </div>
        )}

        {/* Priority 1 Accusation Flash Directive */}
        {!busy && !place && stage !== "closed" && (
          <div className="mt-6 font-mono">
            <Link
              href="/accusation"
              aria-label="Open operative accusation terminal"
              className={`group relative flex flex-wrap items-center justify-between gap-4 rounded border p-4 transition-all duration-200 ${
                loudAccusation
                  ? "cyber-alert-pulse border-[var(--th-danger)] bg-[var(--th-glow-danger)] shadow-[0_0_20px_var(--th-glow-danger)]"
                  : "border-[var(--th-thread)] bg-[var(--th-surface)] hover:border-[var(--th-accent)] hover:shadow-[0_0_16px_var(--th-glow-signal)]"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded border font-bold text-sm ${
                    loudAccusation
                      ? "border-[var(--th-danger)] bg-[var(--th-danger)] text-[var(--th-night)]"
                      : "border-[var(--th-thread)] text-[var(--th-thread)]"
                  }`}
                >
                  {stage === "settled" ? "✓" : "!"}
                </span>

                <div>
                  <p
                    className={`text-[12px] font-bold tracking-[0.12em] ${
                      loudAccusation
                        ? "text-[var(--th-danger)]"
                        : "text-[var(--th-thread)]"
                    }`}
                  >
                    {stage === "settled"
                      ? "OPERATION SETTLED // FINAL VERDICT UNSEALED"
                      : stage === "revealed"
                        ? "ALL INTERCEPTS CALLED IN // DECLASSIFIED REVEAL"
                        : filed
                          ? "ACCUSATION TRANSMISSION LOGGED"
                          : "PRIORITY 1 DIRECTIVE // PRIMARY SUSPECT ACCUSATION"}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--th-text-bright)]">
                    {stage === "settled"
                      ? "The primary culprit is named. Full room testimony and deductions open."
                      : stage === "revealed"
                        ? "Every operative statement has landed. Review room submissions."
                        : filed
                          ? waitingOn.length
                            ? `Standby on transmissions from: ${waitingOn.join(", ")}`
                            : "All room statements secured. Awaiting Directorate adjudication."
                          : "One name and one tactical motive required. Transmit before lock expiration."}
                  </p>
                </div>
              </div>

              <span
                className={`rounded border px-3 py-1.5 text-xs font-bold tracking-wider transition-colors ${
                  loudAccusation
                    ? "border-[var(--th-danger)] bg-[var(--th-danger)] text-[var(--th-night)] group-hover:bg-[var(--th-night)] group-hover:text-[var(--th-danger)]"
                    : "border-[var(--th-thread)] text-[var(--th-thread)] group-hover:border-[var(--th-accent)] group-hover:text-[var(--th-accent)]"
                }`}
              >
                {stage === "settled"
                  ? "REVIEW VERDICT ›"
                  : stage === "revealed"
                    ? "INSPECT STATEMENTS ›"
                    : filed
                      ? "AMEND RECORD ›"
                      : "TRANSMIT ACCUSATION ›"}
              </span>
            </Link>
          </div>
        )}

        {/* Main Terminal Content Area */}
        <section aria-label="Terminal Records" className="mt-8 font-mono">
          {busy ? (
            /* Busy / Loading State */
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div
                aria-hidden
                className="h-10 w-10 rounded border-2 border-[var(--th-thread)] border-t-transparent animate-spin"
              />
              <p className="mt-5 text-xs tracking-[0.18em] text-[var(--th-accent)]">
                INITIALIZING TERMINAL MANIFEST…
              </p>
              <p className="mt-1 text-[12px] tracking-widest text-[var(--th-text-dim)]">
                QUERYING ARCHIVE DIRECTORIES OVER SECURE WIRE
              </p>
            </div>
          ) : briefingUnread > 0 ? (
            /* The briefing comes first.
               A slide releases the files for its arc, and both land at once:
               without this, a team reads the dossier on the way to the
               slide that was supposed to introduce it, and the story is
               told backwards. The terminal holds everything until the deck
               has been read to the end. */
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-full max-w-xl rounded border border-[var(--th-accent)] bg-[var(--th-surface)] p-6 text-left shadow-[0_0_24px_var(--th-glow)] sm:p-8">
                <div className="flex items-center justify-between border-b border-[var(--th-line)] pb-2 text-[12px] tracking-widest text-[var(--th-text-dim)]">
                  <span className="text-[var(--th-accent)]">
                    PRIORITY CHANNEL // SLIDES
                  </span>
                  <span>
                    {briefingUnread} UNREAD
                  </span>
                </div>

                <div className="mt-4">
                  <h2 className="text-sm font-bold tracking-wider text-[var(--th-text-bright)]">
                    THE TERMINAL IS HELD UNTIL YOU HAVE READ THE SLIDES
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--th-text-dim)]">
                    {briefingUnread === 1
                      ? "One transmission is waiting."
                      : `${briefingUnread} transmissions are waiting.`}{" "}
                    Everything released to this terminal is attached to them
                    and will be listed here the moment you have read to the
                    end.
                  </p>
                  <p className="mt-4 text-[13px] text-[var(--th-accent-soft)]">
                    OPEN THE SLIDES AT THE FOOT OF THIS SCREEN…{" "}
                    <span className="cyber-cursor-blink">█</span>
                  </p>
                </div>
              </div>

              {/* The scratchpad is theirs, and is not part of the case. */}
              <div className="mt-10 w-full max-w-sm">
                <p className="mb-2 text-center text-[12px] tracking-widest text-[var(--th-text-dim)]">
                  ANALYST HARDWARE BUFFER
                </p>
                <CyberNotepad index={0} />
              </div>
            </div>
          ) : items.length === 0 ? (
            /* Empty Manifest State — Notepad is always shown! */
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-full max-w-xl rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-6 text-left shadow-[0_0_24px_var(--th-scan)] sm:p-8">
                <div className="flex items-center justify-between border-b border-[var(--th-line)] pb-2 text-[12px] tracking-widest text-[var(--th-text-dim)]">
                  <span className="text-[var(--th-thread)]">
                    CHANNEL MONITOR // 0x77
                  </span>
                  <span>STATUS: NO ACTIVE PACKETS</span>
                </div>

                <div className="mt-4">
                  <h2 className="text-sm font-bold tracking-wider text-[var(--th-text-bright)]">
                    NO DOSSIERS RELEASED ON THIS CHANNEL YET
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--th-text-dim)]">
                    The Game Manager has not declassified any case dossiers,
                    recon schematics, or crypto-ciphers to this terminal yet.
                    Incoming intercepts will populate this manifest automatically
                    via live uplink without requiring a page refresh.
                  </p>
                  <p className="mt-4 text-[13px] text-[var(--th-accent-soft)]">
                    LISTENING ON SECURE WIRE…{" "}
                    <span className="cyber-cursor-blink">█</span>
                  </p>
                </div>
              </div>

              {/* Private Analyst Scratchpad is always available */}
              <div className="mt-10 w-full max-w-sm">
                <p className="mb-2 text-center text-[12px] tracking-widest text-[var(--th-text-dim)]">
                  ANALYST HARDWARE BUFFER
                </p>
                <CyberNotepad index={0} />
              </div>
            </div>
          ) : (
            /* Active Manifest Grid */
            <div>
              {/* Manifest Telemetry Header */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--th-line)] pb-2 text-[12px] tracking-wider text-[var(--th-text-dim)]">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 bg-[var(--th-accent)]" />
                  <span className="font-bold text-[var(--th-text-bright)]">
                    ACTIVE DIRECTORY MANIFEST: {items.length} RECORD
                    {items.length === 1 ? "" : "S"}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[12px]">
                  <span>DOSSIERS: {folderCount}</span>
                  <span className="text-[var(--th-text-faint)]">/</span>
                  <span>SCHEMATICS: {planCount}</span>
                  <span className="text-[var(--th-text-faint)]">/</span>
                  <span>CIPHERS: {lockCount}</span>
                  {deviceCount > 0 && (
                    <>
                      <span className="text-[var(--th-text-faint)]">/</span>
                      <span>DEVICES: {deviceCount}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Segregated manifest. One run of mixed records read as a
                  single undifferentiated pile — three different things to do,
                  laid out identically, so a player told about a cipher had to
                  scan the whole terminal for it. */}
              <div className="flex flex-col gap-8">
                {[
                  {
                    key: "dossiers",
                    heading: "DOSSIERS",
                    note: "SUBJECT AND SUBJECT-ADJACENT FILES",
                    of: items.filter((i) => i.kind === "folder"),
                  },
                  {
                    key: "schematics",
                    heading: "SCHEMATICS",
                    note: "SCENES TO SWEEP",
                    of: items.filter((i) => i.kind === "floorplan"),
                  },
                  {
                    key: "ciphers",
                    heading: "CIPHERS",
                    note: "ENCRYPTED — REQUIRES A KEY",
                    of: items.filter((i) => i.kind === "lock"),
                  },
                  {
                    key: "devices",
                    heading: "SEIZED DEVICES",
                    note: "RECOVERED HARDWARE",
                    of: items.filter((i) => i.kind === "device"),
                  },
                ]
                  .filter((group) => group.of.length > 0)
                  .map((group) => (
                    <section key={group.key}>
                      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 border-b border-[var(--th-line)] pb-2">
                        <h3 className="font-mono text-[13px] font-bold tracking-[0.12em] text-[var(--th-accent)]">
                          {group.heading}
                        </h3>
                        <span className="font-mono text-[12px] tracking-[0.1em] text-[var(--th-text-faint)]">
                          {group.note} · {group.of.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                        {group.of.map((item, i) =>
                          item.kind === "folder" ? (
                            <CyberRecord
                              key={item.data.id}
                              folder={item.data}
                              isNew={justArrived.has(item.data.id)}
                              index={i}
                            />
                          ) : item.kind === "floorplan" ? (
                            <CyberScene
                              key={item.data.id}
                              plan={item.data}
                              isNew={justArrived.has(item.data.id)}
                              index={i}
                            />
                          ) : item.kind === "device" ? (
                            <CyberDevice
                              key={item.data.id}
                              device={item.data}
                              isNew={justArrived.has(item.data.id)}
                              opened={openedDevices.has(item.data.id)}
                              index={i}
                            />
                          ) : (
                            <CyberCipher
                              key={item.data.id}
                              lock={item.data}
                              isNew={justArrived.has(item.data.id)}
                              solved={solvedLocks.has(item.data.id)}
                              index={i}
                            />
                          ),
                        )}
                      </div>
                    </section>
                  ))}

                <section>
                  <div className="mb-3 flex flex-wrap items-baseline gap-x-3 border-b border-[var(--th-line)] pb-2">
                    <h3 className="font-mono text-[13px] font-bold tracking-[0.12em] text-[var(--th-accent)]">
                      LOCAL
                    </h3>
                    <span className="font-mono text-[12px] tracking-[0.1em] text-[var(--th-text-faint)]">
                      THIS MACHINE ONLY
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                    <CyberNotepad index={0} />
                  </div>
                </section>
              </div>
            </div>
          )}

        </section>

        {/* No onPin: here the drawer is for reading what you have been given.
            Pinning belongs to the board. */}
        <EvidenceDrawer open={drawer} onClose={() => setDrawer(false)} />

        {/* Terminal Bottom Rail */}
        <footer className="mt-12 border-t border-[var(--th-line)] pt-4 font-mono text-[12px] tracking-widest text-[var(--th-text-faint)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>CIA SPECIAL OPERATIONS · CYBER DETECTIVE DESK</span>
            <span>SECURE ENCLAVE · SHA-512 ENCRYPTED</span>
            <span>RESTRICTED ACCESS</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
