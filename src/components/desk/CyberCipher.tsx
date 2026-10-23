"use client";

import Link from "next/link";
import type { LockPublic } from "@/lib/types";

/**
 * An encrypted hardware container / cryptographic cipher node on the CIA terminal.
 * Represents a lock in the cyber_cia visual world.
 */
export default function CyberCipher({
  lock,
  isNew,
  solved,
  index,
}: {
  lock: LockPublic;
  isNew?: boolean;
  solved?: boolean;
  index: number;
}) {
  const refCode = lock.id.slice(0, 6).toUpperCase();
  const isKeypad = lock.kind !== "text";

  return (
    <Link
      href={`/lock/${lock.id}`}
      aria-label={`${solved ? "Unlocked" : "Locked"} cipher node: ${lock.title}`}
      className={`cyber-card group relative flex flex-col justify-between overflow-hidden rounded border bg-[var(--th-surface)] p-4 font-mono transition-all duration-200 focus:outline-none focus:ring-1 ${
        solved
          ? "border-[var(--th-accent-soft)] hover:border-[var(--th-accent)] hover:shadow-[0_0_16px_var(--th-glow)] focus:ring-[var(--th-accent)]"
          : "border-[var(--th-line)] hover:border-[var(--th-mark)] hover:shadow-[0_0_16px_var(--th-glow)] focus:ring-[var(--th-mark)]"
      } ${isNew ? "cyber-arrive" : ""}`}
    >
      {/* Corner targeting brackets */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-px -left-px h-2 w-2 border-t-2 border-l-2 border-[var(--th-thread)] opacity-60 transition-opacity group-hover:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-px -right-px h-2 w-2 border-t-2 border-r-2 border-[var(--th-thread)] opacity-60 transition-opacity group-hover:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-px -left-px h-2 w-2 border-b-2 border-l-2 border-[var(--th-thread)] opacity-60 transition-opacity group-hover:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 border-[var(--th-thread)] opacity-60 transition-opacity group-hover:opacity-100"
      />

      {/* Header rail */}
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--th-line)] pb-2 text-[12px] tracking-wider text-[var(--th-text-dim)]">
          <span className="flex items-center gap-1.5 font-bold text-[var(--th-thread)]">
            <span
              aria-hidden
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                solved
                  ? "bg-[var(--th-accent)] shadow-[0_0_6px_var(--th-glow)]"
                  : "bg-[var(--th-text-faint)]"
              }`}
            />
            {isKeypad ? "CRYPTO-NODE // PINPAD" : "CRYPTO-NODE // CIPHER"}
          </span>
          <span className="text-[var(--th-text-faint)]">CIPHER/{refCode}</span>
        </div>

        {/* Lock status and Title */}
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            {/* Explicit text and icon distinction — not colour alone */}
            <span
              className={`flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-bold tracking-widest ${
                solved
                  ? "border-[var(--th-accent)] bg-[var(--th-glow)] text-[var(--th-accent)]"
                  : "border-[var(--th-line)] bg-[var(--th-night-soft)] text-[var(--th-text-dim)]"
              }`}
            >
              <span aria-hidden>{solved ? "✓" : "🔒"}</span>
              <span>{solved ? "ACCESS GRANTED" : "ENCRYPTED / LOCKED"}</span>
            </span>
            <span className="text-[11px] text-[var(--th-text-faint)]">
              KEY-{String(index + 1).padStart(2, "0")}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 text-sm font-bold tracking-wide text-[var(--th-text-bright)] transition-colors group-hover:text-[var(--th-text-bright)]">
            {lock.title}
          </h3>

          <p className="mt-1 line-clamp-2 text-[13px] text-[var(--th-text-dim)]">
            {lock.prompt ??
              (isKeypad
                ? `${lock.code_length}-digit combination code required.`
                : "Alphanumeric passphrase decryption sequence.")}
          </p>
        </div>

        {/* Tactical Keypad / Cipher telemetry graphic */}
        <div
          aria-hidden
          className="mt-3 flex h-10 w-full items-center justify-between rounded border border-[var(--th-line)] bg-[var(--th-night)] px-3 text-[12px] opacity-75 transition-opacity group-hover:opacity-100"
        >
          <div className="flex items-center gap-2">
            <span className="text-[var(--th-text-faint)]">PARAM:</span>
            <span className="text-[var(--th-thread)]">
              {isKeypad ? `${lock.code_length} BYTES` : "CIPHER TEXT"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[var(--th-text-faint)]">ATTEMPTS:</span>
            <span className={solved ? "text-[var(--th-accent)]" : "text-[var(--th-text-dim)]"}>
              {solved
                ? "BYPASSED"
                : lock.max_attempts > 20
                  ? "NO LIMIT"
                  : `MAX ${lock.max_attempts}`}
            </span>
          </div>
        </div>
      </div>

      {/* Footer telemetry */}
      <div className="mt-4 border-t border-[var(--th-line)] pt-2.5">
        <div className="flex items-center justify-between text-[12px] text-[var(--th-text-dim)]">
          <span
            className={
              solved
                ? "flex items-center gap-1 font-bold text-[var(--th-accent)]"
                : "flex items-center gap-1 font-bold text-[var(--th-text-dim)]"
            }
          >
            <span aria-hidden>{solved ? "[UNLOCKED]" : "[ACTIVE LOCK]"}</span>
          </span>
          <span
            className={`font-bold transition-transform duration-150 group-hover:translate-x-0.5 ${
              solved ? "text-[var(--th-accent)]" : "text-[var(--th-text-bright)]"
            }`}
          >
            {solved ? "INSPECT PAYLOAD ›" : "ATTEMPT BYPASS ›"}
          </span>
        </div>
      </div>
    </Link>
  );
}
