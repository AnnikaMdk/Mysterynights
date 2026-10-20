"use client";

import Link from "next/link";
import type { Folder } from "@/lib/types";

/**
 * A classified intelligence dossier record on the CIA terminal.
 * Represents a folder (subject or topic) in the cyber_cia visual world.
 */
export default function CyberRecord({
  folder,
  isNew,
  index,
}: {
  folder: Folder;
  isNew?: boolean;
  index: number;
}) {
  const isPerson = folder.kind === "person";
  const refCode = folder.id.slice(0, 6).toUpperCase();

  return (
    <Link
      href={`/folder/${folder.id}`}
      aria-label={`Open record: ${folder.cover_label ?? folder.title}`}
      className={`cyber-card group relative flex flex-col justify-between overflow-hidden rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-4 font-mono transition-all duration-200 hover:border-[var(--th-accent)] hover:shadow-[0_0_16px_var(--th-glow)] focus:border-[var(--th-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--th-accent)] ${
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
            {isPerson ? "DIR // SUBJECT FILE" : "DIR // CASE FILE"}
          </span>
          <span className="text-[var(--th-text-faint)]">REF/{refCode}</span>
        </div>

        {/* Record Type and Title */}
        <div className="mt-3">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`rounded border px-1.5 py-0.5 text-[11px] font-bold tracking-widest ${
                folder.is_suspect
                  ? "border-[var(--th-text-bright)]/70 bg-[var(--th-night-soft)] text-[var(--th-text-bright)]"
                  : isPerson
                    ? "border-[var(--th-accent-soft)] bg-[var(--th-glow)] text-[var(--th-accent)]"
                    : "border-[var(--th-line)] bg-[var(--th-night-soft)] text-[var(--th-text-dim)]"
              }`}
            >
              {folder.is_suspect
                ? "PRIORITY SUSPECT"
                : isPerson
                  ? "PERSON OF INTEREST"
                  : "INTELLIGENCE LOG"}
            </span>
            <span className="text-[11px] text-[var(--th-text-faint)]">
              ORD-{String(index + 1).padStart(2, "0")}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-2 text-sm font-bold tracking-wide text-[var(--th-text-bright)] transition-colors group-hover:text-[var(--th-accent)]">
            {folder.cover_label ?? folder.title}
          </h3>

          {folder.subject && (
            <p className="mt-1 line-clamp-1 text-[13px] text-[var(--th-text-dim)]">
              {folder.subject}
            </p>
          )}
        </div>
      </div>

      {/* Footer telemetry */}
      <div className="mt-5 border-t border-[var(--th-line)] pt-2.5">
        <div className="flex items-center justify-between text-[12px] text-[var(--th-text-dim)]">
          <span className="flex items-center gap-1 text-[var(--th-accent-soft)]">
            <span aria-hidden>⌁</span> STATUS: DECRYPTED
          </span>
          <span className="font-bold text-[var(--th-text-bright)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--th-accent)]">
            ACCESS RECORD ›
          </span>
        </div>
      </div>
    </Link>
  );
}
