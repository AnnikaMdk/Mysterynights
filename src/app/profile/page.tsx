"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import SettingsMenu from "@/components/SettingsMenu";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";

type Stats = { folders: number; pins: number; threads: number };

export default function ProfilePage() {
  const { settings } = useSettings();
  const { user, player, isAdmin, loading, refreshPlayer } = useSession();

  // null means "untouched", so the field follows the stored name until the
  // moment it's edited — no effect needed to keep the two in sync.
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const name = draft ?? player?.name ?? "";

  useEffect(() => {
    if (!player) return;

    (async () => {
      const [folders, pins, threads] = await Promise.all([
        supabase
          .from("player_access")
          .select("*", { count: "exact", head: true })
          .eq("player_id", player.id),
        supabase
          .from("pins")
          .select("*", { count: "exact", head: true })
          .eq("player_id", player.id),
        supabase
          .from("pin_connections")
          .select("*", { count: "exact", head: true })
          .eq("player_id", player.id),
      ]);

      setStats({
        folders: folders.count ?? 0,
        pins: pins.count ?? 0,
        threads: threads.count ?? 0,
      });
    })();
  }, [player]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!player) return;

    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    setError(null);
    setSaved(false);

    const { error } = await supabase
      .from("players")
      .update({ name: trimmed })
      .eq("id", player.id);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    await refreshPlayer();
    setDraft(null); // fall back to following the stored name again
    setSaving(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  }

  const joined = player
    ? new Date(player.created_at).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
      })
    : "—";

  return (
    <main className="desk relative min-h-screen overflow-hidden px-4 py-12 sm:px-6 sm:py-16">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <div className="relative z-10 mx-auto w-full max-w-2xl">
        <Link
          href="/table"
          className="typewriter text-[11px] tracking-[0.22em] text-[#8a7b60] transition hover:text-[#d8b268]"
        >
          ‹ BACK TO THE TABLE
        </Link>

        {loading ? (
          <p className="typewriter mt-24 text-center text-xs tracking-[0.3em] text-[#6b5f4a]">
            PULLING YOUR RECORD…
          </p>
        ) : (
          <div className="relative mt-6">
            {/* Paperclip */}
            <div
              aria-hidden
              className="absolute -top-3 left-8 z-20 h-10 w-5 rounded-full border-[3px] border-[#9a9083] border-b-transparent shadow-[0_2px_4px_rgba(0,0,0,.6)]"
            />
            <div
              aria-hidden
              className="tape absolute -top-3 right-10 z-20 h-6 w-20 rotate-[3deg]"
            />

            <div className="paper grain animate-[riseIn_.6s_ease-out] rotate-[-0.4deg] p-6 shadow-[0_24px_60px_rgba(0,0,0,.85)] sm:p-9">
              <div className="relative z-10">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#2c231a]/60 pb-3">
                  <div>
                    <p className="typewriter text-[9px] tracking-[0.3em] text-[#6b5836]">
                      PERSONNEL RECORD · FORM 12-B
                    </p>
                    <h1 className="typewriter mt-1 text-xl tracking-[0.14em] text-[#2c231a] sm:text-2xl">
                      OPERATIVE FILE
                    </h1>
                  </div>
                  <span className="stamp rotate-[-7deg] text-[8px] sm:text-[10px]">
                    {isAdmin ? "Game manager" : "Cleared"}
                  </span>
                </header>

                <div className="mt-6 flex flex-col gap-6 sm:flex-row">
                  {/* Photo */}
                  <figure className="mx-auto w-32 shrink-0 sm:mx-0">
                    <div className="border-[6px] border-[#efe6cf] shadow-[0_5px_14px_rgba(0,0,0,.5)]">
                      {player?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={player.avatar_url}
                          alt=""
                          className="h-36 w-full object-cover grayscale"
                        />
                      ) : (
                        <div className="grid h-36 w-full place-items-center bg-[#2f2a22]">
                          <span className="typewriter text-6xl text-[#6b5836]">
                            {(player?.name ?? "?").charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                    </div>
                    <figcaption className="typewriter mt-1 text-center text-[8px] tracking-[0.16em] text-[#6b5836]">
                      ID PHOTOGRAPH
                    </figcaption>
                  </figure>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <form onSubmit={save}>
                      <label
                        htmlFor="name"
                        className="typewriter block text-[10px] tracking-[0.2em] text-[#6b5836]"
                      >
                        NAME OF OPERATIVE
                      </label>
                      <div className="flex flex-wrap items-end gap-3">
                        <input
                          id="name"
                          value={name}
                          onChange={(e) => setDraft(e.target.value)}
                          maxLength={40}
                          autoComplete="off"
                          className="typewriter min-w-0 flex-1 border-0 border-b-2 border-dashed border-[#6b5836]/70 bg-transparent pb-1 text-lg text-[#2c231a] focus:border-[#7d1f16] focus:outline-none sm:text-xl"
                        />
                        <button
                          type="submit"
                          disabled={saving || !name.trim() || name === player?.name}
                          className="typewriter border border-[#7d1f16] px-3 py-1.5 text-[10px] tracking-[0.18em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#7d1f16]"
                        >
                          {saving ? "…" : saved ? "SAVED" : "AMEND"}
                        </button>
                      </div>
                    </form>

                    <dl className="mt-6 grid gap-x-6 gap-y-3 text-[11px] sm:grid-cols-2">
                      <div>
                        <dt className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                          CONTACT
                        </dt>
                        <dd className="font-mono break-all text-[#2c231a]">
                          {user?.email ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                          ON FILE SINCE
                        </dt>
                        <dd className="font-mono text-[#2c231a]">{joined}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="typewriter text-[9px] tracking-[0.2em] text-[#6b5836]">
                          REFERENCE
                        </dt>
                        <dd className="font-mono text-[10px] break-all text-[#2c231a]">
                          {player?.id ?? "—"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Case activity */}
                <section className="mt-7 border-t border-[#6b5836]/40 pt-4">
                  <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                    CASE ACTIVITY
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    {(
                      [
                        ["FILES RELEASED", stats?.folders],
                        ["PINS PLACED", stats?.pins],
                        ["THREADS TIED", stats?.threads],
                      ] as const
                    ).map(([label, value]) => (
                      <div
                        key={label}
                        className="border border-[#6b5836]/40 bg-[#e8dcc4]/30 p-3 text-center"
                      >
                        <p className="typewriter text-2xl leading-none text-[#2c231a]">
                          {value ?? "—"}
                        </p>
                        <p className="typewriter mt-1 text-[8px] leading-tight tracking-[0.12em] text-[#6b5836]">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {error && (
                  <p className="mt-4 font-mono text-[11px] text-[#7d1f16]">{error}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
