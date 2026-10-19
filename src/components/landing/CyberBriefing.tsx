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
    body: "Nobody starts before the hall opens. Make your own mark, and then wait; at the exact same instant, the case will open at every single desk.",
  },
  {
    n: "02",
    kicker: "NO CLOCK",
    title: "Nothing is timed",
    body: "There is never a slide that runs out, nor a puzzle that expires. Neither a careful nor a hurried team gets penalized for its speed or care.",
  },
  {
    n: "03",
    kicker: "ONE PASS",
    title: "Briefings do not repeat",
    body: "Once you have dismissed the slide, it is gone forever. Take note of any facts you hear — times, names, numbers.",
  },
  {
    n: "04",
    kicker: "CHOOSE ONE",
    title: "An interview is spent",
    body: "Each stage of the case buys your team one interview, and it cannot be taken back. Inside that room nothing runs out; ask the person everything you have.",
  },
  {
    n: "05",
    kicker: "SAY WHY",
    title: "A name is not enough",
    body: "A single name, and a single reason. The reason is analyzed and is what determines whether the team figured out the name or came up with the name just by coincidence.",
  },
];

/** `src` is a photograph of that screen in /public/landing. Left off until
 *  there is a case worth photographing on it. */
const PLAY: { n: string; title: string; body: string; src?: string }[] = [
  {
    n: "01",
    title: "The desk",
    body: "Everything handed over to you, classified in files, scenes and locked objects.",
  },
  {
    n: "02",
    title: "The dossiers",
    body: "One page at a time. Official documents, financial statements, and the official report.",
  },
  {
    n: "03",
    title: "The interview room",
    body: "Everyone released, one of them per stage. Ask a question, then answer them back.",
  },
  {
    n: "04",
    title: "The evidence",
    body: "Documents and photos. Zoom in – the evidence is always found in fine print.",
  },
  {
    n: "05",
    title: "The board",
    body: "Pin important details and tie them up with threads. Your partner sees everything that changes.",
  },
  {
    n: "06",
    title: "The standings",
    body: "Every room of the case, listed and updated while the hall works.",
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
        <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--th-accent)] sm:text-[13px]">
          {eyebrow}
        </p>
        <h2 className="mt-3 font-mono text-[clamp(1.4rem,5vw,2.4rem)] font-extrabold tracking-[0.1em] text-[var(--th-text-bright)] [text-shadow:0_2px_24px_rgba(0,0,0,0.9)]">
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
                <span className="font-mono text-[12px] font-bold tracking-[0.14em] text-[var(--th-accent)]">
                  {r.kicker}
                </span>
                <span className="font-mono text-[12px] text-[var(--th-text-faint)]">
                  {r.n}
                </span>
              </div>
              <h3 className="mt-3 font-mono text-[18px] font-bold tracking-[0.01em] text-[var(--th-text-bright)]">
                {r.title}
              </h3>
              <p className="mt-2 text-[16px] leading-relaxed text-[var(--th-text-dim)]">
                {r.body}
              </p>
            </li>
          ))}

          {/* Fills the sixth cell of the grid rather than leaving a hole, and
              is the one place on this page that says what the case is. */}
          <li className="flex flex-col justify-center bg-[var(--th-night-soft)] p-6">
            <p className="text-[16px] leading-relaxed text-[var(--th-text-dim)]">
              Assassination, five suspects and a report with full confidence,
              good writing, and{" "}
              <span className="text-[var(--th-accent)]">completely wrong</span>.
            </p>
            <p className="mt-3 font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-faint)]">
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
              {/* A screen of the real thing once one has been photographed.
                  A card with no shot yet keeps the framed placeholder rather
                  than a broken image, so the section stays presentable while
                  they arrive one at a time. */}
              <div className="relative grid aspect-[16/10] place-items-center overflow-hidden border border-[var(--th-line)] bg-[var(--th-surface)]">
                {p.src ? (
                  <img
                    src={p.src}
                    alt={p.title}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <>
                    <span className="font-mono text-[12px] tracking-[0.14em] text-[var(--th-text-faint)]">
                      {p.n}
                    </span>
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-3 border border-[var(--th-line)] opacity-40"
                    />
                  </>
                )}
              </div>
              <figcaption className="mt-3">
                <h3 className="font-mono text-[17px] font-bold tracking-[0.01em] text-[var(--th-text-bright)]">
                  {p.title}
                </h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--th-text-dim)]">
                  {p.body}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>

        <p className="mt-10 text-center font-mono text-[12px] tracking-[0.16em] text-[var(--th-text-faint)]">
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
          <p className="max-w-lg font-mono text-[15px] leading-relaxed tracking-[0.08em] text-[var(--th-text-dim)]">
            SOMEBODY IS ALWAYS COMPROMISED.
          </p>
          <button
            type="button"
            onClick={onEnter}
            className="flex min-w-[15rem] items-center justify-center gap-2.5 border border-[var(--th-accent)] bg-[var(--th-accent)]/10 px-6 py-3.5 font-mono text-[14px] font-bold tracking-[0.12em] text-[var(--th-accent)] shadow-[0_0_24px_var(--th-glow)] transition duration-300 hover:-translate-y-0.5 hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] hover:shadow-[0_0_40px_var(--th-glow-strong)]"
          >
            INITIALISE UPLINK
          </button>
        </div>
      </section>
    </div>
  );
}
