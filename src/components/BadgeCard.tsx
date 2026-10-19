"use client";

import { useRef, useState } from "react";
import type { Player } from "@/lib/types";
import { useTheme } from "@/components/ThemeProvider";

/**
 * The badge speaks in the voice of whoever issued it.
 *
 * A card headed BUREAU OF RECORDS, telling you what "we left blank", is a
 * 1947 clerk talking. In the terminal the same card is a credential the
 * agency has cut for you, and the difference is entirely in the words — the
 * layout and the colours are already tokens.
 */
const COPY = {
  noir: {
    issuer: "BUREAU OF RECORDS",
    org: "MYSTERY NIGHTS",
    signLabel: "SIGN HERE — NAME OF OPERATIVE",
    submit: "REPORT FOR DUTY",
    saving: "FILING…",
    done: "WELCOME ABOARD",
    footnoteA: "STATION AND NUMBER: ASSIGNED.",
    footnoteB: "The name is the only thing we left blank.",
  },
  cyber_cia: {
    issuer: "PERSONNEL DIVISION",
    org: "CENTRAL INTELLIGENCE AGENCY",
    signLabel: "OPERATIVE NAME — REQUIRED",
    submit: "ACTIVATE CREDENTIAL",
    saving: "WRITING…",
    done: "CREDENTIAL ACTIVE",
    footnoteA: "STATION AND NUMBER: ISSUED.",
    footnoteB: "Sign, and the credential is cut.",
  },
} as const;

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
  const { theme } = useTheme();
  const copy = COPY[theme === "cyber_cia" ? "cyber_cia" : "noir"];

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
          <header className="relative z-10 flex items-center justify-between gap-3 border-b-4 border-[var(--th-brass)] bg-[var(--th-card-ink)] px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="typewriter text-[11px] leading-none tracking-[0.12em] text-[var(--th-mute-warm)] sm:text-[12px]">
                {copy.issuer}
              </p>
              <h2 className="typewriter mt-1 text-sm leading-none tracking-[0.1em] text-[var(--th-text-bright)] sm:text-base">
                {copy.org}
              </h2>
            </div>
            <span
              className={`typewriter shrink-0 border px-2 py-1 text-[11px] tracking-[0.1em] ${
                signed
                  ? "border-[var(--th-ok)] text-[var(--th-ok-lit)]"
                  : "border-[var(--th-danger)] text-[var(--th-thread)]"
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
                className={`group relative block w-full border-2 bg-[var(--th-card-mount)] shadow-inner transition disabled:cursor-default ${
                  dragging ? "border-[var(--th-danger)]" : "border-[var(--th-card-text)]"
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
                    <span className="typewriter text-4xl text-[var(--th-label)]">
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
                    <span className="typewriter text-[11px] leading-tight tracking-[0.12em] text-[var(--th-text-bright)]">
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

              <figcaption className="typewriter mt-1 text-center text-[11px] tracking-[0.1em] text-[var(--th-card-dim)]">
                {player.badge_no ?? "—"}
              </figcaption>
            </figure>

            {/* Already filled in before they ever saw it */}
            <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-2.5 self-start">
              <div className="col-span-2">
                <dt className="typewriter text-[11px] tracking-[0.12em] text-[var(--th-card-edge)]">
                  POSITION
                </dt>
                <dd className="typewriter text-[15px] leading-tight text-[var(--th-card)]">
                  {player.rank}
                </dd>
              </div>
              <div>
                <dt className="typewriter text-[11px] tracking-[0.12em] text-[var(--th-card-edge)]">
                  STATION
                </dt>
                <dd className="typewriter text-[14px] leading-tight text-[var(--th-card)]">
                  {player.station ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="typewriter text-[11px] tracking-[0.12em] text-[var(--th-card-edge)]">
                  ISSUED
                </dt>
                <dd className="font-mono text-[13px] leading-tight text-[var(--th-card)]">
                  {issued}
                </dd>
              </div>
              {email && (
                <div className="col-span-2">
                  <dt className="typewriter text-[11px] tracking-[0.12em] text-[var(--th-card-edge)]">
                    ON RECORD
                  </dt>
                  <dd className="font-mono text-[12px] leading-tight break-all text-[var(--th-card)]">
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
              className="typewriter block text-[12px] tracking-[0.12em] text-[var(--th-card-edge)]"
            >
              {copy.signLabel}
            </label>
            <input
              id="badge-name"
              value={name}
              autoFocus
              maxLength={40}
              autoComplete="off"
              disabled={signed}
              onChange={(e) => setDraft(e.target.value)}
              className="typewriter mt-1 w-full border-0 border-b-2 border-dashed border-[var(--th-card-edge)]/70 bg-transparent pb-1 text-xl text-[var(--th-card)] focus:border-[var(--th-danger)] focus:outline-none disabled:opacity-70"
            />

            {error && (
              <p className="mt-3 font-mono text-[13px] text-[var(--th-danger)]">{error}</p>
            )}

            <button
              type="submit"
              disabled={saving || signed || !name.trim()}
              className="btn btn-primary mt-4 w-full"
            >
              {signed ? copy.done : saving ? copy.saving : copy.submit}
            </button>

            {/* Two lines rather than one, and only the first in caps.
                A whole sentence in letter-spaced 8px capitals is a wall —
                the tracking that makes a short label look stamped makes a
                sentence unreadable, and it sprawled the full width of the
                card to say very little. */}
            <div className="mt-3 max-w-[30ch]">
              <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-card-edge)]">
                {copy.footnoteA}
              </p>
              <p className="dossier-body mt-1 text-[13px] leading-snug text-[var(--th-card-edge)]">
                {copy.footnoteB}
              </p>
            </div>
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
