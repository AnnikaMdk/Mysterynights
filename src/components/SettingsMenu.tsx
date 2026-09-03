"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { THEMES, THEME_LABELS, type Theme } from "@/lib/theme";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";

/**
 * The brass menu stud, fixed top-right on every screen. Opens a dossier-styled
 * panel with the current profile, display settings, and quick navigation.
 */
export default function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { settings, update } = useSettings();
  const { user, player, session, isAdmin, signOut } = useSession();
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const links = [
    // Someone with no case yet needs the picker, not the table.
    ...(session
      ? [
          { href: "/table", label: "THE TABLE" },
          { href: "/pinboard", label: "THE PINBOARD" },
        ]
      : [{ href: "/storylines", label: "PICK OR JOIN A CASE" }]),
    { href: "/profile", label: "YOUR PROFILE" },
    ...(isAdmin ? [{ href: "/manager", label: "CONTROL ROOM" }] : []),
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Menu and settings"
        aria-expanded={open}
        className="fixed top-4 right-4 z-[60] grid h-11 w-11 place-items-center rounded-full border border-[#8a6a2e] bg-gradient-to-br from-[#4a3a1c] to-[#221909] text-[#d8b268] shadow-[0_2px_10px_rgba(0,0,0,.7)] transition hover:from-[#5d4823] hover:text-[#f0d59a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b268] sm:top-5 sm:right-5"
      >
        <svg
          viewBox="0 0 24 24"
          className={`h-5 w-5 transition-transform duration-500 ${open ? "rotate-90" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="12" cy="12" r="3.2" />
          <path
            d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9L5.3 5.3"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[55] cursor-default bg-black/60 backdrop-blur-[2px]"
          />

          <div className="paper grain animate-[riseIn_.35s_ease-out] fixed top-[4.5rem] right-4 z-[60] max-h-[calc(100vh-6rem)] w-[19rem] max-w-[calc(100vw-2rem)] rotate-[-0.4deg] overflow-y-auto p-5 shadow-[0_18px_50px_rgba(0,0,0,.8)] sm:right-5">
            <div className="relative z-10">
              <h2 className="typewriter border-b border-[#6b5836]/50 pb-2 text-sm tracking-[0.28em] text-[#2c231a]">
                FIELD KIT
              </h2>

              {/* Profile */}
              <section className="mt-4">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                  OPERATIVE
                </p>
                {player ? (
                  <>
                    <p className="typewriter mt-1 text-lg leading-tight text-[#2c231a]">
                      {player.name}
                    </p>
                    <p className="font-mono text-[10px] break-all text-[#6b5836]">
                      {user?.email}
                    </p>
                    {isAdmin && (
                      <span className="stamp mt-2 inline-block rotate-[-3deg] text-[8px]">
                        Game manager
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await signOut();
                        setOpen(false);
                        router.push("/");
                        router.refresh();
                      }}
                      className="typewriter mt-3 block text-[11px] tracking-widest text-[#7d1f16] underline underline-offset-4 hover:text-[#b4231a]"
                    >
                      SIGN OUT
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="typewriter mt-1 block text-sm text-[#7d1f16] underline underline-offset-4"
                  >
                    NOT SIGNED IN — SIGN IN
                  </Link>
                )}
              </section>

              {/* The case, and the code that gets other people onto it */}
              {session && (
                <section className="mt-5">
                  <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                    YOUR CASE
                  </p>
                  <p className="typewriter mt-1 text-[13px] leading-tight text-[#2c231a]">
                    {session.name}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(session.join_code);
                        setCopied(true);
                        window.setTimeout(() => setCopied(false), 1800);
                      } catch {
                        // clipboard blocked — the code is written out below anyway
                      }
                    }}
                    className="typewriter mt-2 flex w-full items-center justify-between border border-dashed border-[#6b5836]/70 px-3 py-2 text-left transition hover:border-[#7d1f16]"
                  >
                    <span className="text-lg tracking-[0.3em] text-[#2c231a]">
                      {session.join_code}
                    </span>
                    <span className="text-[9px] tracking-[0.14em] text-[#7d1f16]">
                      {copied ? "COPIED" : "COPY"}
                    </span>
                  </button>
                  <p className="typewriter mt-1 text-[9px] leading-relaxed tracking-[0.1em] text-[#6b5836]">
                    SEND THIS TO THE OTHERS. THEY SIGN UP, THEN ENTER IT TO JOIN
                    YOUR BOARD.
                  </p>
                </section>
              )}

              {/* Navigation */}
              {player && (
                <section className="mt-5">
                  <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                    GO TO
                  </p>
                  <nav className="mt-2 grid gap-1.5">
                    {links.map((l) => (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className="typewriter py-0.5 text-[12px] tracking-[0.16em] text-[#2c231a] transition hover:translate-x-1 hover:text-[#7d1f16]"
                      >
                        › {l.label}
                      </Link>
                    ))}
                  </nav>
                </section>
              )}

              {/* Settings */}
              <section className="mt-5">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                  SETTINGS
                </p>
                <div className="mt-2 grid gap-2.5">
                  {(
                    [
                      ["music", "Music"],
                      ["sfx", "Page & pin sounds"],
                      ["fog", "Fog effect"],
                      ["grain", "Film grain"],
                      ["pageFlip", "Page-turn animation"],
                      ["transitions", "Screen transitions"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between gap-3 text-[12px] text-[#2c231a]"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={settings[key]}
                        onChange={(e) => update({ [key]: e.target.checked })}
                        className="h-4 w-4 accent-[#7d1f16]"
                      />
                    </label>
                  ))}

                  {(settings.music || settings.sfx) && (
                    <label className="mt-1 block cursor-pointer text-[12px] text-[#2c231a]">
                      <span className="typewriter flex items-center justify-between text-[10px] tracking-[0.14em] text-[#6b5836]">
                        VOLUME
                        <span>{Math.round(settings.volume * 100)}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={settings.volume}
                        onChange={(e) =>
                          update({ volume: Number(e.target.value) })
                        }
                        className="mt-1 w-full accent-[#7d1f16]"
                      />
                    </label>
                  )}
                </div>
              </section>

              {/* Admins only. The entrance is the game manager's to set —
                  a player who could flip it here would be overriding the
                  house setting for themselves. See supabase/schema-v14.sql. */}
              {isAdmin && (
              <section className="mt-5">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                  STATION THEME
                </p>
                <select
                  value={settings.theme ?? ""}
                  onChange={(e) =>
                    update({
                      theme: e.target.value === "" ? null : (e.target.value as Theme),
                    })
                  }
                  className="dossier-body mt-2 w-full border border-[#6b5836]/50 bg-[#e8dcc4]/40 p-1.5 text-[12px] focus:border-[#7d1f16] focus:outline-none"
                >
                  <option value="">Follow the case</option>
                  {THEMES.map((t) => (
                    <option key={t} value={t}>
                      {THEME_LABELS[t]}
                    </option>
                  ))}
                </select>
              </section>
              )}

              <p className="typewriter mt-5 border-t border-[#6b5836]/40 pt-2 text-[9px] tracking-[0.18em] text-[#6b5836]">
                MYSTERY NIGHTS · CASE FILE OPEN
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
