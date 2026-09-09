"use client";

/* eslint-disable @next/next/no-img-element -- plain public paths; the project
   configures no remotePatterns, so next/image would refuse them. */

/**
 * What follows the entrance.
 *
 * The approach is a sticky stage that holds one screen while the camera moves.
 * This is the opposite: ordinary flow, ordinary reading, for somebody who has
 * arrived and now wants to know what they are being asked to do. Running it
 * as a second cinematic would be the same trick twice, and the second time it
 * is a delay rather than an entrance.
 *
 * The photographs between sections are the plates left over from the approach.
 * They are dividers, not decoration: each one is the place the section talks
 * about, and each is a band you pass rather than a picture you inspect.
 */

const RULES = [
  {
    n: "01",
    kicker: "TOGETHER",
    title: "Everyone starts at once",
    body: "Nobody begins until the whole hall is opened. Mark yourself ready and wait — the case opens on every desk at the same moment.",
  },
  {
    n: "02",
    kicker: "NO CLOCK",
    title: "Nothing is timed",
    body: "No slide expires and no puzzle runs out. A team that works carefully is never punished for it; a team that rushes reaches the same wall sooner.",
  },
  {
    n: "03",
    kicker: "ONE PASS",
    title: "Briefings do not repeat",
    body: "A slide you dismiss does not come back. Write down anything that sounds like a fact — a time, a name, a number.",
  },
  {
    n: "04",
    kicker: "ASK EVERYTHING",
    title: "Nothing is spent",
    body: "Every question and every reply stays open. You cannot lose a piece of the case by choosing badly, so put all of it to them.",
  },
  {
    n: "05",
    kicker: "SAY WHY",
    title: "A name is not enough",
    body: "You submit one name and one reason. The reason is read, and it is what separates a team that worked it out from one that guessed the same name.",
  },
];

const PLAY = [
  {
    n: "01",
    title: "The desk",
    body: "Everything released to you, sorted into files, scenes and locked things.",
  },
  {
    n: "02",
    title: "The dossiers",
    body: "Read one page at a time. Legal records, bank statements, the official report.",
  },
  {
    n: "03",
    title: "The interview room",
    body: "Five suspects. Choose a question, then choose what you say back to the answer.",
  },
  {
    n: "04",
    title: "The evidence",
    body: "Documents and photographs. Enlarge them — the proof is usually in small print.",
  },
  {
    n: "05",
    title: "The board",
    body: "Pin what matters and run threads between it. Your partner sees every change.",
  },
  {
    n: "06",
    title: "The standings",
    body: "Every room on the case, ranked, updating as the hall works.",
  },
];

/** A full-bleed photograph with a heading over it. */
function Band({
  src,
  alt,
  eyebrow,
  heading,
  position = "center",
}: {
  src: string;
  alt: string;
  eyebrow: string;
  heading: string;
  position?: string;
}) {
  return (
    <section className="briefing-band relative isolate overflow-hidden">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        style={{ objectPosition: position }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {/* The plates were graded for type to sit on the approach, not here.
          This pulls them down far enough to read a heading against. */}
      <div aria-hidden className="briefing-band-grade absolute inset-0" />

      <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="font-mono text-[9px] tracking-[0.42em] text-[var(--th-accent)] sm:text-[10px]">
          {eyebrow}
        </p>
        <h2 className="mt-3 font-mono text-[clamp(1.4rem,5vw,2.4rem)] font-extrabold tracking-[0.18em] text-[var(--th-text-bright)] [text-shadow:0_2px_24px_rgba(0,0,0,0.9)]">
          {heading}
        </h2>
      </div>
    </section>
  );
}

export default function CyberBriefing({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="relative z-10 bg-[var(--th-night)]">
      <Band
        src="/approach/10-facade.webp"
        alt="The facility at night, seen from the plaza"
        eyebrow="BEFORE YOU BEGIN"
        heading="THE RULES"
        position="center 60%"
      />

      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <ol className="grid gap-px bg-[var(--th-line)] sm:grid-cols-2 lg:grid-cols-3">
          {RULES.map((r) => (
            <li
              key={r.n}
              className="flex flex-col bg-[var(--th-night)] p-6 transition-colors hover:bg-[var(--th-night-soft)]"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-[10px] font-bold tracking-[0.24em] text-[var(--th-accent)]">
                  {r.kicker}
                </span>
                <span className="font-mono text-[10px] text-[var(--th-text-faint)]">
                  {r.n}
                </span>
              </div>
              <h3 className="mt-3 font-mono text-[15px] font-bold tracking-[0.06em] text-[var(--th-text-bright)]">
                {r.title}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--th-text-dim)]">
                {r.body}
              </p>
            </li>
          ))}

          {/* Fills the sixth cell of the grid rather than leaving a hole, and
              is the one place on this page that says what the case is. */}
          <li className="flex flex-col justify-center bg-[var(--th-night-soft)] p-6">
            <p className="text-[13px] leading-relaxed text-[var(--th-text-dim)]">
              An assassination, five suspects, and an intelligence report that
              is confident, well written and{" "}
              <span className="text-[var(--th-accent)]">wrong</span>.
            </p>
            <p className="mt-3 font-mono text-[10px] tracking-[0.2em] text-[var(--th-text-faint)]">
              THREE HOURS · TEAMS OF TWO
            </p>
          </li>
        </ol>
      </section>

      <Band
        src="/approach/50-ops.webp"
        alt="An operations room, screens lit along the far wall"
        eyebrow="THREE HOURS"
        heading="WHAT YOU ACTUALLY DO"
      />

      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PLAY.map((p) => (
            <figure key={p.n} className="flex flex-col">
              {/* The screenshot goes here once there is a case to photograph.
                  Until then this is a framed placeholder rather than a broken
                  image — the section has to be presentable before the content
                  it documents exists. */}
              <div className="relative grid aspect-[16/10] place-items-center border border-[var(--th-line)] bg-[var(--th-surface)]">
                <span className="font-mono text-[9px] tracking-[0.24em] text-[var(--th-text-faint)]">
                  {p.n}
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-3 border border-[var(--th-line)] opacity-40"
                />
              </div>
              <figcaption className="mt-3">
                <h3 className="font-mono text-[13px] font-bold tracking-[0.08em] text-[var(--th-text-bright)]">
                  {p.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--th-text-dim)]">
                  {p.body}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>

        <p className="mt-10 text-center font-mono text-[10px] tracking-[0.28em] text-[var(--th-text-faint)]">
          TWO PEOPLE · ONE BOARD · THREE HOURS
        </p>
      </section>

      {/* The seal, and the way in. The last thing on the page should be the
          thing the page is for. */}
      <section className="briefing-close relative isolate overflow-hidden">
        <img
          src="/approach/30-lobby.webp"
          alt="The agency seal, inlaid in the lobby floor"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div aria-hidden className="briefing-band-grade absolute inset-0" />

        <div className="relative flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
          <p className="max-w-md font-mono text-[11px] leading-relaxed tracking-[0.2em] text-[var(--th-text-dim)]">
            SOMEBODY IS ALWAYS COMPROMISED.
          </p>
          <button
            type="button"
            onClick={onEnter}
            className="flex min-w-[15rem] items-center justify-center gap-2.5 border border-[var(--th-accent)] bg-[var(--th-accent)]/10 px-6 py-3.5 font-mono text-[11px] font-bold tracking-[0.24em] text-[var(--th-accent)] shadow-[0_0_24px_var(--th-glow)] transition duration-300 hover:-translate-y-0.5 hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] hover:shadow-[0_0_40px_var(--th-glow-strong)]"
          >
            INITIALISE UPLINK
          </button>
        </div>
      </section>
    </div>
  );
}
