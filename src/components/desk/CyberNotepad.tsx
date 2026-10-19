"use client";

import { useSession } from "@/components/SessionProvider";
import { openNotebook, useNotebook } from "@/lib/notebook";

/**
 * The analyst scratchpad / secure local buffer on the CIA terminal.
 * Represents the private notepad in the cyber_cia visual world.
 * Always accessible, offline, and does not depend on game manager releases.
 */
export default function CyberNotepad({
  index,
  className = "",
}: {
  index: number;
  className?: string;
}) {
  const { session } = useSession();
  const { pages } = useNotebook(session?.id ?? null);

  const written = pages.filter((p) => p.body.trim()).length;

  return (
    <button
      type="button"
      onClick={openNotebook}
      aria-label={`Open analyst scratchpad. ${
        written === 0 ? "No entries recorded." : `${written} entry recorded.`
      }`}
      className={`cyber-card group relative flex flex-col justify-between overflow-hidden rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-4 text-left font-mono transition-all duration-200 hover:border-[var(--th-accent)] hover:shadow-[0_0_16px_var(--th-glow)] focus:border-[var(--th-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--th-accent)] ${className}`}
    >
      {/* Corner targeting brackets */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-px -left-px h-2 w-2 border-t-2 border-l-2 border-[var(--th-accent)] opacity-60 transition-opacity group-hover:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-px -right-px h-2 w-2 border-t-2 border-r-2 border-[var(--th-accent)] opacity-60 transition-opacity group-hover:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-px -left-px h-2 w-2 border-b-2 border-l-2 border-[var(--th-accent)] opacity-60 transition-opacity group-hover:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 border-[var(--th-accent)] opacity-60 transition-opacity group-hover:opacity-100"
      />

      {/* Header rail */}
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--th-line)] pb-2 text-[12px] tracking-wider text-[var(--th-text-dim)]">
          <span className="flex items-center gap-1.5 font-bold text-[var(--th-accent)]">
            <span
              aria-hidden
              className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-accent)] shadow-[0_0_6px_var(--th-glow)]"
            />
            TERMINAL BUFFER // OFFLINE
          </span>
          <span className="text-[var(--th-text-faint)]">ENCLAVE/LOCAL</span>
        </div>

        {/* Scratchpad title & brief */}
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded border border-[var(--th-accent-soft)] bg-[var(--th-glow)] px-1.5 py-0.5 text-[11px] font-bold tracking-widest text-[var(--th-accent)]">
              EYES ONLY · PRIVATE
            </span>
            <span className="text-[11px] text-[var(--th-text-faint)]">
              SLOT-{String(index + 1).padStart(2, "0")}
            </span>
          </div>

          <h3 className="mt-2 text-sm font-bold tracking-wide text-[var(--th-text-bright)] transition-colors group-hover:text-[var(--th-accent)]">
            ANALYST SCRATCHPAD
          </h3>

          <p className="mt-1 text-[13px] text-[var(--th-text-dim)]">
            {written === 0
              ? "Terminal scratchpad empty. Click to record working deductions."
              : `${written} classified working note${written === 1 ? "" : "s"} cached.`}
          </p>
        </div>

        {/* Terminal buffer telemetry graphic */}
        <div
          aria-hidden
          className="mt-3 flex h-10 w-full items-center justify-between rounded border border-[var(--th-line)] bg-[var(--th-night)] px-3 text-[12px] opacity-75 transition-opacity group-hover:opacity-100"
        >
          <div className="flex items-center gap-1.5 text-[var(--th-text-dim)]">
            <span className="text-[var(--th-accent)]">›</span>
            <span>MEM_BUFFER:</span>
            <span className="text-[var(--th-text-bright)]">
              {written === 0 ? "0x00 BYTES" : `0x${(written * 128).toString(16).toUpperCase()} BYTES`}
            </span>
          </div>
          <span className="cyber-cursor-blink text-[var(--th-accent)]">█</span>
        </div>
      </div>

      {/* Footer telemetry */}
      <div className="mt-4 border-t border-[var(--th-line)] pt-2.5">
        <div className="flex items-center justify-between text-[12px] text-[var(--th-text-dim)]">
          <span className="flex items-center gap-1 text-[var(--th-accent)]">
            <span aria-hidden>≡</span> HARDWARE ENCLAVE
          </span>
          <span className="font-bold text-[var(--th-text-bright)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--th-accent)]">
            ACCESS BUFFER ›
          </span>
        </div>
      </div>
    </button>
  );
}
