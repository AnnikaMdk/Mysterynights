"use client";

/* eslint-disable @next/next/no-img-element -- these are remote Supabase
   Storage URLs and the project configures no remotePatterns, so
   next/image would refuse them at runtime. Plain <img> is deliberate. */

import type { Folder, InterviewRosterRow } from "@/lib/types";
import { useTheme } from "@/components/ThemeProvider";
import StationInterviews from "@/components/interview/station/StationInterviews";
import TempleInterviews from "@/components/interview/temple/TempleInterviews";
import { useWords } from "@/lib/words";

export type InterviewGridProps = {
  people: Folder[];
  /** Where each person stands with this team, by folder id. */
  roster?: Record<string, InterviewRosterRow>;
  /** Interviews the team has left in the round it is in now. */
  picksLeft?: number;
  busy: boolean;
  error: string | null;
  onOpen: (personId: string) => void;
  /** Take them to the request desk, which is the only way into a new room. */
  onAskAtDesk?: () => void;
  onBack: () => void;
};

/**
 * Atmospheric placeholder when a subject has no figure portrait attached yet.
 * Avoids looking broken by rendering as an encrypted biometric scan wireframe.
 */
function FigurePlaceholder({ name }: { name: string }) {
  return (
    <div
      aria-label={`Biometric silhouette placeholder for ${name}`}
      className="interview-silhouette relative flex h-48 w-full items-center justify-center overflow-hidden rounded bg-[var(--th-night-soft)] sm:h-56"
    >
      {/* Reticle grid */}
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full opacity-35 stroke-[var(--th-line)] fill-none"
        aria-hidden="true"
      >
        <circle cx="50" cy="40" r="32" strokeDasharray="3 3" strokeWidth="0.75" />
        <circle cx="50" cy="40" r="20" strokeWidth="0.5" />
        <line x1="15" y1="40" x2="85" y2="40" strokeWidth="0.5" />
        <line x1="50" y1="10" x2="50" y2="70" strokeWidth="0.5" />

        {/* Head and shoulders biometric wireframe */}
        <circle cx="50" cy="34" r="14" className="stroke-[var(--th-thread)]" strokeWidth="1.2" />
        <path
          d="M26 78 C26 58 40 54 50 54 C60 54 74 58 74 78"
          className="stroke-[var(--th-thread)]"
          strokeWidth="1.2"
        />
      </svg>

      {/* Surveillance stamp */}
      <div className="absolute inset-x-0 bottom-2 text-center font-mono text-[11px] tracking-[0.12em] text-[var(--th-text-faint)]">
        BIOMETRIC SCAN // ARCHIVE PENDING
      </div>
    </div>
  );
}

/** The two Indian themes have their own; the others share this one. */
export default function InterviewGrid(props: InterviewGridProps) {
  const { theme } = useTheme();
  if (theme === "bazaar") return <StationInterviews {...props} />;
  if (theme === "pichwai") return <TempleInterviews {...props} />;
  return <Directory {...props} />;
}

function Directory({
  people,
  roster = {},
  picksLeft = 0,
  busy,
  error,
  onOpen,
  onAskAtDesk,
  onBack,
}: InterviewGridProps) {
  const w = useWords();
  const suspectCount = people.filter((p) => p.is_suspect).length;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[var(--th-night)] px-4 py-6 text-[var(--th-text)] sm:px-6 sm:py-8 lg:px-10 font-mono">
      {/* Corner vignette for ambient darkness */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_15%,var(--th-glow)_0%,transparent_65%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Header telemetry and back navigation */}
        <header className="border-b border-[var(--th-line)] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] tracking-[0.12em] text-[var(--th-text-dim)]">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-[var(--th-accent)] shadow-[0_0_8px_var(--th-glow)]"
              />
              <span className="font-bold text-[var(--th-accent)]">
                {w("interviews_wing")}
              </span>
              <span className="text-[var(--th-text-faint)]">|</span>
              <span>{w("interviews_access")}</span>
            </div>

            <button
              type="button"
              onClick={onBack}
              aria-label="Return to case desk"
              className="inline-flex items-center gap-2 rounded border border-[var(--th-brass)] bg-[var(--th-night-soft)] px-3 py-1.5 text-[12px] font-bold tracking-[0.12em] text-[var(--th-brass-lit)] transition duration-200 hover:border-[var(--th-brass-lit)] hover:bg-[var(--th-surface)] hover:text-[var(--th-text-bright)] focus:outline-none focus:ring-1 focus:ring-[var(--th-brass-lit)]"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-3 w-3 stroke-current fill-none"
                strokeWidth="2"
                aria-hidden="true"
              >
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              RETURN TO DESK
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] tracking-[0.18em] text-[var(--th-thread)]">
                {w("interviews_kicker")}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-[0.1em] text-[var(--th-text-bright)] sm:text-3xl">
                {w("interviews_title")}
              </h1>
              <p className="mt-1 text-xs text-[var(--th-text-dim)]">
                {w("interviews_intro")}
              </p>
              {/* An empty roster means nobody has been released yet, which is
                  not the same as having nothing left to spend. The count only
                  means anything once there is somebody to spend it on. */}
              {people.length > 0 && (
                <p className="mt-2 text-xs font-bold tracking-wider text-[var(--th-danger)]">
                  {picksLeft > 0
                    ? `${picksLeft === 1 ? "ONE INTERVIEW" : `${picksLeft} INTERVIEWS`} AT THIS STAGE, REQUESTED AT THE DESK. THEY CANNOT BE TAKEN BACK.`
                    : "NO INTERVIEW LEFT UNTIL THE CASE MOVES ON."}
                </p>
              )}
            </div>

            {/* Counts readout */}
            <div className="flex items-center gap-4 rounded border border-[var(--th-line)] bg-[var(--th-surface)] px-3.5 py-2 text-[12px] tracking-widest text-[var(--th-text-dim)]">
              <span>{w("interviews_cleared")}: <strong className="text-[var(--th-text-bright)]">{people.length}</strong></span>
              <span className="text-[var(--th-text-faint)]">/</span>
              <span>SUSPECTS: <strong className="text-[var(--th-text-bright)]">{suspectCount}</strong></span>
            </div>
          </div>
        </header>

        {/* Error alert */}
        {error && (
          <div
            role="alert"
            className="mt-6 rounded border border-[var(--th-danger)] bg-[var(--th-night-soft)] p-4 text-xs text-[var(--th-danger)] shadow-[0_0_20px_var(--th-glow-danger)]"
          >
            <p className="font-bold tracking-wider">
              COMMUNICATION FAULT // INTERROGATION LOG ENTRY FAILED
            </p>
            <p className="mt-1 text-[13px] text-[var(--th-text-dim)]">{error}</p>
          </div>
        )}

        {/* Main section */}
        <section aria-label="Released interview subjects" className="mt-8">
          {busy ? (
            /* Busy state */
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div
                aria-hidden="true"
                className="h-10 w-10 animate-spin rounded border-2 border-[var(--th-thread)] border-t-transparent shadow-[0_0_16px_var(--th-glow-signal)]"
              />
              <p className="mt-5 text-xs tracking-[0.18em] text-[var(--th-accent)]">
                RETRIEVING DETENTION DOSSIERS…
              </p>
              <p className="mt-1 text-[12px] tracking-widest text-[var(--th-text-dim)]">
                QUERYING DETENTION CHAMBER AVAILABILITY OVER SECURE BUS
              </p>
            </div>
          ) : people.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-full max-w-lg rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-8 text-left shadow-[0_0_24px_var(--th-scan)] sm:p-10">
                <div className="flex items-center justify-between border-b border-[var(--th-line)] pb-2 text-[12px] tracking-widest text-[var(--th-text-dim)]">
                  <span className="text-[var(--th-thread)]">{w("interviews_log")}</span>
                  <span>{w("interviews_empty")}</span>
                </div>
                <h2 className="mt-4 text-sm font-bold tracking-wider text-[var(--th-text-bright)]">
                  {w("interviews_none")}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[var(--th-text-dim)]">
                  {w("interviews_none_text")}
                </p>
                <div className="mt-6 flex justify-start">
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-2 rounded border border-[var(--th-accent)] bg-[var(--th-night-soft)] px-4 py-2 text-xs font-bold tracking-widest text-[var(--th-accent)] transition hover:bg-[var(--th-accent)] hover:text-[var(--th-night)]"
                  >
                    {w("interviews_back")}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Grid of available people */
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6">
              {people.map((person) => {
                const isSuspect = person.is_suspect;
                const state = roster[person.id]?.state ?? "available";
                // Nothing on this page spends an interview any more. A name
                // they could still ask for sends them to the desk to do it.
                const toAsk = state === "available";
                const shut = state === "unavailable";
                // The card footer tells a sighted player which of the four
                // things this button does. Say the same thing out loud.
                const who = `${person.title}${person.subject ? `, ${person.subject}` : ""}`;
                const label =
                  state === "open"
                    ? `Enter the interview room for ${who}`
                    : state === "closed"
                      ? `Read your notes on ${who}`
                      : toAsk
                        ? `Ask the request desk for an interview with ${who}`
                        : `${who}. No interview left at this stage of the case`;
                return (
                  <button
                    key={person.id}
                    type="button"
                    disabled={shut}
                    onClick={() =>
                      toAsk && onAskAtDesk ? onAskAtDesk() : onOpen(person.id)
                    }
                    aria-label={label}
                    className="group relative flex flex-col justify-between overflow-hidden rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--th-accent)] hover:shadow-[0_0_20px_var(--th-glow)] focus:border-[var(--th-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--th-accent)]"
                  >
                    {/* Corner targeting brackets */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-px -left-px h-2.5 w-2.5 border-t-2 border-l-2 border-[var(--th-thread)] opacity-50 transition-opacity group-hover:opacity-100"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-px -right-px h-2.5 w-2.5 border-t-2 border-r-2 border-[var(--th-thread)] opacity-50 transition-opacity group-hover:opacity-100"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2 border-[var(--th-thread)] opacity-50 transition-opacity group-hover:opacity-100"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2 border-[var(--th-thread)] opacity-50 transition-opacity group-hover:opacity-100"
                    />

                    <div>
                      {/* Card meta header */}
                      <div className="flex items-center justify-between border-b border-[var(--th-line)] pb-2 text-[12px] tracking-wider text-[var(--th-text-dim)]">
                        <span className="flex items-center gap-1.5 font-bold text-[var(--th-thread)]">
                          <span
                            aria-hidden="true"
                            className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-thread)]"
                          />
                          {state === "open"
                            ? w("interview_open")
                            : state === "closed"
                              ? "INTERVIEWED"
                              : "NOT YET GRANTED"}
                        </span>
                        <span>{person.cover_label ?? w("file_label")}</span>
                      </div>

                      {/* Portrait figure or atmospheric placeholder */}
                      <div className="mt-3">
                        {person.interview_figure_url ? (
                          <div className="relative flex h-48 w-full items-center justify-center overflow-hidden rounded bg-[var(--th-night-soft)] sm:h-56">
                            <img
                              src={person.interview_figure_url}
                              alt={`Figure of ${person.title}`}
                              loading="lazy"
                              className="h-full w-full object-contain object-bottom transition-transform duration-300 group-hover:scale-105"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,var(--th-night)_100%)] opacity-40"
                            />
                          </div>
                        ) : person.interview_room_url ? (
                          /* A photograph of them where they are, cropped to
                             the left, where the person stands. */
                          <div className="relative h-48 w-full overflow-hidden rounded bg-[var(--th-night-soft)] sm:h-56">
                            <img
                              src={person.interview_room_url}
                              alt={`Photograph of ${person.title}`}
                              loading="lazy"
                              className="h-full w-full object-cover object-left transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                        ) : (
                          <FigurePlaceholder name={person.title} />
                        )}
                      </div>

                      {/* Name, category, and classification */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[11px] font-bold tracking-widest ${
                              isSuspect
                                ? "border-[var(--th-text-bright)]/70 bg-[var(--th-night-soft)] text-[var(--th-text-bright)]"
                                : "border-[var(--th-accent-soft)] bg-[var(--th-night-soft)] text-[var(--th-accent)]"
                            }`}
                          >
                            {isSuspect ? "PRIORITY SUSPECT" : "PERSON OF INTEREST"}
                          </span>
                          <span className="text-[11px] text-[var(--th-text-faint)]">
                            {state === "open"
                              ? "ROOM WAITING"
                              : state === "closed"
                                ? "ROOM SHUT"
                                : "ASK AT THE DESK"}
                          </span>
                        </div>

                        <h2 className="mt-2 text-base font-bold tracking-wider text-[var(--th-text-bright)] transition-colors group-hover:text-[var(--th-accent)]">
                          {person.title}
                        </h2>

                        {person.subject && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--th-text-dim)]">
                            {person.subject}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Card CTA footer */}
                    <div className="mt-4 flex items-center justify-between border-t border-[var(--th-line)] pt-2 text-[12px] text-[var(--th-text-dim)]">
                      <span className="text-[var(--th-text-faint)]">{w("interview_stage")}</span>
                      <span className="font-bold text-[var(--th-accent)] transition-transform duration-150 group-hover:translate-x-1">
                        {state === "open"
                          ? "ENTER ROOM ›"
                          : state === "closed"
                            ? "READ THE SUMMARY ›"
                            : state === "available"
                              ? "ASK AT THE DESK ›"
                              : "NOT NOW"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Footer telemetry */}
        <footer className="mt-12 border-t border-[var(--th-line)] pt-4 text-[12px] tracking-widest text-[var(--th-text-faint)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{w("interviews_footer")}</span>
            {w("interviews_law") && <span>{w("interviews_law")}</span>}
          </div>
        </footer>
      </div>
    </div>
  );
}
