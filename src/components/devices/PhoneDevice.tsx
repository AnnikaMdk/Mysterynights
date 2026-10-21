"use client";

import { useEffect, useState } from "react";
import type { DeviceCall, DeviceNote, DeviceThread } from "@/lib/types";

/**
 * A seized handset.
 *
 * It is a phone, not a list of messages with a border round it. That
 * distinction is the whole feature: a player who recognises the object knows
 * how to use it without being told, so the interface can be given over
 * entirely to the evidence. Home screen, two apps, a back gesture, and the
 * chrome a phone has — status bar, signal, battery, home indicator.
 *
 * The screen is the only thing that changes. The body, the notch and the
 * hardware around it never move, because on a real phone they never do.
 *
 * Everything here is presentational. The payload arrives already filtered by
 * open_device(); this component decides nothing about what may be seen.
 */

type Screen = "home" | "chats" | "thread" | "calls" | "notes" | "note";

const CALL_MARK: Record<DeviceCall["direction"], { glyph: string; label: string }> = {
  in: { glyph: "↙", label: "Incoming" },
  out: { glyph: "↗", label: "Outgoing" },
  missed: { glyph: "↙", label: "Missed" },
};

/** Two letters, the way a contacts app does it. */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export default function PhoneDevice({
  ownerName,
  threads,
  calls,
  notes = [],
  onUnlockNote,
  noteError,
  locked = false,
  lockHint,
  lateHint,
  attemptsLeft = 0,
  onUnlock,
}: {
  ownerName: string | null;
  threads: DeviceThread[];
  calls: DeviceCall[];
  /** Absent on a device with none, and on one nobody has opened. */
  notes?: DeviceNote[];
  /** Type a password at one locked note. The page reloads the device after. */
  onUnlockNote?: (noteId: string, guess: string) => Promise<void>;
  /** What the last wrong guess at a note said. */
  noteError?: string | null;
  /**
   * The handset itself.
   *
   * A locked phone arrives with no threads, no calls and no notes —
   * open_device() leaves them out of the payload rather than sending them
   * hidden. So without a passcode screen the component renders a working
   * phone with nothing on it, which reads as a bug rather than a lock. The
   * laptop has had one of these since it was given a password; the phone
   * was handed over open and only needed one when it stopped being.
   */
  locked?: boolean;
  lockHint?: string | null;
  /** Held back by open_device() until they are nearly out of goes. */
  lateHint?: string | null;
  attemptsLeft?: number;
  /** Same contract as the laptop's: the server judges, the page re-reads. */
  onUnlock?: (guess: string) => Promise<{ correct: boolean; message: string }>;
}) {
  const [screen, setScreen] = useState<Screen>("home");
  const [threadId, setThreadId] = useState<string | null>(null);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  // Empty first, then filled: a clock rendered during SSR disagrees with the
  // client and React throws the tree away.
  const [clock, setClock] = useState("");
  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const thread = threads.find((t) => t.id === threadId) ?? null;
  const note = notes.find((n) => n.id === noteId) ?? null;
  const [noteGuess, setNoteGuess] = useState("");
  const unreadish = threads.length;
  const missed = calls.filter((c) => c.direction === "missed").length;

  function back() {
    if (screen === "note") {
      setScreen("notes");
      return;
    }
    if (screen === "thread") {
      setScreen("chats");
      setThreadId(null);
    } else {
      setScreen("home");
    }
  }

  const title =
    screen === "chats"
      ? "Messages"
      : screen === "calls"
        ? "Recents"
        : screen === "notes"
          ? "Notes"
          : screen === "note"
            ? note?.title ?? "Note"
            : thread?.contact_name ?? "";

  async function submitCode() {
    const guess = code.trim();
    if (!guess || !onUnlock) return;
    setCode("");
    const said = await onUnlock(guess);
    // A right guess re-reads the device and this screen goes away, so only a
    // refusal ever gets shown.
    if (!said.correct) setCodeError(said.message);
  }

  /* A locked handset: the same hardware, a passcode screen instead of a home
     screen. Nothing else is rendered because nothing else was sent. */
  if (locked) {
    return (
      <div className="phone" role="group" aria-label="Seized handset, locked">
        <div className="phone-body">
          <span aria-hidden className="phone-notch" />
          <div className="phone-screen on-home">
            <div className="phone-status" aria-hidden>
              <span className="phone-status-time">{clock || " "}</span>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <span aria-hidden className="text-2xl opacity-70">
                ⬤
              </span>
              <p className="phone-owner mt-3">{ownerName ?? "Handset"}</p>
              <p className="phone-owner-sub">Enter passcode</p>

              {lockHint && (
                <p className="mt-4 text-[13px] text-white/70">{lockHint}</p>
              )}
              {lateHint && (
                <p className="mt-1 text-[13px] text-white/70">{lateHint}</p>
              )}

              <div className="mt-5 flex w-full max-w-[12rem] gap-2">
                <label htmlFor="phone-code" className="sr-only">
                  Passcode
                </label>
                <input
                  id="phone-code"
                  value={code}
                  inputMode="numeric"
                  autoComplete="off"
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void submitCode();
                  }}
                  placeholder="••••"
                  className="phone-note-input flex-1 text-center"
                />
                <button
                  type="button"
                  disabled={!code.trim()}
                  onClick={() => void submitCode()}
                  className="phone-note-open"
                >
                  OK
                </button>
              </div>

              {codeError && (
                <p className="mt-3 text-[13px] text-[#ff9b8a]">{codeError}</p>
              )}
              <p className="mt-3 text-[12px] tracking-[0.08em] text-white/45">
                {attemptsLeft} {attemptsLeft === 1 ? "try" : "tries"} left
              </p>
            </div>
          </div>
          <span aria-hidden className="phone-home-bar" />
        </div>
      </div>
    );
  }

  return (
    <div className="phone" role="group" aria-label="Seized handset">
      <div className="phone-body">
        <span aria-hidden className="phone-notch" />

        {/* The home screen is a wallpaper and the apps are white, exactly as
            on the real thing — so the status bar has to invert with them.
            Carried as a class rather than a token because it is a fact about
            which screen is open, not about the theme. */}
        <div className={`phone-screen ${screen === "home" ? "on-home" : "in-app"}`}>
          {/* ---- Status bar: the same on every screen, as on a real phone -- */}
          <div className="phone-status" aria-hidden>
            <span className="phone-status-time">{clock || " "}</span>
            <span className="phone-status-right">
              <svg viewBox="0 0 18 12" className="phone-ico" aria-hidden>
                <rect x="0" y="8" width="3" height="4" rx="0.6" />
                <rect x="5" y="5.5" width="3" height="6.5" rx="0.6" />
                <rect x="10" y="3" width="3" height="9" rx="0.6" />
                <rect x="15" y="0.5" width="3" height="11.5" rx="0.6" opacity="0.35" />
              </svg>
              <svg viewBox="0 0 26 12" className="phone-ico" aria-hidden>
                <rect x="0.6" y="0.6" width="21" height="10.8" rx="3" fill="none"
                      stroke="currentColor" strokeWidth="1.2" opacity="0.55" />
                <rect x="2.4" y="2.4" width="13" height="7.2" rx="1.6" />
                <path d="M23.4 4.2v3.6a2.4 2.4 0 0 0 0-3.6Z" opacity="0.55" />
              </svg>
            </span>
          </div>

          {/* ---- Home ---------------------------------------------------- */}
          {screen === "home" && (
            <div className="phone-home">
              <div className="phone-home-head">
                <p className="phone-owner">{ownerName ?? "Handset"}</p>
                <p className="phone-owner-sub">Unlocked · evidence copy</p>
              </div>

              <div className="phone-apps">
                <button type="button" className="phone-app" onClick={() => setScreen("chats")}>
                  <span className="phone-app-icon phone-app-chats" aria-hidden>
                    <svg viewBox="0 0 24 24" className="phone-app-glyph">
                      <path d="M4 5.5h16v10H9.5L5.5 19v-3.5H4Z" />
                    </svg>
                    {unreadish > 0 && <span className="phone-badge">{unreadish}</span>}
                  </span>
                  <span className="phone-app-name">Messages</span>
                </button>

                <button type="button" className="phone-app" onClick={() => setScreen("calls")}>
                  <span className="phone-app-icon phone-app-calls" aria-hidden>
                    <svg viewBox="0 0 24 24" className="phone-app-glyph">
                      <path d="M7 4c1 0 1.6 2.2 1.9 3 .3.9-.9 1.5-1.2 2.1-.3.7 2.3 4.6 3.4 5.1.6.3 1.4-1.4 2.3-1.2.8.2 3 .9 3 1.9 0 2.2-1.4 3.1-2.8 3.1C9.1 18 6 13.9 6 8.1 6 6.1 6 4 7 4Z" />
                    </svg>
                    {missed > 0 && <span className="phone-badge phone-badge-alert">{missed}</span>}
                  </span>
                  <span className="phone-app-name">Phone</span>
                </button>

                {notes.length > 0 && (
                  <button type="button" className="phone-app" onClick={() => setScreen("notes")}>
                    <span className="phone-app-icon phone-app-notes" aria-hidden>
                      <svg viewBox="0 0 24 24" className="phone-app-glyph">
                        <path d="M6 3.5h9l4 4V20.5H6Z" />
                        <path d="M8.5 11h7M8.5 14h7M8.5 17h4" />
                      </svg>
                    </span>
                    <span className="phone-app-name">Notes</span>
                  </button>
                )}
              </div>

              <p className="phone-hint">Open an app.</p>
            </div>
          )}

          {/* ---- Anything that is not home gets a nav bar ---------------- */}
          {screen !== "home" && (
            <div className="phone-nav">
              <button type="button" className="phone-back" onClick={back}>
                <svg viewBox="0 0 24 24" className="phone-back-glyph" aria-hidden>
                  <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor"
                        strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {screen === "thread" ? "Messages" : "Home"}
              </button>
              {/* A list screen shows its name big, underneath; a conversation
                  shows it small and centred, over the person's name. That is
                  the split the real app makes. */}
              {(screen === "thread" || screen === "note") && (
                <span className="phone-nav-title">{title}</span>
              )}
            </div>
          )}

          {(screen === "chats" || screen === "calls" || screen === "notes") && (
            <p className="phone-largetitle">{title}</p>
          )}

          {/* ---- Thread list --------------------------------------------- */}
          {screen === "chats" && (
            <ul className="phone-list">
              {threads.length === 0 && <li className="phone-empty">No conversations.</li>}
              {threads.map((t) => {
                const last = t.messages[t.messages.length - 1];
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      className="phone-row"
                      onClick={() => {
                        setThreadId(t.id);
                        setScreen("thread");
                      }}
                    >
                      <span className="phone-avatar" aria-hidden>{initials(t.contact_name)}</span>
                      <span className="phone-row-main">
                        <span className="phone-row-top">
                          <span className="phone-row-name">{t.contact_name}</span>
                          <span className="phone-row-when">{last?.sent_label ?? ""}</span>
                        </span>
                        <span className="phone-row-preview">{last?.body ?? "No messages"}</span>
                      </span>
                      <span aria-hidden className="phone-chevron">›</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* ---- One conversation ---------------------------------------- */}
          {screen === "thread" && thread && (
            <div className="phone-thread">
              {thread.contact_meta && (
                <p className="phone-thread-meta">{thread.contact_meta}</p>
              )}
              <ol className="phone-bubbles">
                {thread.messages.map((m) => (
                  <li key={m.id} className={m.is_them ? "phone-msg them" : "phone-msg me"}>
                    <span className="phone-bubble">{m.body}</span>
                    {m.sent_label && <span className="phone-stamp">{m.sent_label}</span>}
                  </li>
                ))}
              </ol>
              {/* A dead composer. It is there because a messages app has one;
                  it is disabled because this handset is in evidence. */}
              <div className="phone-composer" aria-hidden>
                <span className="phone-composer-field">Evidence copy — read only</span>
              </div>
            </div>
          )}

          {/* ---- Call log ------------------------------------------------- */}
          {screen === "calls" && (
            <ul className="phone-list">
              {calls.length === 0 && <li className="phone-empty">No recent calls.</li>}
              {calls.map((c) => {
                const mark = CALL_MARK[c.direction];
                const alert = c.direction === "missed";
                return (
                  <li key={c.id}>
                    <div className="phone-row phone-row-static">
                      <span className={`phone-avatar${alert ? " alert" : ""}`} aria-hidden>
                        {initials(c.contact_name)}
                      </span>
                      <span className="phone-row-main">
                        <span className="phone-row-top">
                          <span className={`phone-row-name${alert ? " alert" : ""}`}>
                            {c.contact_name}
                          </span>
                          <span className="phone-row-when">{c.called_label ?? ""}</span>
                        </span>
                        <span className="phone-row-preview">
                          <span aria-hidden className="phone-dir">{mark.glyph}</span>
                          {/* The direction is written out, not left to the
                              arrow: state must not be colour or glyph alone. */}
                          {mark.label}
                          {c.contact_meta ? ` · ${c.contact_meta}` : ""}
                          {c.duration_label ? ` · ${c.duration_label}` : ""}
                        </span>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* ---- Notes ---------------------------------------------------- */}
          {screen === "notes" && (
            <ul className="phone-list">
              {notes.length === 0 && <li className="phone-empty">No notes.</li>}
              {notes.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className="phone-row"
                    onClick={() => {
                      setNoteId(n.id);
                      setScreen("note");
                    }}
                  >
                    <span className="phone-row-main">
                      <span className="phone-row-top">
                        <span className="phone-row-name">{n.title}</span>
                        <span className="phone-row-when">{n.edited_label ?? ""}</span>
                      </span>
                      {/* One line of the note, the way a notes list does
                          it. A locked one has no body to show — the words
                          have not been sent. */}
                      <span className="phone-row-preview">
                        {n.locked
                          ? "— locked —"
                          : (n.body?.split("\n").find((l) => l.trim()) ??
                            "Empty note")}
                      </span>
                    </span>
                    <span aria-hidden className="phone-chevron">›</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* ---- One note --------------------------------------------------- */}
          {screen === "note" && note && !note.locked && (
            <div className="phone-note">
              {note.edited_label && (
                <p className="phone-note-when">Edited {note.edited_label}</p>
              )}
              <p className="phone-note-body">{note.body}</p>
            </div>
          )}

          {/* A note with a password of its own. Opening the phone does not
              open this; the body is not in the payload until it is typed. */}
          {screen === "note" && note && note.locked && (
            <div className="phone-note">
              <p className="phone-note-when">Locked</p>
              {note.lock_hint && (
                <p className="phone-note-body">{note.lock_hint}</p>
              )}
              <div className="mt-4 flex gap-2">
                <input
                  value={noteGuess}
                  onChange={(e) => setNoteGuess(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && noteGuess.trim()) {
                      void onUnlockNote?.(note.id, noteGuess.trim());
                      setNoteGuess("");
                    }
                  }}
                  placeholder="…"
                  className="phone-note-input"
                />
                <button
                  type="button"
                  disabled={!noteGuess.trim()}
                  onClick={() => {
                    void onUnlockNote?.(note.id, noteGuess.trim());
                    setNoteGuess("");
                  }}
                  className="phone-note-open"
                >
                  OPEN
                </button>
              </div>
              {noteError && <p className="phone-note-when">{noteError}</p>}
            </div>
          )}

          <span aria-hidden className="phone-home-bar" />
        </div>
      </div>
    </div>
  );
}
