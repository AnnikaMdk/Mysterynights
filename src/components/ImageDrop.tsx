"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/lib/storage";

/**
 * Drop-or-click image uploader. Shows the current image, replaces it on
 * upload, and reports the resulting public URL upward.
 */
export default function ImageDrop({
  value,
  prefix,
  onChange,
  label = "IMAGE",
  className = "",
}: {
  value: string | null;
  prefix: string;
  onChange: (url: string | null) => void;
  label?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);

    const result = await uploadImage(file, prefix);
    setBusy(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }
    onChange(result.url);
  }

  return (
    <div className={className}>
      <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">{label}</p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handle(e.dataTransfer.files?.[0]);
        }}
        className={`mt-1 flex items-center gap-3 border-2 border-dashed p-2 transition ${
          dragging
            ? "border-[var(--th-mark)] bg-[var(--th-mark)]/10"
            : "border-[var(--th-label)]/60 bg-[var(--th-field)]/25"
        }`}
      >
        <div className="h-16 w-16 shrink-0 border border-[var(--th-label)]/50 bg-[var(--th-ink-soft)]">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center">
              <span className="typewriter text-[10px] tracking-[0.1em] text-[var(--th-label)]">
                NONE
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="typewriter border border-[var(--th-label)] px-2 py-1 text-[12px] tracking-[0.1em] text-[var(--th-ink)] transition hover:bg-[var(--th-panel-dark)] hover:text-[var(--th-text-bright)] disabled:opacity-40"
          >
            {busy ? "UPLOADING…" : value ? "REPLACE" : "CHOOSE FILE"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="typewriter ml-2 text-[12px] tracking-[0.1em] text-[var(--th-mark)] underline"
            >
              REMOVE
            </button>
          )}
          <p className="typewriter mt-1 text-[11px] leading-tight text-[var(--th-label)]">
            OR DROP ONE HERE · MAX 8 MB
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            handle(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {error && (
        <p className="mt-1 font-mono text-[12px] text-[var(--th-danger)]">{error}</p>
      )}
    </div>
  );
}
