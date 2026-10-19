"use client";

import { useEffect, useRef, useState } from "react";
import type { Player, Session } from "@/lib/types";
import CyberBriefing from "@/components/landing/CyberBriefing";

/**
 * The CIA terminal entrance.
 *
 * The corridor is footage — public/landing.mp4, running at quarter speed on a
 * loop behind all three acts. That one decision sets the rest of the file.
 * An earlier version drew the room in CSS: a wall of six wireframe monitors
 * angled into a curve, a perspective floor grid, and light spilling off the
 * screens onto a table. All of it existed to fake the depth the footage now
 * has for real, so all of it is gone. Two renderings of the same room read as
 * a mistake, not as set dressing.
 *
 * What is left is chrome over a plate: a header, the console you came here to
 * press, and a telemetry rail. Everything is translucent and blurred, because
 * it has to sit on moving footage without hiding it or getting lost in it.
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

/** How much slower than life the corridor runs. */
const FILM_RATE = 0.25;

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
  const [hexStream, setHexStream] = useState("0x4A 0x8F 0x12 0xC9 0x7E 0x33 0xA1");
  const roomRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const filmRef = useRef<HTMLVideoElement>(null);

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
   * The corridor, at quarter speed.
   *
   * playbackRate is not an attribute — it lives only on the element, and it
   * resets to 1 whenever a source loads. So it is asserted on mount and again
   * on the events that can clear it, rather than set once and trusted.
   *
   * Anyone who asked for reduced motion gets the first frame and nothing
   * else. A slow loop is still a loop, and this one fills the screen.
   */
  useEffect(() => {
    const film = filmRef.current;
    if (!film) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      film.pause();
      return;
    }

    const slow = () => {
      film.playbackRate = FILM_RATE;
    };

    slow();
    film.addEventListener("loadedmetadata", slow);
    film.addEventListener("canplay", slow);
    film.addEventListener("play", slow);

    /**
     * Autoplay is refused far more often than it looks, and the refusal is
     * silent: the promise rejects, the element sits at readyState 0, and the
     * entrance shows a black rectangle where the corridor should be.
     *
     * An earlier version swallowed that rejection on the grounds that the
     * poster frame would stand in for it. There is no poster frame — the
     * element has no `poster`, so a refused autoplay renders nothing at all.
     * The comment was describing a fallback that did not exist.
     *
     * So the refusal is recovered from instead of ignored. The browser will
     * allow playback once the visitor has interacted with the page, so the
     * first thing they do is taken as that permission. The listeners are
     * one-shot in effect: once a play() resolves, `started` latches and every
     * later gesture is a no-op.
     */
    let started = false;

    const start = () => {
      if (started) return;
      void film
        .play()
        .then(() => {
          started = true;
          slow();
        })
        .catch(() => {
          // Still refused. A gesture will come, or it will not.
          if (film.readyState === 0 && film.networkState !== 2) film.load();
        });
    };

    start();

    const gestures = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    gestures.forEach((g) =>
      window.addEventListener(g, start, { passive: true }),
    );

    return () => {
      film.removeEventListener("loadedmetadata", slow);
      film.removeEventListener("canplay", slow);
      film.removeEventListener("play", slow);
      gestures.forEach((g) => window.removeEventListener(g, start));
    };
  }, []);

  /**
   * The torch.
   *
   * A dark room wants a light you carry, so a soft beam follows the pointer
   * and the room lifts under it. The position is written to CSS custom
   * properties rather than to React state — at pointer rate that would be a
   * re-render of the whole entrance per mouse move, and the paint is all the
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

    // The same stuck-latch guard as the approach below: `frame` is cleared
    // only by paint(), so a frame that is never delivered — a hidden tab —
    // would leave the beam ignoring the pointer for the rest of the session.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    room.dataset.torch = "on";
    window.addEventListener("pointermove", onMove, { passive: true });
    room.addEventListener("pointerleave", onLeave);
    room.addEventListener("pointerenter", onEnterRoom);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      room.removeEventListener("pointerleave", onLeave);
      room.removeEventListener("pointerenter", onEnterRoom);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  /**
   * The approach.
   *
   * Scrolling advances a camera rather than a page, and the whole move hangs
   * off one number: --p, from 0 at the door to 1 in the room. Written to the
   * stage element, never to React state — this fires on every scroll event,
   * and re-rendering per frame would make the move stutter on exactly the
   * phones it is meant to impress.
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

    /**
     * The coalescing guard above is a latch, and a latch can stick.
     *
     * `frame` is only ever cleared by paint(), so if a queued frame is never
     * delivered the guard stays closed and every later scroll is dropped —
     * the entrance freezes at whatever --p it last wrote while the page goes
     * on scrolling underneath it. A browser stops delivering frames whenever
     * the tab is hidden or backgrounded, which is the common case, not an
     * exotic one: scroll halfway in, switch tabs, come back, and the room is
     * stuck at a third of the way with the door still half across it.
     *
     * So the latch is released whenever the page becomes visible again, and
     * the state is repainted from the real scroll position rather than
     * waiting for a scroll that may never come.
     */
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      paint();
    };

    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    // Coming back from the back/forward cache restores the scroll position
    // without firing a scroll event, so the same repaint is needed there.
    window.addEventListener("pageshow", onVisible);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, []);

  return (
    <>
      <div ref={trackRef} className="approach approach-track relative w-full">
      <div
        ref={stageRef}
        className="approach-stage crt-screen crt-scanlines crt-flicker flex w-full flex-col text-[var(--th-text)]"
      >
        {/* ==== The corridor ========================================= *
         * Behind every act, so the door opens onto somewhere real and
         * the room is standing in it rather than in front of a picture
         * of it. object-cover, because the plate has to fill a phone in
         * portrait as readily as a desktop in landscape.                */}
        <div aria-hidden className="corridor-plate pointer-events-none absolute inset-0 z-0">
          <video
            ref={filmRef}
            className="corridor-film h-full w-full object-cover"
            src="/landing.mp4"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            // Decorative footage, and the poster frame is the first frame
            // anyway — there is nothing here for a screen reader to want.
            aria-hidden
            tabIndex={-1}
          />
          {/* The grade. Footage shot for its own sake is too bright and too
              even to put type on, so this pulls the corners down to the
              room's black and deepens as you arrive — the corridor is the
              subject at the door and the backdrop once you are inside. */}
          <div className="corridor-grade absolute inset-0" />
        </div>

        {/* ==== Act one: the door ==================================== */}
        <div
          aria-hidden
          className="act-door pointer-events-none absolute inset-0 z-40 grid place-items-center"
        >
          {/* The two leaves, drawing apart as you approach.
           *
           * Smoked, not solid. They used to be opaque gradients, which
           * meant the first thing the entrance showed was a shutter over
           * its own footage — you could not see the corridor until the
           * doors had most of the way open. Now they are dark glass with
           * the corridor glowing through, blurred while they are shut and
           * resolving as they part.
           *
           * The sub-level signage that used to be set into them is gone.
           * It sat at the same height as the title, so the card read as
           * doubled — two blocks of tracked-out mono on top of each
           * other. If it comes back it goes near the floor, not here. */}
          <div className="absolute inset-0 flex">
            <div className="door-leaf door-left relative h-full w-1/2 border-r border-[var(--th-line)]">
              <div className="absolute inset-y-0 right-0 w-px bg-[var(--th-accent)] opacity-40" />
              {/* The sodium lamps set into the wall, the same ones burning
                  down the corridor behind. They are what says the door is a
                  door in this room rather than a panel over a video. */}
              <div className="absolute top-[28%] left-8 h-8 w-1.5 bg-[var(--th-lamp)] opacity-70 shadow-[0_0_26px_8px_var(--th-lamp-glow)]" />
              <div className="absolute bottom-[22%] left-8 h-8 w-1.5 bg-[var(--th-lamp)] opacity-45 shadow-[0_0_26px_8px_var(--th-lamp-glow)]" />
            </div>
            <div className="door-leaf door-right relative h-full w-1/2">
              <div className="absolute inset-y-0 left-0 w-px bg-[var(--th-accent)] opacity-40" />
              <div className="absolute top-[28%] right-8 h-8 w-1.5 bg-[var(--th-lamp)] opacity-70 shadow-[0_0_26px_8px_var(--th-lamp-glow)]" />
              <div className="absolute bottom-[22%] right-8 h-8 w-1.5 bg-[var(--th-lamp)] opacity-45 shadow-[0_0_26px_8px_var(--th-lamp-glow)]" />
            </div>
          </div>

          {/* Only as much shade as the type needs, falling off to nothing
              well before the edges — the corridor has to stay legible
              through it. */}
          <div className="title-scrim absolute inset-0" />

          <div className="relative z-10 px-6 text-center">
            <p className="font-mono text-[12px] font-semibold tracking-[0.22em] text-[var(--th-danger)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-[13px]">
              TOP SECRET // SCI // EYES ONLY
            </p>
            <h1 className="mt-4 font-mono text-[clamp(1.6rem,7vw,3rem)] font-extrabold tracking-[0.14em] text-[var(--th-text-bright)] drop-shadow-[0_0_26px_var(--th-glow-signal)] [text-shadow:0_2px_24px_rgba(0,0,0,0.95)]">
              THE FALLING STAR
            </h1>
            <p className="mt-3 font-mono text-[12px] tracking-[0.18em] text-[var(--th-text-dim)] sm:text-[13px] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              CENTRAL INTELLIGENCE AGENCY
            </p>
          </div>
        </div>

        {/* ==== Act two: the walk ==================================== *
         * No drawn corridor any more — the plate is the corridor, and it
         * pushes in on --p. All this layer does is throw the lamp light
         * off the walls forward as you pass between them.               */}
        <div
          aria-hidden
          className="act-walk pointer-events-none absolute inset-0 z-10"
        >
          <div className="lamp-rail lamp-rail-left absolute inset-y-0 left-0 w-[22vw]" />
          <div className="lamp-rail lamp-rail-right absolute inset-y-0 right-0 w-[22vw]" />
        </div>

        {/* Keep going. */}
        <div
          aria-hidden
          className="approach-cue pointer-events-none absolute inset-x-0 bottom-6 z-50 text-center font-mono text-[12px] tracking-[0.2em] text-[var(--th-text-dim)]"
        >
          SCROLL TO ENTER
          <div className="mx-auto mt-2 h-6 w-px animate-pulse bg-[var(--th-accent)]" />
        </div>

        {/* ==== Act three: the room ================================== */}
        <div ref={roomRef} className="act-room relative flex min-h-full w-full flex-col">
          {/* The dark of the room, closing in at the edges. Lighter than it
              was — at 200px/70px it ate most of the corridor, which is the
              one thing on this screen that should not be eaten. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-30 shadow-[inset_0_0_140px_20px_var(--th-night)]"
          />

          {/* The torch you are carrying. Above the vignette and above the
              content: below either one, the room's own darkness paints
              straight back over the beam and there is nothing left to see. It
              blends with `screen`, so it only ever lightens — text underneath
              stays legible and nothing it crosses is obscured. */}
          <div aria-hidden className="torch pointer-events-none absolute inset-0 z-[35]" />

          {/* ---- Chrome ------------------------------------------------ */}

          <header className="hud-rail relative z-30 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 font-mono text-[12px] tracking-[0.1em] text-[var(--th-text-dim)] sm:px-8">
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
              {/* Hidden on the narrowest screens: it is atmosphere, and at
                  375px it wrapped the header onto a second line and pushed
                  REC off it. */}
              <span className="hidden min-w-[15ch] text-right text-[var(--th-thread)] xs:inline sm:inline">
                {utcTime || "SYNCHRONISING…"}
              </span>
              <span className="flex items-center gap-1.5 text-[var(--th-danger)]">
                <span className="rec-pulse inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-danger)]" />
                <span className="text-[11px] font-bold tracking-[0.1em]">REC</span>
              </span>
            </div>
          </header>

          <div className="relative z-20 mx-auto flex w-full max-w-[92rem] flex-1 flex-col px-3 pt-4 pb-4 sm:px-8 sm:pt-5">
            {/* ---- The console, standing in the corridor ---------------- *
             * A panel rather than bare type. Footage moves under it, and
             * anything set straight onto that either fights the frame or
             * disappears into it — so the console gets its own smoked glass
             * to sit on and the corridor keeps moving around the edges.    */}
            <section className="console-rise relative mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center py-6 text-center sm:py-7">
              <div className="console-plate relative flex w-full flex-col items-center px-5 py-9 sm:px-10 sm:py-11">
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

                <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--th-accent)] sm:text-[13px]">
                  CENTRAL INTELLIGENCE AGENCY · SPECIAL OPERATIONS
                </p>

                <h1 className="decode-in mt-3 font-mono text-[clamp(1.7rem,6vw,3rem)] font-extrabold tracking-[0.14em] text-[var(--th-text-bright)] drop-shadow-[0_0_26px_var(--th-glow-signal)]">
                  THE FALLING STAR
                </h1>

                <div
                  aria-hidden
                  className="mt-4 h-px w-40 bg-gradient-to-r from-transparent via-[var(--th-accent)] to-transparent opacity-60"
                />

                <p className="mt-4 max-w-lg font-mono text-[14px] leading-relaxed tracking-[0.06em] text-[var(--th-text-dim)] sm:text-[15px]">
                  SOMEBODY IS ALWAYS COMPROMISED. DECRYPT THE SIGNAL. RECOVER THE ARCHIVE.
                </p>

                {/* Enter and quit are the caller's — see the note at the top. */}
                <div className="mt-9 flex w-full max-w-sm flex-col items-stretch gap-3.5 sm:max-w-none sm:flex-row sm:justify-center sm:gap-5">
                  <button
                    type="button"
                    onClick={onEnter}
                    className="flex min-w-[15rem] items-center justify-center gap-2.5 border border-[var(--th-accent)] bg-[var(--th-accent)]/10 px-6 py-3.5 font-mono text-[14px] font-bold tracking-[0.12em] text-[var(--th-accent)] shadow-[0_0_24px_var(--th-glow)] backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] hover:shadow-[0_0_40px_var(--th-glow-strong)]"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
                      <polygon points="5,3 19,12 5,21" />
                    </svg>
                    {user ? (session ? "RESUME OPERATION" : "ACCESS TERMINAL") : "INITIALISE UPLINK"}
                  </button>

                  <button
                    type="button"
                    onClick={onQuit}
                    className="flex min-w-[13rem] items-center justify-center gap-2.5 border border-[var(--th-danger)]/40 bg-[var(--th-danger)]/5 px-6 py-3.5 font-mono text-[14px] tracking-[0.12em] text-[var(--th-danger)] backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:border-[var(--th-danger)] hover:bg-[var(--th-danger)]/20 hover:shadow-[0_0_24px_var(--th-glow-danger)]"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                    </svg>
                    SEVER CONNECTION
                  </button>
                </div>

                {/* Fixed height: this readout changes as auth resolves, and
                    the buttons above it should not move when it does. */}
                <div className="mt-8 flex h-5 items-center justify-center font-mono text-[12px] tracking-[0.1em]">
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
              </div>
            </section>

            {/* ---- Telemetry rail --------------------------------------- */}
            <footer className="hud-rail grid grid-cols-1 gap-2 border-t px-3 py-3 font-mono text-[11px] tracking-[0.08em] text-[var(--th-text-faint)] sm:grid-cols-3 sm:px-4">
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

      {/* Everything past the console. The entrance answers "where am I"; this
          answers "what am I being asked to do", which is a different question
          and wants ordinary reading rather than a second camera move. */}
      <CyberBriefing onEnter={onEnter} />
    </>
  );
}
