"use client";

import Link from "next/link";
import type { DevicePublic } from "@/lib/types";

/**
 * A seized handset or laptop on the CIA terminal.
 *
 * Says only what devices_public says: what it is, whose, and whether it wants
 * a password. What is on it is fetched by /device/[id] through open_device(),
 * never here.
 */
export default function CyberDevice({
  device,
  isNew,
  opened,
  index,
}: {
  device: DevicePublic;
  isNew?: boolean;
  /** This player is past the lock screen, or there never was one. */
  opened?: boolean;
  index: number;
}) {
  const refCode = device.id.slice(0, 6).toUpperCase();
  const locked = device.is_locked && !opened;
  const kindLabel = device.kind === "phone" ? "HANDSET" : "LAPTOP";

  return (
    <Link
      href={`/device/${device.id}`}
      aria-label={`${locked ? "Locked" : "Open"} ${kindLabel.toLowerCase()}: ${device.label}`}
      className={`cyber-card group relative flex flex-col justify-between overflow-hidden rounded border bg-[var(--th-surface)] p-4 font-mono transition-all duration-200 focus:outline-none focus:ring-1 ${
        locked
          ? "border-[var(--th-line)] hover:border-[var(--th-danger)] hover:shadow-[0_0_16px_var(--th-glow-danger)] focus:ring-[var(--th-danger)]"
          : "border-[var(--th-accent-soft)] hover:border-[var(--th-accent)] hover:shadow-[0_0_16px_var(--th-glow)] focus:ring-[var(--th-accent)]"
      } ${isNew ? "cyber-arrive" : ""}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-px -left-px h-2 w-2 border-t-2 border-l-2 border-[var(--th-thread)] opacity-60 transition-opacity group-hover:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 border-[var(--th-thread)] opacity-60 transition-opacity group-hover:opacity-100"
      />

      <div>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--th-line)] pb-2 text-[12px] tracking-wider text-[var(--th-text-dim)]">
          <span className="flex items-center gap-1.5 font-bold text-[var(--th-thread)]">
            <span
              aria-hidden
              className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--th-thread)] shadow-[0_0_6px_var(--th-glow-signal)]"
            />
            SEIZED // {kindLabel}
          </span>
          <span className="text-[var(--th-text-faint)]">EXH/{refCode}</span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            className={`rounded border bg-[var(--th-night-soft)] px-1.5 py-0.5 text-[11px] font-bold tracking-widest ${
              locked
                ? "border-[var(--th-danger)] text-[var(--th-danger)]"
                : "border-[var(--th-accent)] text-[var(--th-accent)]"
            }`}
          >
            {locked ? "PASSWORD REQUIRED" : "ACCESS GRANTED"}
          </span>
          <span className="text-[11px] text-[var(--th-text-faint)]">
            ITEM-{String(index + 1).padStart(2, "0")}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-sm font-bold tracking-wide text-[var(--th-text-bright)] transition-colors group-hover:text-[var(--th-accent)]">
          {device.label}
        </h3>
        {device.owner_name && (
          <p className="mt-1 line-clamp-1 text-[13px] text-[var(--th-text-dim)]">
            {device.owner_name}
          </p>
        )}
      </div>

      <div className="mt-4 border-t border-[var(--th-line)] pt-2.5">
        <div className="flex items-center justify-end text-[12px]">
          <span className="font-bold text-[var(--th-text-bright)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--th-accent)]">
            {locked ? "ATTEMPT ACCESS ›" : "OPEN DEVICE ›"}
          </span>
        </div>
      </div>
    </Link>
  );
}
