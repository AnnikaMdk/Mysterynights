"use client";

import { useRef, useState } from "react";
import type { Player } from "@/lib/types";

/**
 * The ID card itself, with no idea where its data came from.
 *
 * Split from BadgeIntake so the look can be exercised without a real session —
 * everything it shows arrives as props.
 */
export default function BadgeCard({
  player,
  email,
  onSign,
  onPhoto,
}: {
  player: Player;
  email?: string | null;
  onSign: (name: string) => Promise<string | null>;
  /** Returns the new public URL, or an error to show on the card. */
  onPhoto?: (file: File) => Promise<{ url: string } | { error: string }>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [signed, setSigned] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const photoInput = useRef<HTMLInputElement>(null);
  const [photoOverride, setPhotoOverride] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const name = draft ?? player.name ?? "";
  const photo = photoOverride ?? player.avatar_url;

  async function takePhoto(file: File | undefined) {
    if (!file || !onPhoto) return;

    setUploading(true);
    setError(null);

    const result = await onPhoto(file);
    setUploading(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }
    setPhotoOverride(result.url);
  }

  const issued = new Date(player.created_at).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    setError(null);

    const failure = await onSign(trimmed);
    setSaving(false);

    if (failure) {
      setError(failure);
      return;
    }
    setSigned(true);
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm sm:p-6">
      <div
        className={`w-full max-w-lg ${
          signed
            ? "animate-[badgeOut_.9s_ease-in_forwards]"
            : "animate-[badgeIn_.7s_cubic-bezier(.2,.8,.3,1)]"
        }`}
        style={{ perspective: "1400px" }}
      >
        <div className="id-card overflow-hidden rounded-md">
          {/* Header band */}
          <header className="relative z-10 flex items-center justify-between gap-3 border-b-4 border-[#8a6a2e] bg-[#171310] px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="typewriter text-[8px] leading-none tracking-[0.28em] text-[#8a7b60] sm:text-[9px]">
                BUREAU OF RECORDS
              </p>
              <h2 className="typewriter mt-1 text-sm leading-none tracking-[0.16em] text-[#e8dcc4] sm:text-base">
                MYSTERY NIGHTS
              </h2>
            </div>
            <span
              className={`typewriter shrink-0 border px-2 py-1 text-[8px] tracking-[0.18em] ${
                signed
                  ? "border-[#5f8a3a] text-[#9ecb6e]"
                  : "border-[#7d1f16] text-[#b4231a]"
              }`}
            >
              {signed ? "ISSUED" : "UNSIGNED"}
            </span>
          </header>

          {/* Body */}
          <div className="relative z-10 flex gap-4 p-4 sm:gap-5 sm:p-5">
            <figure className="w-[5.5rem] shrink-0 sm:w-24">
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                disabled={!onPhoto || uploading || signed}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  takePhoto(e.dataTransfer.files?.[0]);
                }}
                aria-label={photo ? "Replace your photograph" : "Add your photograph"}
                className={`group relative block w-full border-2 bg-[#2f2a22] shadow-inner transition disabled:cursor-default ${
                  dragging ? "border-[#7d1f16]" : "border-[#8a8175]"
                }`}
              >
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo}
                    alt=""
                    className="h-24 w-full object-cover grayscale sm:h-28"
                  />
                ) : (
                  <div className="grid h-24 w-full place-items-center sm:h-28">
                    <span className="typewriter text-4xl text-[#6b5836]">
                      {(name || "?").charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}

                {/* Only asks to be pressed when you go looking for it */}
                {onPhoto && !signed && (
                  <span
                    className={`absolute inset-0 grid place-items-center bg-black/70 px-1 text-center transition-opacity ${
                      uploading
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                    }`}
                  >
                    <span className="typewriter text-[8px] leading-tight tracking-[0.12em] text-[#e8dcc4]">
                      {uploading ? "DEVELOPING…" : photo ? "REPLACE" : "ADD PHOTO"}
                    </span>
                  </span>
                )}
              </button>

              <input
                ref={photoInput}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  takePhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              <figcaption className="typewriter mt-1 text-center text-[8px] tracking-[0.16em] text-[#4a473f]">
                {player.badge_no ?? "—"}
              </figcaption>
            </figure>

            {/* Already filled in before they ever saw it */}
            <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-2.5 self-start">
              <div className="col-span-2">
                <dt className="typewriter text-[8px] tracking-[0.2em] text-[#5c584f]">
                  POSITION
                </dt>
                <dd className="typewriter text-[13px] leading-tight text-[#1e1c18]">
                  {player.rank}
                </dd>
              </div>
              <div>
                <dt className="typewriter text-[8px] tracking-[0.2em] text-[#5c584f]">
                  STATION
                </dt>
                <dd className="typewriter text-[12px] leading-tight text-[#1e1c18]">
                  {player.station ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="typewriter text-[8px] tracking-[0.2em] text-[#5c584f]">
                  ISSUED
                </dt>
                <dd className="font-mono text-[11px] leading-tight text-[#1e1c18]">
                  {issued}
                </dd>
              </div>
              {email && (
                <div className="col-span-2">
                  <dt className="typewriter text-[8px] tracking-[0.2em] text-[#5c584f]">
                    ON RECORD
                  </dt>
                  <dd className="font-mono text-[10px] leading-tight break-all text-[#1e1c18]">
                    {email}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* The one blank */}
          <form
            onSubmit={submit}
            className="relative z-10 border-t border-black/20 bg-black/[0.06] px-4 py-4 sm:px-5"
          >
            <label
              htmlFor="badge-name"
              className="typewriter block text-[9px] tracking-[0.22em] text-[#5c584f]"
            >
              SIGN HERE — NAME OF OPERATIVE
            </label>
            <input
              id="badge-name"
              value={name}
              autoFocus
              maxLength={40}
              autoComplete="off"
              disabled={signed}
              onChange={(e) => setDraft(e.target.value)}
              className="typewriter mt-1 w-full border-0 border-b-2 border-dashed border-[#5c584f]/70 bg-transparent pb-1 text-xl text-[#1e1c18] focus:border-[#7d1f16] focus:outline-none disabled:opacity-70"
            />

            {error && (
              <p className="mt-3 font-mono text-[11px] text-[#7d1f16]">{error}</p>
            )}

            <button
              type="submit"
              disabled={saving || signed || !name.trim()}
              className="typewriter mt-4 w-full border-2 border-[#7d1f16] bg-transparent px-6 py-3 text-[11px] tracking-[0.24em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#7d1f16]"
            >
              {signed ? "WELCOME ABOARD" : saving ? "FILING…" : "REPORT FOR DUTY"}
            </button>

            <p className="typewriter mt-3 text-[8px] leading-relaxed tracking-[0.12em] text-[#5c584f]">
              YOUR STATION AND NUMBER WERE ASSIGNED FOR YOU. THE NAME IS THE
              ONLY THING WE LEFT BLANK.
            </p>
          </form>

          {signed && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-20 grid place-items-center"
            >
              <span className="stamp animate-[stampDown_.45s_cubic-bezier(.2,1.6,.4,1)] rotate-[-14deg] text-lg sm:text-2xl">
                Cleared
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
