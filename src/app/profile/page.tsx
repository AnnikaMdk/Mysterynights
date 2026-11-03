"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import SettingsMenu from "@/components/SettingsMenu";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import { playerPrefix, uploadImage } from "@/lib/storage";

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

  const photoInput = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const name = draft ?? player?.name ?? "";

  /**
   * ID photograph. Uploads land under players/<uid>/, which is the only place
   * Storage lets a player write, then the URL goes on their own players row.
   */
  async function setPhoto(file: File | undefined) {
    if (!file || !player || !user) return;

    setPhotoBusy(true);
    setError(null);

    const result = await uploadImage(file, playerPrefix(user.id));
    if ("error" in result) {
      setError(result.error);
      setPhotoBusy(false);
      return;
    }

    const { error } = await supabase
      .from("players")
      .update({ avatar_url: result.url })
      .eq("id", player.id);

    if (error) setError(error.message);
    else await refreshPlayer();
    setPhotoBusy(false);
  }

  async function clearPhoto() {
    if (!player) return;
    setPhotoBusy(true);
    const { error } = await supabase
      .from("players")
      .update({ avatar_url: null })
      .eq("id", player.id);
    if (error) setError(error.message);
    else await refreshPlayer();
    setPhotoBusy(false);
  }

  useEffect(() => {
    if (!player) return;

    (async () => {
      const [folders, pins, threads] = await Promise.all([
        supabase
          .from("player_item_access")
          .select("item_id, story_items!inner(module_id)", { count: "exact", head: true })
          .eq("player_id", player.id)
          .eq("story_items.module_id", "files"),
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
          className="typewriter text-[13px] tracking-[0.12em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
        >
          ‹ BACK TO THE TABLE
        </Link>

        {loading ? (
          <p className="typewriter mt-24 text-center text-xs tracking-[0.18em] text-[var(--th-mute)]">
            PULLING YOUR RECORD…
          </p>
        ) : (
          <div className="relative mt-6">
            {/* Paperclip */}
            <div
              aria-hidden
              className="absolute -top-3 left-8 z-20 h-10 w-5 rounded-full border-[3px] border-[var(--th-rim)] border-b-transparent shadow-[0_2px_4px_rgba(0,0,0,.6)]"
            />
            <div
              aria-hidden
              className="tape absolute -top-3 right-10 z-20 h-6 w-20 rotate-[3deg]"
            />

            <div className="paper grain animate-[riseIn_.6s_ease-out] rotate-[-0.4deg] p-6 shadow-[0_24px_60px_rgba(0,0,0,.85)] sm:p-9">
              <div className="relative z-10">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[var(--th-ink)]/60 pb-3">
                  <div>
                    <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-label)]">
                      PERSONNEL RECORD · FORM 12-B
                    </p>
                    <h1 className="typewriter mt-1 text-xl tracking-[0.1em] text-[var(--th-ink)] sm:text-2xl">
                      OPERATIVE FILE
                    </h1>
                  </div>
                  <span className="stamp rotate-[-7deg] text-[11px] sm:text-[12px]">
                    {isAdmin ? "Game manager" : "Cleared"}
                  </span>
                </header>

                <div className="mt-6 flex flex-col gap-6 sm:flex-row">
                  {/* Photo */}
                  <figure className="mx-auto w-32 shrink-0 sm:mx-0">
                    <button
                      type="button"
                      onClick={() => photoInput.current?.click()}
                      disabled={photoBusy}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        setPhoto(e.dataTransfer.files?.[0]);
                      }}
                      aria-label={
                        player?.avatar_url
                          ? "Replace your ID photograph"
                          : "Add an ID photograph"
                      }
                      className={`group relative block w-full cursor-pointer border-[6px] shadow-[0_5px_14px_rgba(0,0,0,.5)] transition ${
                        dragging ? "border-[var(--th-mark)]" : "border-[var(--th-page-light)]"
                      }`}
                    >
                      {player?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={player.avatar_url}
                          alt=""
                          className="h-36 w-full object-cover grayscale"
                        />
                      ) : (
                        <div className="grid h-36 w-full place-items-center bg-[var(--th-ink-soft)]">
                          <span className="typewriter text-6xl text-[var(--th-label)]">
                            {(player?.name ?? "?").charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}

                      {/* The instruction only shows up when you go looking. */}
                      <span
                        className={`absolute inset-0 grid place-items-center bg-black/70 transition-opacity ${
                          photoBusy
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                        }`}
                      >
                        <span className="typewriter px-2 text-center text-[12px] leading-tight tracking-[0.1em] text-[var(--th-text-bright)]">
                          {photoBusy
                            ? "DEVELOPING…"
                            : player?.avatar_url
                              ? "REPLACE"
                              : "ADD A PHOTO"}
                        </span>
                      </span>
                    </button>

                    <input
                      ref={photoInput}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        setPhoto(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />

                    <figcaption className="typewriter mt-1 text-center text-[11px] leading-tight tracking-[0.1em] text-[var(--th-label)]">
                      ID PHOTOGRAPH
                      {player?.avatar_url && (
                        <>
                          {" · "}
                          <button
                            type="button"
                            onClick={clearPhoto}
                            disabled={photoBusy}
                            className="underline underline-offset-2 hover:text-[var(--th-mark)]"
                          >
                            REMOVE
                          </button>
                        </>
                      )}
                    </figcaption>
                  </figure>

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <form onSubmit={save}>
                      <label
                        htmlFor="name"
                        className="typewriter block text-[12px] tracking-[0.12em] text-[var(--th-label)]"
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
                          className="typewriter min-w-0 flex-1 border-0 border-b-2 border-dashed border-[var(--th-label)]/70 bg-transparent pb-1 text-lg text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none sm:text-xl"
                        />
                        <button
                          type="submit"
                          disabled={saving || !name.trim() || name === player?.name}
                          className="btn btn-primary btn-sm"
                        >
                          {saving ? "…" : saved ? "SAVED" : "AMEND"}
                        </button>
                      </div>
                    </form>

                    <dl className="mt-6 grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-2">
                      <div>
                        <dt className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                          CONTACT
                        </dt>
                        <dd className="font-mono break-all text-[var(--th-ink)]">
                          {user?.email ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                          ON FILE SINCE
                        </dt>
                        <dd className="font-mono text-[var(--th-ink)]">{joined}</dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
                          REFERENCE
                        </dt>
                        <dd className="font-mono text-[12px] break-all text-[var(--th-ink)]">
                          {player?.id ?? "—"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                {/* Case activity */}
                <section className="mt-7 border-t border-[var(--th-label)]/40 pt-4">
                  <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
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
                        className="border border-[var(--th-label)]/40 bg-[var(--th-field)]/30 p-3 text-center"
                      >
                        <p className="typewriter text-2xl leading-none text-[var(--th-ink)]">
                          {value ?? "—"}
                        </p>
                        <p className="typewriter mt-1 text-[11px] leading-tight tracking-[0.12em] text-[var(--th-label)]">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {error && (
                  <p className="mt-4 font-mono text-[13px] text-[var(--th-danger)]">{error}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
