"use client";

import Link from "next/link";
import type { FloorPlan } from "@/lib/types";

/**
 * A tactical architectural blueprint / satellite schematic on the CIA terminal.
 * Represents a floor plan in the cyber_cia visual world.
 */
export default function CyberScene({
  plan,
  isNew,
  index,
}: {
  plan: FloorPlan;
  isNew?: boolean;
  index: number;
}) {
  const refCode = plan.id.slice(0, 6).toUpperCase();

  return (
    <Link
      href={`/floorplan/${plan.id}`}
      aria-label={`Open architectural schematic: ${plan.title}`}
      className={`cyber-card group relative flex flex-col justify-between overflow-hidden rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-4 font-mono transition-all duration-200 hover:border-[var(--th-thread)] hover:shadow-[0_0_16px_var(--th-glow-signal)] focus:border-[var(--th-thread)] focus:outline-none focus:ring-1 focus:ring-[var(--th-thread)] ${
        isNew ? "cyber-arrive" : ""
      }`}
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
              className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-thread)] shadow-[0_0_6px_var(--th-glow-signal)]"
            />
            GEO-INTEL // SCHEMATIC
          </span>
          <span className="text-[var(--th-text-faint)]">GRID/{refCode}</span>
        </div>

        {/* Blueprint preview wireframe */}
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded border border-[var(--th-thread)] bg-[var(--th-night-soft)] px-1.5 py-0.5 text-[11px] font-bold tracking-widest text-[var(--th-thread)]">
              RECON OVERLAY
            </span>
            <span className="text-[11px] text-[var(--th-text-faint)]">
              SECTOR-{String(index + 1).padStart(2, "0")}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 text-sm font-bold tracking-wide text-[var(--th-text-bright)] transition-colors group-hover:text-[var(--th-thread)]">
            {plan.title}
          </h3>

          <p className="mt-1 line-clamp-2 text-[13px] text-[var(--th-text-dim)]">
            {plan.description ?? "Searchable architectural layout and sector hotspots."}
          </p>
        </div>

        {/* Tactical blueprint mini-grid illustration */}
        <div
          aria-hidden
          className="mt-3 flex h-10 w-full items-center justify-center rounded border border-[var(--th-line)] bg-[var(--th-night)] p-1 opacity-70 transition-opacity group-hover:opacity-100"
        >
          <svg viewBox="0 0 100 24" className="h-full w-full stroke-[var(--th-thread)] fill-none" strokeWidth="0.8">
            <line x1="0" y1="6" x2="100" y2="6" strokeDasharray="3 3" opacity="0.4" />
            <line x1="0" y1="18" x2="100" y2="18" strokeDasharray="3 3" opacity="0.4" />
            <line x1="25" y1="0" x2="25" y2="24" strokeDasharray="3 3" opacity="0.4" />
            <line x1="50" y1="0" x2="50" y2="24" strokeDasharray="3 3" opacity="0.4" />
            <line x1="75" y1="0" x2="75" y2="24" strokeDasharray="3 3" opacity="0.4" />
            <rect x="35" y="4" width="30" height="16" opacity="0.8" />
            <circle cx="50" cy="12" r="2" className="fill-[var(--th-accent)] stroke-none" />
            <circle cx="25" cy="6" r="1.5" className="fill-[var(--th-thread)] stroke-none" />
          </svg>
        </div>
      </div>

      {/* Footer telemetry */}
      <div className="mt-4 border-t border-[var(--th-line)] pt-2.5">
        <div className="flex items-center justify-between text-[12px] text-[var(--th-text-dim)]">
          <span className="flex items-center gap-1 text-[var(--th-thread)]">
            <span aria-hidden>⊕</span> HOTSPOTS ACTIVE
          </span>
          <span className="font-bold text-[var(--th-text-bright)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--th-thread)]">
            ENGAGE RECON ›
          </span>
        </div>
      </div>
    </Link>
  );
}
