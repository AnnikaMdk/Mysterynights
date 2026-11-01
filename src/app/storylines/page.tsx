"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import SettingsMenu from "@/components/SettingsMenu";
import FogBackground from "@/components/FogBackground";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import type { Storyline } from "@/lib/types";
import { useScreenLoading } from "@/lib/screenReady";

export default function StorylinesPage() {
  const router = useRouter();
  const { settings } = useSettings();
  const { player, session, loading: sessionLoading, refreshPlayer } = useSession();
  /**
   * What whoever is on this board is calling themselves.
   *
   * A team name or one player's — a board can be a pair or a single person,
   * and the field does not care which. Asked here because here is the only
   * moment it can be asked: a room is named once, as it is made. Blank is
   * allowed and falls back to the badge, so nobody is held at a text box.
   */
  const [teamName, setTeamName] = useState("");

  const [storylines, setStorylines] = useState<Storyline[]>([]);
  const [loading, setLoading] = useState(true);
  useScreenLoading(loading);
  const [chosen, setChosen] = useState<Storyline | null>(null);
  const [justJoined, setJustJoined] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("storylines")
      .select("*")
      .order("sort_order")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setStorylines((data ?? []) as Storyline[]);
        setLoading(false);
      });
  }, []);

  /**
   * Open a case, always self-running.
   *
   * There used to be a second button here — "A MANAGER WILL RUN IT" — that
   * opened the case with auto_run false. It was a trap at a hosted event. A
   * leader reads that label, sees the manager standing at the front of the
   * hall, and picks it; advance_session() then returns 0 forever and that
   * room sits at an empty desk while the other thirty get their briefing.
   * Nothing on screen says why.
   *
   * The capability is not gone, only the chance to choose it by accident:
   * the manager can still take pacing off any room from the Control Room,
   * which is where someone who actually wants it will be.
   */
  async function startCase(storyline: Storyline) {
    setBusy(true);
    setError(null);

    const { error } = await supabase.rpc("start_session", {
      p_storyline_id: storyline.id,
      // What they called themselves, or failing that whoever opened it.
      // Never the case title: thirty rooms all called Falling Star is thirty
      // identical lines on the standings and thirty identical cards in the
      // control room, and no way to say which one is the table by the window.
      p_name:
        teamName.trim() ||
        (player?.name ? `${player.name}'s room` : storyline.title),
      p_auto_run: true,
    });

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    await refreshPlayer();
    // Deliberately no redirect. The card below explains the case and waits
    // for a decision — navigating away turned it into a flash you could miss.
    setJustJoined(true);
    setChosen(null);
    setBusy(false);
  }

  /**
   * OKAY, on the card that says which case you are on.
   *
   * This has been a dead button twice, and both times the failure was silent
   * — the proxy sent the player back here and nothing said why. So it now
   * asks the same question the proxy will ask, BEFORE navigating, and puts
   * the answer on screen if it is not what we expect.
   *
   * The navigation itself goes through the browser rather than the router:
   * the App Router caches route payloads, and /table is very likely in that
   * cache as the redirect it served before this player had a case — every
   * player hits /table first, is bounced here to pick one, and that bounce
   * is what gets cached. router.push() would replay it and land them back on
   * this screen.
   */
  async function goToTable() {
    setBusy(true);
    setError(null);

    const { data: sessionId, error: rpcError } = await supabase.rpc(
      "current_session_id",
    );

    if (rpcError) {
      setError(
        `The desk check failed, so the door would have sent you back here. ${rpcError.message}`,
      );
      setBusy(false);
      return;
    }

    if (!sessionId) {
      setError(
        "The database says you are not on a case, though this card says you " +
          "are. That mismatch is what sends you back here — reload, and if it " +
          "persists, run supabase/diagnose-theme.sql.",
      );
      setBusy(false);
      return;
    }

    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- bypassing the router cache is the point; see the note above.
    window.location.assign("/table");
  }

  async function joinCase(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const { error } = await supabase.rpc("join_session", {
      p_code: code.trim().toUpperCase(),
    });

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    await refreshPlayer();
    setJustJoined(true);
    setBusy(false);
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--th-night)] px-4 py-14 sm:px-6">
      {settings.fog ? (
        <FogBackground />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,var(--th-night-soft)_0%,var(--th-night)_55%,var(--th-night)_100%)]"
        />
      )}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 ${
          settings.fog ? "vignette-soft" : "vignette"
        }`}
      />

      <SettingsMenu />

      {/* Already on a case. This waits for a decision — no timer, no redirect,
          because being told where you are shouldn't be something you can miss
          by looking away. */}
      {!sessionLoading && session && (
        <div className="relative z-10 mx-auto max-w-md">
          <div className="paper grain animate-[riseIn_.5s_ease-out] rotate-[-0.5deg] p-7 text-center shadow-[0_22px_54px_rgba(0,0,0,.85)]">
            <div className="relative z-10">
              <span className="stamp inline-block rotate-[-5deg] text-[12px]">
                {justJoined ? "Assigned to you" : "Assigned"}
              </span>
              <h1 className="typewriter mt-4 text-lg leading-tight tracking-[0.1em] text-[var(--th-ink)]">
                {justJoined ? "YOU'RE ON " : "YOU'RE ALREADY ON "}
                {session.name.toUpperCase()}
              </h1>
              <p className="dossier-body mt-3">
                {justJoined
                  ? "Everyone working this case shares one board, so pins and threads show up for the others as you make them.\n\nYou can only work one case at a time. To take a different one, quit this case from the front door first — nothing on the board is lost, and the code below walks you back in."
                  : "You can only work one case at a time. To take a different one, quit this case from the front door first — your board keeps everything on it, and the code below walks you straight back in."}
              </p>
              <p className="typewriter mt-4 text-[13px] tracking-[0.12em] text-[var(--th-label)]">
                CODE {session.join_code}
              </p>
              {justJoined && (
                <p className="typewriter mt-1 text-[12px] leading-relaxed tracking-[0.12em] text-[var(--th-label)]">
                  SEND IT TO ANYONE ELSE WHO SHOULD BE ON THIS BOARD.
                </p>
              )}

              {/* The card sits above the rest of the page, so the error block
                  further down is off screen from here. A button that fails
                  needs to say so where the finger is. */}
              {error && (
                <p className="mt-4 border border-[var(--th-danger)]/50 bg-[var(--th-danger)]/10 p-2 font-mono text-[13px] leading-relaxed text-[var(--th-danger)]">
                  {error}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={goToTable}
                  disabled={busy}
                  className="btn btn-primary"
                >
                  {busy ? "OPENING…" : "OKAY"}
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="btn btn-ghost"
                >
                  TAKE ME BACK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div
        className={`relative z-10 mx-auto max-w-4xl ${
          !sessionLoading && session ? "hidden" : ""
        }`}
      >
        <header className="text-center">
          <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-label)]">
            CASE SELECTION
          </p>
          <h1 className="typewriter mt-2 text-[clamp(1.3rem,5vw,2.2rem)] tracking-[0.1em] text-[var(--th-text-bright)]">
            WHICH ONE ARE YOU TAKING?
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed tracking-[0.12em] text-[var(--th-mute-warm)]">
            {player ? `${player.name.toUpperCase()} — ` : ""}
            PICK A CASE TO OPEN A NEW BOARD, OR JOIN ONE ALREADY IN PROGRESS
            WITH ITS CODE. YOU CAN&apos;T CHANGE IT AFTERWARDS.
          </p>
        </header>

        {error && (
          <p className="mx-auto mt-6 max-w-md border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 text-center font-mono text-[13px] text-[var(--th-err)]">
            {error}
          </p>
        )}

        {/* Join an existing case */}
        <form
          onSubmit={joinCase}
          className="mx-auto mt-8 flex max-w-md flex-wrap items-end justify-center gap-3"
        >
          <div className="min-w-0 flex-1">
            <label
              htmlFor="code"
              className="typewriter block text-[13px] tracking-[0.12em] text-[var(--th-brass-lit)]"
            >
              SOMEONE ALREADY STARTED? ENTER THEIR CASE CODE
            </label>
            <input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="XXXXXX"
              autoComplete="off"
              className="typewriter mt-1 w-full border-0 border-b-2 border-dashed border-[var(--th-label)]/70 bg-transparent pb-1 text-center text-xl tracking-[0.18em] text-[var(--th-text-bright)] placeholder:text-[var(--th-panel)] focus:border-[var(--th-brass-lit)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy || code.trim().length < 4}
            className="btn btn-primary"
          >
            JOIN
          </button>
        </form>

        <div className="mx-auto my-9 flex max-w-md items-center gap-3">
          <span className="h-px flex-1 bg-[var(--th-label)]/30" />
          <span className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
            OR START A NEW ONE
          </span>
          <span className="h-px flex-1 bg-[var(--th-label)]/30" />
        </div>

        {/* Pick a storyline */}
        {loading ? (
          <p className="typewriter text-center text-xs tracking-[0.18em] text-[var(--th-mute)]">
            READING THE CASE LIST…
          </p>
        ) : storylines.length === 0 ? (
          <p className="typewriter text-center text-[13px] leading-relaxed tracking-[0.1em] text-[var(--th-mute)]">
            NO CASES HAVE BEEN PUBLISHED YET.
            <br />
            THE GAME MANAGER WRITES THEM IN THE CONTROL ROOM.
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2">
            {storylines.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setChosen(s)}
                  disabled={busy}
                  style={
                    {
                      "--tilt": `${i % 2 ? 0.7 : -0.8}deg`,
                      "--drift-delay": `${(i % 4) * 0.6}s`,
                    } as React.CSSProperties
                  }
                  className={`paper grain drift group block w-full p-5 text-left shadow-[0_16px_40px_rgba(0,0,0,.8)] transition-shadow hover:[animation-play-state:paused] hover:shadow-[0_24px_54px_rgba(0,0,0,.9)] ${
                    chosen?.id === s.id ? "ring-2 ring-[var(--th-mark)]" : ""
                  }`}
                >
                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-2">
                      <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                        CASE FILE {String(i + 1).padStart(2, "0")}
                      </p>
                      {!s.is_published && (
                        <span className="stamp rotate-[-6deg] text-[10px]">
                          Draft
                        </span>
                      )}
                    </div>
                    <h2 className="typewriter mt-1 text-lg leading-tight tracking-[0.08em] text-[var(--th-ink)]">
                      {s.title}
                    </h2>
                    {s.blurb && (
                      <p className="dossier-body mt-2 line-clamp-4 text-[13px]">
                        {s.blurb}
                      </p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Confirm — the choice is one-way, so make them mean it */}
      {chosen && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="paper grain animate-[riseIn_.3s_ease-out] w-full max-w-sm rotate-[-0.5deg] p-6 shadow-[0_24px_60px_rgba(0,0,0,.9)]">
            <div className="relative z-10">
              <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                CONFIRM ASSIGNMENT
              </p>
              <h2 className="typewriter mt-1 text-lg leading-tight text-[var(--th-ink)]">
                {chosen.title}
              </h2>
              <p className="dossier-body mt-3 text-[13px]">
                {
                  "This opens a fresh board and gives you a code to share with the others. Once you're on a case you can't switch — only the game manager can move you."
                }
              </p>
              <div className="mt-4 border-t border-[var(--th-label)]/40 pt-4">
                <label
                  htmlFor="team"
                  className="typewriter block text-[12px] tracking-[0.12em] text-[var(--th-label)]"
                >
                  WHAT NAME ARE YOU PLAYING UNDER?
                </label>
                <input
                  id="team"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  maxLength={32}
                  autoComplete="off"
                  placeholder={player?.name ? `${player.name}'s room` : "Your team"}
                  className="typewriter mt-1 w-full border-0 border-b-2 border-dashed border-[var(--th-label)]/70 bg-transparent pb-1 text-lg text-[var(--th-ink)] placeholder:text-[var(--th-label)]/50 focus:border-[var(--th-mark)] focus:outline-none"
                />
                <p className="dossier-body mt-2 text-[13px]">
                  This is the name the standings will show, whether you are a
                  team or playing on your own. Leave it as it is if you would
                  rather not choose one.
                </p>
              </div>

              <p className="typewriter mt-4 border-t border-[var(--th-label)]/40 pt-3 text-[12px] leading-relaxed tracking-[0.12em] text-[var(--th-label)]">
                THE CASE DOES ITSELF — THE FILES COME TO YOU AS YOU PROCEED,
                AND NONE OF IT IS SCHEDULED.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => startCase(chosen)}
                  disabled={busy}
                  className="btn btn-primary"
                >
                  {busy ? "OPENING…" : "TAKE THE CASE"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChosen(null);
                    setTeamName("");
                  }}
                  disabled={busy}
                  className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-label)] underline underline-offset-4"
                >
                  NOT YET
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
