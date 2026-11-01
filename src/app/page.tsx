"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SettingsMenu from "@/components/SettingsMenu";
import ClassicNoirLanding from "@/components/ClassicNoirLanding";
import CyberCiaLanding from "@/components/CyberCiaLanding";
import IndianLanding from "@/components/IndianLanding";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import { supabase } from "@/lib/supabase/client";
import { useTheme } from "@/components/ThemeProvider";
import { applyTheme, arrivalOf, isTheme, THEMES, type Theme } from "@/lib/theme";

/** What the manager's preview switch says it is showing. */
const PREVIEW_NAMES: Record<Theme, string> = {
  noir: "1947 NOIR",
  cyber_cia: "CIA TERMINAL",
  pichwai: "OLD INDIA",
  bazaar: "MODERN INDIA",
};

export default function StartScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings } = useSettings();
  const { theme: resolvedTheme, canPreview } = useTheme();
  const { user, player, session, loading, refreshPlayer } = useSession();

  const [quit, setQuit] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * The manager's preview of the other entrance. Ephemeral on purpose: it is
   * React state, it writes nothing, and it is gone on reload.
   *
   * It used to be stored in localStorage, which was a real bug — one click
   * pinned a theme in that browser above everything, so the control room set
   * the front door and the browser quietly ignored it. A preview that
   * outlives the page is not a preview.
   */
  const [preview, setPreview] = useState<Theme | null>(null);

  // ?theme= is the same idea as a shareable link, and equally not persisted.
  const paramTheme = searchParams.get("theme");
  const activeTheme: Theme =
    preview ?? (isTheme(paramTheme) ? paramTheme : resolvedTheme);

  function togglePreview() {
    const next: Theme = THEMES[(THEMES.indexOf(activeTheme) + 1) % THEMES.length];
    setPreview(next);
    // The tokens have to move with it or the other entrance draws in this
    // one's colours — but persist:false, so the cookie is left alone and the
    // house setting still wins on the next load.
    applyTheme(next, { persist: false });
  }

  function enterGame() {
    router.push(user ? "/table" : "/login");
  }

  function quitGame() {
    // On a case, quitting means stepping off it — not just closing the tab.
    if (session) {
      setConfirmLeave(true);
      return;
    }
    blackout();
  }

  function blackout() {
    setQuit(true);
    // A tab the browser didn't open via script usually refuses to close, so the
    // blackout below is the real "quit". This is just best effort.
    window.setTimeout(() => window.close(), 900);
  }

  async function leaveCase() {
    setLeaving(true);
    setError(null);

    const { error } = await supabase.rpc("leave_session");
    if (error) {
      setError(error.message);
      setLeaving(false);
      return;
    }

    await refreshPlayer();
    setLeaving(false);
    setConfirmLeave(false);
    blackout();
  }

  if (quit) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center bg-black px-6 font-mono">
        <p className="animate-pulse text-center text-xs tracking-[0.18em] text-[var(--th-accent-soft)] sm:text-sm">
          {activeTheme === "cyber_cia"
            ? "CARRIER LOST. TERMINAL OFFLINE."
            : "THE LIGHT GOES OUT."}
        </p>
        <button
          type="button"
          onClick={() => setQuit(false)}
          className="mt-8 text-[13px] tracking-[0.12em] text-[var(--th-text-dim)] transition hover:text-[var(--th-accent)]"
        >
          {activeTheme === "cyber_cia" ? "[ RECONNECT TO SECURE NODE ]" : "[ COME BACK ]"}
        </button>
      </main>
    );
  }

  // No overflow-hidden on the <main> below. It made that element the scroll
  // container for everything inside it, which silently kills `position:
  // sticky` — the CIA entrance's camera move pins a stage, and with the clip
  // in place the stage scrolled away with the page instead of staying put.
  // The result was an entrance that moved down the screen rather than
  // travelling into the room. Each entrance clips its own edges.
  return (
    <main className="relative min-h-screen">
      {/* Universal Settings Menu (field kit) */}
      <SettingsMenu />

      {/* A preview switch, for the game manager only. What players get is
          the house setting in the Control Room — this is so you can look at
          the other entrance without changing what the door says. */}
      {canPreview && (
        <div className="fixed top-4 left-4 z-[60] sm:top-5 sm:left-6">
          <button
            type="button"
            onClick={togglePreview}
            title="Preview the other entrance. Players see the Control Room setting; this is forgotten on reload."
            className="flex items-center gap-2 border border-[var(--th-line)] bg-[var(--th-night-soft)]/85 px-3 py-1.5 font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-dim)] shadow-lg backdrop-blur-md transition duration-300 hover:border-[var(--th-accent)] hover:text-[var(--th-accent)]"
          >
            <span className="opacity-60">PREVIEW</span>
            <span className="font-bold text-[var(--th-text)]">
              {PREVIEW_NAMES[activeTheme]}
            </span>
            <span className="text-[12px] opacity-75">⇄</span>
          </button>
        </div>
      )}

      {/* The Landing View */}
      <div className="transition-opacity duration-500">
        {arrivalOf(activeTheme) !== "fog" ? (
          <IndianLanding
            theme={activeTheme}
            onEnter={enterGame}
            onQuit={quitGame}
            user={user}
            player={player}
            session={session}
            loading={loading}
            settings={settings}
          />
        ) : activeTheme === "cyber_cia" ? (
          <CyberCiaLanding
            onEnter={enterGame}
            onQuit={quitGame}
            user={user}
            player={player}
            session={session}
            loading={loading}
          />
        ) : (
          <ClassicNoirLanding
            onEnter={enterGame}
            onQuit={quitGame}
            user={user}
            player={player}
            session={session}
            loading={loading}
            settings={settings}
          />
        )}
      </div>

      {/* Leave Case Confirmation Dialog (Shared logic and RPC with theme-adaptive styling) */}
      {confirmLeave && session && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/85 p-4 backdrop-blur-sm">
          {activeTheme === "cyber_cia" ? (
            <div className="w-full max-w-sm rounded border border-[var(--th-thread)]/40 bg-[#06121f] p-6 font-mono shadow-[0_0_40px_rgba(0,0,0,0.95)] sm:p-7">
              <div className="flex items-center gap-2 text-[12px] tracking-[0.12em] text-[#ff3b30]">
                <span className="rec-pulse h-2 w-2 rounded-full bg-[#ff3b30]" />
                TERMINATING ACTIVE SESSION
              </div>
              <h2 className="mt-2 text-base font-bold tracking-wider text-[#e3f4f2]">
                STEP OFF OPERATION {session.name.toUpperCase()}?
              </h2>
              <p className="mt-3 text-[13px] leading-relaxed text-[#7ea1a6]">
                The pinboard and all decrypted evidence remain intact on the secure server.
                You can re-authenticate with the operation join code at any time.
              </p>
              <p className="mt-3 text-[13px] tracking-widest text-[var(--th-accent)]">
                JOIN CODE: {session.join_code}
              </p>

              {error && (
                <p className="mt-3 text-[13px] text-[#ff3b30]">{error}</p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={leaveCase}
                  disabled={leaving}
                  className="rounded border border-[#ff3b30] bg-[#ff3b30]/20 px-4 py-2 text-xs font-bold tracking-wider text-[#ff3b30] transition hover:bg-[#ff3b30] hover:text-[#04080e]"
                >
                  {leaving ? "SEVERING…" : "SEVER UPLINK"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmLeave(false);
                    setError(null);
                  }}
                  disabled={leaving}
                  className="text-[13px] tracking-wider text-[#6f8f92] hover:text-[#cfe6e2] underline underline-offset-4"
                >
                  MAINTAIN CONNECTION
                </button>
              </div>
            </div>
          ) : (
            <div className="paper grain animate-[riseIn_.3s_ease-out] w-full max-w-sm rotate-[-0.5deg] p-6 shadow-[0_24px_60px_rgba(0,0,0,.9)] sm:p-7">
              <div className="relative z-10">
                <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                  LEAVING THE CASE
                </p>
                <h2 className="typewriter mt-1 text-lg leading-tight text-[var(--th-ink)]">
                  STEP OFF {session.name.toUpperCase()}?
                </h2>
                <p className="dossier-body mt-3">
                  {
                    "The board stays exactly as you left it, and so does\neverything you pinned. You can walk back in with the\ncode whenever you want."
                  }
                </p>
                <p className="typewriter mt-3 text-[13px] tracking-[0.12em] text-[var(--th-mark)]">
                  CODE {session.join_code}
                </p>

                {error && (
                  <p className="mt-3 font-mono text-[13px] text-[var(--th-danger)]">{error}</p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={leaveCase}
                    disabled={leaving}
                    className="btn btn-primary"
                  >
                    {leaving ? "LEAVING…" : "LEAVE THE CASE"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmLeave(false);
                      setError(null);
                    }}
                    disabled={leaving}
                    className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-label)] underline underline-offset-4"
                  >
                    STAY ON IT
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
