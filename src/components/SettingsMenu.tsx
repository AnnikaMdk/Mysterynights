"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSettings } from "@/lib/settings";
import { clearPlayer, getStoredPlayer } from "@/lib/playerSession";
import type { Player } from "@/lib/types";

/**
 * The brass menu stud, fixed top-right on every screen. Opens a dossier-styled
 * panel with the current profile, the display settings, and quick navigation.
 */
export default function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const { settings, update } = useSettings();
  const router = useRouter();

  useEffect(() => {
    const sync = () => setPlayer(getStoredPlayer());
    sync();
    window.addEventListener("mn:player-changed", sync);
    return () => window.removeEventListener("mn:player-changed", sync);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Menu and settings"
        aria-expanded={open}
        className="fixed top-5 right-5 z-50 grid h-11 w-11 place-items-center rounded-full border border-[#8a6a2e] bg-gradient-to-br from-[#4a3a1c] to-[#221909] text-[#d8b268] shadow-[0_2px_10px_rgba(0,0,0,.7)] transition hover:from-[#5d4823] hover:text-[#f0d59a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b268]"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9L5.3 5.3" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default bg-black/55"
          />

          <div className="paper grain fixed top-20 right-5 z-50 w-[19rem] max-w-[calc(100vw-2.5rem)] rotate-[-0.4deg] p-5 shadow-[0_18px_50px_rgba(0,0,0,.8)]">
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
                    <p className="typewriter mt-1 text-lg text-[#2c231a]">{player.name}</p>
                    <p className="font-mono text-[10px] text-[#6b5836]">
                      ID {player.id.slice(0, 8)}…
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearPlayer();
                        setOpen(false);
                        router.push("/");
                      }}
                      className="typewriter mt-2 text-[11px] tracking-widest text-[#7d1f16] underline underline-offset-4 hover:text-[#b4231a]"
                    >
                      SIGN OUT
                    </button>
                  </>
                ) : (
                  <Link
                    href="/profile"
                    onClick={() => setOpen(false)}
                    className="typewriter mt-1 block text-sm text-[#7d1f16] underline underline-offset-4"
                  >
                    NO PROFILE — CREATE ONE
                  </Link>
                )}
              </section>

              {/* Navigation */}
              <section className="mt-5">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                  GO TO
                </p>
                <nav className="mt-2 grid gap-1">
                  {[
                    { href: "/table", label: "THE TABLE" },
                    { href: "/pinboard", label: "THE PINBOARD" },
                    { href: "/manager", label: "MANAGER (ADMIN)" },
                  ].map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="typewriter text-[12px] tracking-[0.16em] text-[#2c231a] transition hover:translate-x-1 hover:text-[#7d1f16]"
                    >
                      › {l.label}
                    </Link>
                  ))}
                </nav>
              </section>

              {/* Settings */}
              <section className="mt-5">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                  SETTINGS
                </p>
                <div className="mt-2 grid gap-2">
                  {(
                    [
                      ["fog", "Fog effect"],
                      ["grain", "Film grain"],
                      ["pageFlip", "Page-turn animation"],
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
                </div>
              </section>

              <p className="typewriter mt-5 border-t border-[#6b5836]/40 pt-2 text-[9px] tracking-[0.18em] text-[#6b5836]">
                MYSTERY NIGHTS · V1 · DUMMY DATA
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}
