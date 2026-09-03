"use client";

import { useEffect, useRef, useState } from "react";
import type { Player, Session } from "@/lib/types";

/**
 * The CIA terminal entrance.
 *
 * The reference images are a room, so this is built as one rather than as a
 * page: a floor receding to a horizon, a wall of monitors that angles in at
 * the sides, light off those screens spilling forward, and the console on the
 * table in front of you. Depth is what sells it — a flat row of six equal
 * boxes reads as a dashboard, not a command centre.
 *
 * Every colour is a --th-* token. Hard-coding the palette here would make the
 * theme system decorative, and re-tuning the phosphor would mean editing this
 * file instead of one block of CSS.
 *
 * Two rules this file has to keep:
 *   - Nothing time- or random-derived may be computed during render. The
 *     clock and the datastream start empty or constant and move in effects,
 *     or the server and the client disagree and React throws the tree away.
 *   - Enter and quit belong to the caller. This screen never talks to
 *     Supabase; leaving a case is one flow with one confirmation, and it
 *     lives in src/app/page.tsx alongside the noir entrance's.
 */

type Cam = {
  id: number;
  label: string;
  place: string;
  art: "corridor" | "table" | "cell" | "sat" | "vault" | "scope";
};

const CAMS: Cam[] = [
  { id: 1, label: "CAM 01", place: "LANGLEY SUB-4", art: "corridor" },
  { id: 2, label: "CAM 02", place: "SITUATION ROOM", art: "table" },
  { id: 3, label: "CAM 03", place: "OPEN FREQUENCY", art: "scope" },
  { id: 4, label: "CAM 04", place: "SAT-09 DOWNLINK", art: "sat" },
  { id: 5, label: "CAM 05", place: "INTERROGATION B", art: "cell" },
  { id: 6, label: "CAM 06", place: "VAULT ENCLOSURE", art: "vault" },
];

/** The wireframe inside a monitor. */
function CamArt({ art }: { art: Cam["art"] }) {
  const line = "stroke-[var(--th-thread)]";
  const hot = "stroke-[var(--th-accent)]";

  if (art === "corridor") {
    return (
      <svg viewBox="0 0 100 75" className={`h-full w-full fill-none ${line}`} strokeWidth="0.8">
        <polygon points="4,2 96,2 68,26 32,26" opacity="0.4" />
        <polygon points="32,26 68,26 68,52 32,52" opacity="0.55" />
        <polygon points="4,73 96,73 68,52 32,52" opacity="0.4" />
        <line x1="4" y1="2" x2="32" y2="26" opacity="0.35" />
        <line x1="96" y1="2" x2="68" y2="26" opacity="0.35" />
        {/* Somebody is down there. */}
        <g className={hot} strokeWidth="1.4">
          <circle cx="50" cy="35" r="2.4" />
          <line x1="50" y1="38" x2="50" y2="45" />
          <line x1="50" y1="45" x2="47" y2="50" />
          <line x1="50" y1="45" x2="53" y2="50" />
        </g>
      </svg>
    );
  }

  if (art === "table") {
    return (
      <svg viewBox="0 0 100 75" className={`h-full w-full fill-none ${line}`} strokeWidth="0.8">
        <polygon points="32,24 68,24 86,56 14,56" opacity="0.65" />
        <line x1="32" y1="24" x2="68" y2="24" className={hot} strokeWidth="1.1" opacity="0.9" />
        {[24, 40, 56, 72].map((x) => (
          <rect key={`t${x}`} x={x - 4} y="15" width="8" height="6" opacity="0.45" />
        ))}
        {[26, 46, 66].map((x) => (
          <rect key={`b${x}`} x={x - 4} y="60" width="8" height="6" opacity="0.45" />
        ))}
        <circle cx="50" cy="39" r="6" className={hot} strokeWidth="1.1" />
      </svg>
    );
  }

  if (art === "cell") {
    return (
      <svg viewBox="0 0 100 75" className={`h-full w-full fill-none ${line}`} strokeWidth="0.8">
        <rect x="18" y="12" width="64" height="52" opacity="0.5" />
        <line x1="50" y1="12" x2="50" y2="23" className="stroke-[var(--th-danger)]" strokeWidth="1" />
        <circle cx="50" cy="25" r="2" className="fill-[var(--th-danger)] stroke-none" />
        <rect x="38" y="41" width="24" height="15" opacity="0.65" />
        <circle cx="50" cy="35" r="2.4" className={hot} strokeWidth="1.3" />
      </svg>
    );
  }

  if (art === "sat") {
    return (
      <svg viewBox="0 0 100 75" className={`h-full w-full fill-none ${line}`} strokeWidth="0.8">
        <ellipse cx="50" cy="38" rx="34" ry="24" opacity="0.35" strokeDasharray="3 3" />
        <ellipse cx="50" cy="38" rx="34" ry="10" opacity="0.3" />
        <line x1="16" y1="38" x2="84" y2="38" opacity="0.25" />
        <line x1="50" y1="14" x2="50" y2="62" opacity="0.25" />
        <circle cx="50" cy="38" r="18" opacity="0.45" />
        {[
          [62, 30],
          [38, 44],
          [56, 48],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.7" className="fill-[var(--th-accent)] stroke-none" />
        ))}
      </svg>
    );
  }

  if (art === "vault") {
    return (
      <svg viewBox="0 0 100 75" className={`h-full w-full fill-none ${line}`} strokeWidth="0.8">
        <circle cx="50" cy="38" r="23" opacity="0.55" />
        <circle cx="50" cy="38" r="16" opacity="0.35" strokeDasharray="2 3" />
        <circle cx="50" cy="38" r="5" opacity="0.6" />
        <g className={hot} strokeWidth="1.1">
          <line x1="27" y1="38" x2="36" y2="38" />
          <line x1="64" y1="38" x2="73" y2="38" />
          <line x1="50" y1="15" x2="50" y2="24" />
          <line x1="50" y1="52" x2="50" y2="61" />
        </g>
      </svg>
    );
  }

  // An audio scope rather than a picture.
  return (
    <svg viewBox="0 0 100 75" className="h-full w-full" preserveAspectRatio="none">
      {Array.from({ length: 20 }, (_, i) => (
        <rect
          key={i}
          className="scope-bar fill-[var(--th-accent)]"
          x={3 + i * 4.8}
          y="22"
          width="2.4"
          height="32"
          opacity="0.7"
          style={{ animationDelay: `${(i % 7) * 0.12}s` }}
        />
      ))}
    </svg>
  );
}

function Monitor({
  cam,
  active,
  onSelect,
  className = "",
  delay = 0,
}: {
  cam: Cam;
  active: boolean;
  onSelect: () => void;
  className?: string;
  delay?: number;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      data-live={active ? "on" : "off"}
      aria-pressed={active}
      aria-label={`${cam.label}, ${cam.place}`}
      style={{ animationDelay: `${delay}ms` }}
      className={`cam-tile wall-rise group relative block w-full overflow-hidden text-left ${className}`}
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="cam-drift absolute inset-0 px-2 pt-7 pb-4 opacity-55 md:p-3 transition-opacity duration-300 group-hover:opacity-90">
          {cam.art === "scope" ? (
            <>
              <div className="cctv-static absolute inset-0 opacity-25" />
              <CamArt art="scope" />
            </>
          ) : (
            <CamArt art={cam.art} />
          )}
        </div>
      </div>

      {/* The curve of the glass: light pools centre, falls off at the edge. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_20%,rgba(0,0,0,0.6)_100%)]"
      />

      <div className="relative flex items-start justify-between px-2 pt-1.5 font-mono text-[8px] leading-tight tracking-[0.14em]">
        <span className="flex flex-col">
          <span className={active ? "text-[var(--th-accent)]" : "text-[var(--th-text-dim)]"}>
            {cam.label}
          </span>
          <span className="text-[var(--th-text-faint)]">{cam.place}</span>
        </span>
        <span className="rec-pulse mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--th-danger)]" />
      </div>

      <div className="absolute right-2 bottom-1.5 font-mono text-[7px] tracking-[0.14em] text-[var(--th-text-faint)]">
        {active ? "FOCUS" : "LIVE"} · S-0{cam.id}
      </div>
    </button>
  );
}

export default function CyberCiaLanding({
  onEnter,
  onQuit,
  user,
  player,
  session,
  loading,
}: {
  onEnter: () => void;
  onQuit: () => void;
  user: unknown;
  player: Player | null;
  session: Session | null;
  loading: boolean;
}) {
  // Empty, not the current time: the server has no clock to agree with.
  const [utcTime, setUtcTime] = useState("");
  const [activeCam, setActiveCam] = useState<number | null>(null);
  const [hexStream, setHexStream] = useState("0x4A 0x8F 0x12 0xC9 0x7E 0x33 0xA1");
  const roomRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function tick() {
      setUtcTime(new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC");
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const chars = "0123456789ABCDEF";
    const id = setInterval(() => {
      let next = "";
      for (let i = 0; i < 7; i++) {
        next +=
          "0x" +
          chars[Math.floor(Math.random() * 16)] +
          chars[Math.floor(Math.random() * 16)] +
          " ";
      }
      setHexStream(next.trim());
    }, 450);
    return () => clearInterval(id);
  }, []);

  /**
   * The torch.
   *
   * A dark room wants a light you carry, so a soft beam follows the pointer
   * and the room lifts under it. The position is written to CSS custom
   * properties rather than to React state — at pointer rate that would be a
   * re-render of the whole wall per mouse move, and the paint is all the
   * browser needs anyway. One rAF coalesces a burst of events into one write.
   *
   * Skipped entirely for a coarse pointer (there is no cursor to follow on a
   * phone) and for anyone who asked for reduced motion.
   */
  useEffect(() => {
    const room = roomRef.current;
    if (!room) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let x = 0;
    let y = 0;

    // Arrow consts, not function declarations: a hoisted declaration could in
    // principle run before the null guard above, so TypeScript throws the
    // narrowing away and every use of `room` needs a `!`.
    const paint = () => {
      frame = 0;
      room.style.setProperty("--torch-x", `${x}px`);
      room.style.setProperty("--torch-y", `${y}px`);
    };

    const onMove = (e: PointerEvent) => {
      const box = room.getBoundingClientRect();
      x = e.clientX - box.left;
      y = e.clientY - box.top;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = () => {
      room.dataset.torch = "off";
    };

    const onEnterRoom = () => {
      room.dataset.torch = "on";
    };

    room.dataset.torch = "on";
    window.addEventListener("pointermove", onMove, { passive: true });
    room.addEventListener("pointerleave", onLeave);
    room.addEventListener("pointerenter", onEnterRoom);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      room.removeEventListener("pointerleave", onLeave);
      room.removeEventListener("pointerenter", onEnterRoom);
    };
  }, []);

  /**
   * The approach.
   *
   * Scrolling advances a camera rather than a page, and the whole move hangs
   * off one number: --p, from 0 at the door to 1 in the room. Written to the
   * stage element, never to React state — this fires on every scroll event,
   * and re-rendering six monitors per frame would make the move stutter on
   * exactly the phones it is meant to impress.
   *
   * The resting state is the room, so if this effect never runs — reduced
   * motion, an error, JavaScript still loading — the entrance is complete and
   * both buttons are reachable. The move is decoration over a working page,
   * not the thing that assembles it.
   */
  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;

    const paint = () => {
      frame = 0;
      const travel = track.offsetHeight - window.innerHeight;
      if (travel <= 0) {
        stage.style.setProperty("--p", "1");
        return;
      }
      const top = track.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, -top / travel));
      stage.style.setProperty("--p", p.toFixed(4));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const [leftTop, leftBottom, heroA, heroB, rightTop, rightBottom] = CAMS;

  function pick(id: number) {
    setActiveCam((current) => (current === id ? null : id));
  }

  return (
    <div ref={trackRef} className="approach approach-track relative w-full">
      <div
        ref={stageRef}
        className="approach-stage crt-screen crt-scanlines crt-flicker flex w-full flex-col text-[var(--th-text)]"
      >
        {/* ==== Act one: the door ==================================== */}
        <div
          aria-hidden
          className="act-door pointer-events-none absolute inset-0 z-40 grid place-items-center"
        >
          {/* The two leaves, drawing apart as you approach. */}
          <div className="absolute inset-0 flex">
            <div className="door-leaf door-left relative h-full w-1/2 border-r border-[var(--th-line)] bg-[linear-gradient(90deg,var(--th-night)_0%,var(--th-night-soft)_70%,var(--th-panel)_100%)]">
              <div className="absolute inset-y-0 right-0 w-px bg-[var(--th-accent)] opacity-40" />
              <div className="absolute top-1/2 right-6 hidden -translate-y-1/2 text-right font-mono text-[10px] leading-relaxed tracking-[0.3em] text-[var(--th-text-faint)] sm:block">
                SUB-LEVEL 4
                <br />
                RESTRICTED
              </div>
            </div>
            <div className="door-leaf door-right relative h-full w-1/2 bg-[linear-gradient(270deg,var(--th-night)_0%,var(--th-night-soft)_70%,var(--th-panel)_100%)]">
              <div className="absolute inset-y-0 left-0 w-px bg-[var(--th-accent)] opacity-40" />
              <div className="absolute top-1/2 left-6 hidden -translate-y-1/2 font-mono text-[10px] leading-relaxed tracking-[0.3em] text-[var(--th-text-faint)] sm:block">
                AUTHORISED
                <br />
                PERSONNEL
              </div>
            </div>
          </div>

          {/* What is written on the door, before it opens. */}
          <div className="relative z-10 px-6 text-center">
            <p className="font-mono text-[9px] tracking-[0.42em] text-[var(--th-danger)] sm:text-[10px]">
              TOP SECRET // SCI // EYES ONLY
            </p>
            <h1 className="mt-4 font-mono text-[clamp(1.6rem,7vw,3rem)] font-extrabold tracking-[0.22em] text-[var(--th-text-bright)] drop-shadow-[0_0_26px_var(--th-glow-signal)]">
              THE FALLING STAR
            </h1>
            <p className="mt-3 font-mono text-[10px] tracking-[0.3em] text-[var(--th-text-dim)]">
              CENTRAL INTELLIGENCE AGENCY
            </p>
          </div>
        </div>

        {/* ==== Act two: the corridor ================================ */}
        <div
          aria-hidden
          className="act-corridor pointer-events-none absolute inset-0 z-30 grid place-items-center"
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="corridor-ring absolute aspect-[16/10] w-[70vw] border border-[var(--th-thread)] opacity-30 shadow-[0_0_30px_var(--th-glow-signal)]"
              style={
                { "--ring-rate": 1.1 + n * 0.55 } as React.CSSProperties
              }
            />
          ))}
          <div className="absolute h-px w-[60vw] bg-[var(--th-accent)] opacity-20" />
        </div>

        {/* Keep going. */}
        <div
          aria-hidden
          className="approach-cue pointer-events-none absolute inset-x-0 bottom-6 z-50 text-center font-mono text-[9px] tracking-[0.34em] text-[var(--th-text-dim)]"
        >
          SCROLL TO ENTER
          <div className="mx-auto mt-2 h-6 w-px animate-pulse bg-[var(--th-accent)]" />
        </div>

        {/* ==== Act three: the room ================================== */}
        <div
          ref={roomRef}
          className="act-room relative flex min-h-full w-full flex-col"
        >
      {/* ---- The room, back to front ---------------------------------- */}

      {/* Floor, running away to a horizon behind the wall. */}
      <div
        aria-hidden
        className="room-floor pointer-events-none absolute inset-x-[-25%] bottom-0 z-0 h-[58vh] opacity-20"
      />

      {/* Light off the monitors, falling forward onto the table. */}
      <div
        aria-hidden
        className="wall-spill pointer-events-none absolute inset-x-0 top-[4vh] z-0 h-[72vh] opacity-70"
      />

      {/* The dark of the room, closing in at the edges. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-30 shadow-[inset_0_0_200px_70px_var(--th-night)]"
      />

      {/* The torch you are carrying. Above the vignette and above the
          content: below either one, the room's own darkness paints straight
          back over the beam and there is nothing left to see. It blends with
          `screen`, so it only ever lightens — text underneath stays legible
          and nothing it crosses is obscured. */}
      <div aria-hidden className="torch pointer-events-none absolute inset-0 z-[35]" />

      {/* ---- Chrome ---------------------------------------------------- */}

      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--th-line)] bg-[var(--th-night-soft)]/70 px-4 py-2 font-mono text-[10px] tracking-[0.2em] text-[var(--th-text-dim)] backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-accent)] shadow-[0_0_10px_var(--th-glow-strong)]" />
          <span className="font-semibold text-[var(--th-accent)]">
            SECURE NODE // CIA-INTEL-OPS
          </span>
          <span className="hidden text-[var(--th-text-faint)] sm:inline">|</span>
          <span className="hidden sm:inline">CLEARANCE LEVEL 5</span>
        </div>

        <div className="flex items-center gap-4">
          {/* Reserves its width, so the first tick doesn't shift the bar. */}
          {/* Hidden on the narrowest screens: it is atmosphere, and at 375px
              it wrapped the header onto a second line and pushed REC off it. */}
          <span className="hidden min-w-[15ch] text-right text-[var(--th-thread)] xs:inline sm:inline">
            {utcTime || "SYNCHRONISING…"}
          </span>
          <span className="flex items-center gap-1.5 text-[var(--th-danger)]">
            <span className="rec-pulse inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-danger)]" />
            <span className="text-[9px] font-bold tracking-[0.2em]">REC</span>
          </span>
        </div>
      </header>

      <div className="relative z-20 mx-auto flex w-full max-w-[92rem] flex-1 flex-col px-3 pt-4 pb-4 sm:px-8 sm:pt-5">
        {/* ---- The monitor wall --------------------------------------- */}
        <section aria-label="Surveillance array">
          <div className="mb-2.5 flex items-center justify-between font-mono text-[9px] tracking-[0.24em] text-[var(--th-text-dim)]">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 bg-[var(--th-thread)]" />
              SURVEILLANCE ARRAY · LIVE FEEDS
            </span>
            <span className="hidden text-[var(--th-text-faint)] sm:inline">
              ENCRYPTED · 512-BIT
            </span>
          </div>

          {/* The wall wraps: the outer columns turn towards the viewer and the
              centre stays flat, so the eye reads a curve. Flattened under
              900px by .wall-left / .wall-right, where the foreshortening
              costs more than it gives.

              Tiles are sized in vh rather than by aspect ratio. An aspect
              ratio ties their height to the window's *width*, so on a wide
              screen the wall grew until it pushed the console below the fold
              — and the console is the point of the page. */}
          <div className="wall-stage grid grid-cols-2 gap-2.5 md:grid-cols-4 lg:gap-3">
            <div className="contents md:flex md:flex-col md:gap-2.5 lg:gap-3 wall-left">
              <Monitor cam={leftTop} active={activeCam === leftTop.id} onSelect={() => pick(leftTop.id)} className="h-[clamp(58px,9vh,84px)] md:h-[clamp(76px,15vh,132px)]" delay={0} />
              <Monitor cam={leftBottom} active={activeCam === leftBottom.id} onSelect={() => pick(leftBottom.id)} className="h-[clamp(58px,9vh,84px)] md:h-[clamp(76px,15vh,132px)]" delay={90} />
            </div>

            <div className="contents md:col-span-2 md:flex md:flex-col md:gap-2.5 lg:gap-3">
              <Monitor cam={heroA} active={activeCam === heroA.id} onSelect={() => pick(heroA.id)} className="h-[clamp(58px,9vh,84px)] md:h-[clamp(84px,17vh,150px)]" delay={180} />
              <Monitor cam={heroB} active={activeCam === heroB.id} onSelect={() => pick(heroB.id)} className="h-[clamp(58px,9vh,84px)] md:h-[clamp(68px,13vh,114px)]" delay={260} />
            </div>

            <div className="contents md:flex md:flex-col md:gap-2.5 lg:gap-3 wall-right">
              <Monitor cam={rightTop} active={activeCam === rightTop.id} onSelect={() => pick(rightTop.id)} className="h-[clamp(58px,9vh,84px)] md:h-[clamp(76px,15vh,132px)]" delay={340} />
              <Monitor cam={rightBottom} active={activeCam === rightBottom.id} onSelect={() => pick(rightBottom.id)} className="h-[clamp(58px,9vh,84px)] md:h-[clamp(76px,15vh,132px)]" delay={420} />
            </div>
          </div>
        </section>

        {/* ---- The console, on the table in front of you --------------- */}
        <section className="console-rise relative mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center py-6 text-center sm:py-7">
          <div className="relative mb-5 flex items-center justify-center">
            <div className="radar-sweep absolute h-28 w-28 rounded-full opacity-30 sm:h-36 sm:w-36" />

            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[var(--th-line)] bg-[var(--th-night-soft)] p-3 shadow-[0_0_45px_var(--th-glow)] sm:h-28 sm:w-28">
              <svg viewBox="0 0 100 100" className="h-full w-full fill-none">
                <circle
                  className="ring-back stroke-[var(--th-thread)]"
                  cx="50"
                  cy="50"
                  r="46"
                  strokeWidth="1"
                  strokeDasharray="6 5"
                />
                <circle
                  className="ring-slow stroke-[var(--th-thread)]"
                  cx="50"
                  cy="50"
                  r="38"
                  strokeWidth="0.8"
                  strokeDasharray="2 6"
                />
                <polygon
                  className="stroke-[var(--th-accent)]"
                  fill="var(--th-glow)"
                  points="50,16 54,42 80,42 58,56 68,82 50,66 32,82 42,56 20,42 46,42"
                  strokeWidth="1.8"
                />
                <circle className="fill-[var(--th-thread)]" cx="50" cy="50" r="4" />
              </svg>
            </div>
          </div>

          <p className="font-mono text-[9px] tracking-[0.42em] text-[var(--th-accent)] sm:text-[10px]">
            CENTRAL INTELLIGENCE AGENCY · SPECIAL OPERATIONS
          </p>

          <h1 className="decode-in mt-3 font-mono text-[clamp(1.7rem,6vw,3rem)] font-extrabold tracking-[0.25em] text-[var(--th-text-bright)] drop-shadow-[0_0_26px_var(--th-glow-signal)]">
            THE FALLING STAR
          </h1>

          <div
            aria-hidden
            className="mt-4 h-px w-40 bg-gradient-to-r from-transparent via-[var(--th-accent)] to-transparent opacity-60"
          />

          <p className="mt-4 max-w-md font-mono text-[10px] leading-relaxed tracking-[0.18em] text-[var(--th-text-dim)] sm:text-[11px]">
            SOMEBODY IS ALWAYS COMPROMISED. DECRYPT THE SIGNAL. RECOVER THE ARCHIVE.
          </p>

          {/* Enter and quit are the caller's — see the note at the top. */}
          <div className="mt-9 flex w-full max-w-sm flex-col items-stretch gap-3.5 sm:max-w-none sm:flex-row sm:justify-center sm:gap-5">
            <button
              type="button"
              onClick={onEnter}
              className="flex min-w-[15rem] items-center justify-center gap-2.5 border border-[var(--th-accent)] bg-[var(--th-accent)]/10 px-6 py-3.5 font-mono text-[11px] font-bold tracking-[0.24em] text-[var(--th-accent)] shadow-[0_0_24px_var(--th-glow)] transition duration-300 hover:-translate-y-0.5 hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] hover:shadow-[0_0_40px_var(--th-glow-strong)]"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2">
                <polygon points="5,3 19,12 5,21" />
              </svg>
              {user ? (session ? "RESUME OPERATION" : "ACCESS TERMINAL") : "INITIALISE UPLINK"}
            </button>

            <button
              type="button"
              onClick={onQuit}
              className="flex min-w-[13rem] items-center justify-center gap-2.5 border border-[var(--th-danger)]/40 bg-[var(--th-danger)]/5 px-6 py-3.5 font-mono text-[11px] tracking-[0.24em] text-[var(--th-danger)] transition duration-300 hover:-translate-y-0.5 hover:border-[var(--th-danger)] hover:bg-[var(--th-danger)]/20 hover:shadow-[0_0_24px_var(--th-glow-danger)]"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
              </svg>
              SEVER CONNECTION
            </button>
          </div>

          {/* Fixed height: this readout changes as auth resolves, and the
              buttons above it should not move when it does. */}
          <div className="mt-8 flex h-5 items-center justify-center font-mono text-[9px] tracking-[0.22em]">
            {loading ? (
              <span className="animate-pulse text-[var(--th-text-faint)]">
                AUTHENTICATING TERMINAL TOKEN…
              </span>
            ) : player ? (
              <span className="flex items-center gap-2 text-[var(--th-thread)]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-thread)]" />
                OPERATIVE {player.name.toUpperCase()} · CLEARANCE{" "}
                {player.badge_no ?? "DELTA-9"}
              </span>
            ) : (
              <span className="text-[var(--th-text-faint)]">
                UNAUTHENTICATED OPERATIVE · GUEST PASS
              </span>
            )}
          </div>
        </section>

        {/* ---- Telemetry rail ----------------------------------------- */}
        <footer className="grid grid-cols-1 gap-2 border-t border-[var(--th-line)] pt-3 font-mono text-[9px] tracking-[0.16em] text-[var(--th-text-faint)] sm:grid-cols-3">
          <span className="flex items-center gap-2 truncate">
            <span className="text-[var(--th-thread)]">DATASTREAM</span>
            <span className="truncate text-[var(--th-accent)]">{hexStream}</span>
          </span>

          <span className="flex items-center gap-2 truncate sm:justify-center">
            <span className="text-[var(--th-thread)]">SITUATION</span>
            <span className="truncate text-[var(--th-text)]">
              {session ? `ACTIVE CASE · ${session.name.toUpperCase()}` : "AWAITING DIRECTIVE"}
            </span>
          </span>

          <span className="flex items-center gap-2 sm:justify-end">
            <span className="text-[var(--th-thread)]">DEFCON</span>
            <span className="font-bold text-[var(--th-danger)]">4 · ACTIVE SURVEILLANCE</span>
          </span>
        </footer>
        </div>
        </div>
      </div>
    </div>
  );
}
