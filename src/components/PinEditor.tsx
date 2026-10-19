"use client";

import { useEffect, useState } from "react";
import ImageDrop from "./ImageDrop";
import { playerPrefix } from "@/lib/storage";
import type { Pin, PinKind } from "@/lib/types";

const KINDS: { value: PinKind; label: string }[] = [
  { value: "note", label: "Note" },
  { value: "photo", label: "Photograph" },
  { value: "clue", label: "Clue" },
];

/**
 * Full-screen editor for a single pin. A modal rather than an inline field:
 * the pin itself is too small to type in comfortably, especially on a phone,
 * and there needs to be room for the image uploader.
 */
export default function PinEditor({
  pin,
  userId,
  onSave,
  onClose,
  onDelete,
}: {
  pin: Pin;
  userId: string;
  onSave: (patch: Partial<Pin>) => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const [label, setLabel] = useState(pin.label);
  const [body, setBody] = useState(pin.body ?? "");
  const [imageUrl, setImageUrl] = useState(pin.image_url);
  const [kind, setKind] = useState<PinKind>(pin.kind);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const fromEvidence = Boolean(pin.evidence_id);

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
      <div className="paper grain animate-[riseIn_.3s_ease-out] w-full max-w-md rotate-[-0.4deg] p-5 shadow-[0_24px_60px_rgba(0,0,0,.9)] sm:p-7">
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--th-label)]/50 pb-2">
            <h2 className="typewriter text-sm tracking-[0.12em] text-[var(--th-ink)]">
              {fromEvidence ? "EVIDENCE" : "YOUR NOTE"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="typewriter text-lg leading-none text-[var(--th-label)] hover:text-[var(--th-danger)]"
            >
              ✕
            </button>
          </div>

          {fromEvidence && (
            <p className="typewriter mt-3 text-[12px] leading-relaxed tracking-[0.1em] text-[var(--th-label)]">
              THIS CAME FROM THE CASE FILE. ANYTHING YOU CHANGE HERE IS YOUR
              COPY — THE ORIGINAL STAYS AS IT WAS.
            </p>
          )}

          <div className="mt-4">
            <label
              htmlFor="pin-label"
              className="typewriter block text-[12px] tracking-[0.12em] text-[var(--th-label)]"
            >
              TITLE
            </label>
            <input
              id="pin-label"
              value={label}
              autoFocus
              onChange={(e) => setLabel(e.target.value)}
              className="typewriter mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 text-base text-[var(--th-ink)] focus:border-[var(--th-danger)] focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <label
              htmlFor="pin-body"
              className="typewriter block text-[12px] tracking-[0.12em] text-[var(--th-label)]"
            >
              WHAT YOU MAKE OF IT
            </label>
            <textarea
              id="pin-body"
              value={body}
              rows={5}
              onChange={(e) => setBody(e.target.value)}
              className="dossier-body mt-1 w-full resize-y border border-[var(--th-label)]/50 bg-[var(--th-field)]/40 p-2 focus:border-[var(--th-danger)] focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
              LOOKS LIKE
            </p>
            <div className="mt-1 flex gap-2">
              {KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  onClick={() => setKind(k.value)}
                  className={`typewriter border px-3 py-1.5 text-[12px] tracking-[0.1em] transition ${
                    kind === k.value
                      ? "border-[var(--th-danger)] bg-[var(--th-danger)] text-[var(--th-text-bright)]"
                      : "border-[var(--th-label)]/60 text-[var(--th-ink)] hover:border-[var(--th-danger)]"
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>

          <ImageDrop
            className="mt-4"
            label="PHOTOGRAPH"
            value={imageUrl}
            prefix={playerPrefix(userId)}
            onChange={setImageUrl}
          />

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onSave({
                  label: label.trim() || "Untitled",
                  body,
                  image_url: imageUrl,
                  kind,
                })
              }
              className="btn btn-primary"
            >
              SAVE
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost btn-sm"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="btn btn-danger btn-sm ml-auto"
            >
              TAKE IT DOWN
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
