"use client";

/* eslint-disable @next/next/no-img-element -- plain public paths; the project
   configures no remotePatterns, so next/image would refuse them. */

import { useEffect, useRef, useState } from "react";
import type { DeviceEmail, DeviceFile } from "@/lib/types";

/**
 * A seized laptop.
 *
 * Two states, and the gap between them is the puzzle: a sign-in screen, and
 * a desktop with a mail client and a folder on it.
 *
 * The sign-in is not checked here, and it could not be. The emails and files
 * are not in this component until the server has accepted the password —
 * they are not in the page at all. `onUnlock` hands the guess to
 * unlock_device(), the caller re-reads the device, and only then does
 * anything below `locked` have content to render. A player with devtools
 * open sees the same empty payload as a player without.
 */

type App = "desktop" | "mail" | "files";

const FILE_GLYPH: Record<DeviceFile["kind"], string> = {
  doc: "M6 3h7l5 5v13H6Z",
  sheet: "M4 4h16v16H4Zm0 5h16M9 9v11",
  image: "M4 5h16v14H4Zm3 9 3-3 3 3 2-2 3 3",
};

export default function LaptopDevice({
  ownerName,
  label,
  lockHint,
  lateHint,
  locked,
  attemptsLeft,
  emails,
  files,
  onUnlock,
}: {
  ownerName: string | null;
  label: string;
  lockHint: string | null;
  /** Held back by open_device() until the goes are nearly spent. */
  lateHint?: string | null;
  locked: boolean;
  attemptsLeft: number;
  emails: DeviceEmail[];
  files: DeviceFile[];
  /** Resolves with what the server said. Never checks anything locally. */
  onUnlock: (guess: string) => Promise<{ correct: boolean; message: string }>;
}) {
  const [app, setApp] = useState<App>("desktop");
  const [guess, setGuess] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [openEmail, setOpenEmail] = useState<string | null>(null);
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [folder, setFolder] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!guess.trim() || busy) return;
    setBusy(true);
    setMessage(null);
    const res = await onUnlock(guess);
    setBusy(false);
    setMessage(res.message);
    if (res.correct) {
      setGuess("");
    } else {
      setGuess("");
      passwordRef.current?.focus();
    }
  }

  function closeApp() {
    setApp("desktop");
    setOpenEmail(null);
    setOpenFile(null);
    setFolder(null);
  }

  const email = emails.find((m) => m.id === openEmail) ?? null;
  const file = files.find((f) => f.id === openFile) ?? null;
  const folders = Array.from(new Set(files.map((f) => f.folder)));
  const shown = folder ? files.filter((f) => f.folder === folder) : [];

  return (
    <div className="laptop" role="group" aria-label={label}>
      <div className="laptop-lid">
        <span aria-hidden className="laptop-camera" />

        <div className="laptop-screen">
          {locked ? (
            /* ---- Sign in ------------------------------------------------ */
            <div className="laptop-lock">
              <div className="laptop-lock-inner">
                <span className="laptop-user-face" aria-hidden>
                  <svg viewBox="0 0 24 24" className="laptop-user-glyph">
                    <circle cx="12" cy="8.6" r="4" />
                    <path d="M3.5 21c.6-4.6 4.3-7 8.5-7s7.9 2.4 8.5 7Z" />
                  </svg>
                </span>
                <p className="laptop-user-name">{ownerName ?? label}</p>
                {lockHint && <p className="laptop-hint">{lockHint}</p>}
                {lateHint && <p className="laptop-hint">{lateHint}</p>}

                <form onSubmit={submit} className="laptop-form">
                  <label className="laptop-sr" htmlFor="laptop-password">
                    Password
                  </label>
                  <input
                    id="laptop-password"
                    ref={passwordRef}
                    type="password"
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    disabled={busy || attemptsLeft <= 0}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Enter password"
                    className="laptop-password"
                  />
                  <button
                    type="submit"
                    disabled={busy || !guess.trim() || attemptsLeft <= 0}
                    className="laptop-go"
                  >
                    {busy ? "…" : "→"}
                  </button>
                </form>

                {message && (
                  <p className="laptop-msg" role="status">
                    {message}
                  </p>
                )}
                <p className="laptop-attempts">
                  {attemptsLeft > 0
                    ? `${attemptsLeft} attempt${attemptsLeft === 1 ? "" : "s"} remaining`
                    : "No attempts left — ask the game manager."}
                </p>
              </div>
            </div>
          ) : (
            /* ---- Desktop ------------------------------------------------ */
            <div className="laptop-desktop">
              <div className="laptop-menubar">
                <span className="laptop-menu-left">
                  <span aria-hidden className="laptop-apple" />
                  <strong>
                    {app === "mail" ? "Mail" : app === "files" ? "Files" : "Finder"}
                  </strong>
                  <span className="laptop-menu-item">File</span>
                  <span className="laptop-menu-item">Edit</span>
                  <span className="laptop-menu-item">View</span>
                </span>
                <span className="laptop-menu-right">
                  {ownerName ?? label} · {clock || " "}
                </span>
              </div>

              {app === "desktop" && (
                <div className="laptop-icons">
                  <button type="button" className="laptop-icon" onClick={() => setApp("mail")}>
                    <span className="laptop-icon-art laptop-icon-mail" aria-hidden>
                      <svg viewBox="0 0 24 24" className="laptop-icon-glyph">
                        <rect x="2.5" y="5" width="19" height="14" rx="1.6" fill="none"
                              stroke="currentColor" strokeWidth="1.6" />
                        <path d="M3 6l9 6.5L21 6" fill="none" stroke="currentColor"
                              strokeWidth="1.6" />
                      </svg>
                    </span>
                    <span className="laptop-icon-name">
                      Mail
                      {emails.some((m) => m.unread) && (
                        <span className="laptop-dot" aria-label="unread mail" />
                      )}
                    </span>
                  </button>

                  <button type="button" className="laptop-icon" onClick={() => setApp("files")}>
                    <span className="laptop-icon-art laptop-icon-folder" aria-hidden>
                      <svg viewBox="0 0 24 24" className="laptop-icon-glyph">
                        <path d="M3 6.5h6l2 2.2h10V19H3Z" fill="none" stroke="currentColor"
                              strokeWidth="1.6" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span className="laptop-icon-name">Files</span>
                  </button>
                </div>
              )}

              {/* An app is a window on a desktop, not a full screen. The
                  title bar and its three lights are most of what makes this
                  read as a laptop rather than a page with a menu strip. */}
              {app !== "desktop" && (
                <div className="laptop-window">
                  <div className="laptop-titlebar">
                    <span className="laptop-lights">
                      <button
                        type="button"
                        className="laptop-light laptop-light-close"
                        aria-label="Close window"
                        title="Close"
                        onClick={closeApp}
                      >
                        <span aria-hidden>&times;</span>
                      </button>
                      <span aria-hidden className="laptop-light laptop-light-min" />
                      <span aria-hidden className="laptop-light laptop-light-max" />
                    </span>

                    <span className="laptop-wintitle">
                      {app === "mail" ? "Inbox — Mail" : "Files"}
                    </span>

                    {/* The red light is the authentic way out and it is right
                        there, but nobody in a game is looking for a 12px dot.
                        This says the same thing in words. */}
                    <button type="button" className="laptop-backdesk" onClick={closeApp}>
                      <span aria-hidden>‹</span> Desktop
                    </button>
                  </div>

                  {app === "mail" && (
                <div className="laptop-mail">
                  <ul className="laptop-maillist">
                    {emails.length === 0 && <li className="laptop-empty">Inbox is empty.</li>}
                    {emails.map((m) => (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => setOpenEmail(m.id)}
                          aria-current={openEmail === m.id}
                          className={`laptop-mailrow${openEmail === m.id ? " on" : ""}`}
                        >
                          <span className="laptop-mailtop">
                            <span className="laptop-from">
                              {m.unread && <span aria-hidden className="laptop-unread" />}
                              {m.from_name}
                              {m.unread && <span className="laptop-sr"> (unread)</span>}
                            </span>
                            <span className="laptop-when">{m.sent_label ?? ""}</span>
                          </span>
                          <span className="laptop-subject">{m.subject}</span>
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="laptop-reading">
                    {email ? (
                      <article>
                        <h3 className="laptop-read-subject">{email.subject}</h3>
                        <p className="laptop-read-meta">
                          <span>{email.from_name}</span>
                          {email.from_addr && <span>&lt;{email.from_addr}&gt;</span>}
                        </p>
                        {email.to_addr && (
                          <p className="laptop-read-meta">To: {email.to_addr}</p>
                        )}
                        <div className="laptop-read-body">{email.body}</div>
                      </article>
                    ) : (
                      <p className="laptop-empty">Select a message.</p>
                    )}
                  </div>
                </div>
              )}

                  {app === "files" && (
                <div className="laptop-files">
                  <div className="laptop-path">
                    <button
                      type="button"
                      className="laptop-crumb"
                      onClick={() => {
                        setFolder(null);
                        setOpenFile(null);
                      }}
                    >
                      Files
                    </button>
                    {folder && <span aria-hidden>/</span>}
                    {folder && <span className="laptop-crumb-here">{folder}</span>}
                  </div>

                  {!folder && (
                    <div className="laptop-grid">
                      {folders.length === 0 && <p className="laptop-empty">No files.</p>}
                      {folders.map((f) => (
                        <button key={f} type="button" className="laptop-tile"
                                onClick={() => setFolder(f)}>
                          <svg viewBox="0 0 24 24" className="laptop-tile-glyph" aria-hidden>
                            <path d="M3 6.5h6l2 2.2h10V19H3Z" fill="none" stroke="currentColor"
                                  strokeWidth="1.5" strokeLinejoin="round" />
                          </svg>
                          <span className="laptop-tile-name">{f}</span>
                          <span className="laptop-tile-sub">
                            {files.filter((x) => x.folder === f).length} items
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {folder && !file && (
                    <div className="laptop-grid">
                      {shown.map((f) => (
                        <button key={f.id} type="button" className="laptop-tile"
                                onClick={() => setOpenFile(f.id)}>
                          <svg viewBox="0 0 24 24" className="laptop-tile-glyph" aria-hidden>
                            <path d={FILE_GLYPH[f.kind]} fill="none" stroke="currentColor"
                                  strokeWidth="1.5" strokeLinejoin="round" />
                          </svg>
                          <span className="laptop-tile-name">{f.name}</span>
                          <span className="laptop-tile-sub">
                            {f.kind.toUpperCase()}
                            {f.size_label ? ` · ${f.size_label}` : ""}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {file && (
                    <div className="laptop-fileview">
                      <div className="laptop-filehead">
                        <span className="laptop-filename">{file.name}</span>
                        <button type="button" className="laptop-menu-close"
                                onClick={() => setOpenFile(null)}>
                          Back
                        </button>
                      </div>
                      {file.image_url ? (
                        <img src={file.image_url} alt={file.name} className="laptop-fileimg" />
                      ) : (
                        <pre className="laptop-filebody">{file.body}</pre>
                      )}
                    </div>
                  )}
                </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* The base. Purely hardware — it is what makes the lid read as a lid. */}
      <div aria-hidden className="laptop-base">
        <span className="laptop-notch" />
      </div>
    </div>
  );
}
