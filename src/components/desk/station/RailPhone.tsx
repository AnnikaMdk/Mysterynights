"use client";

import Link from "next/link";
import type { DevicePublic } from "@/lib/types";

const ROTATIONS = [3.2, -2.6, 1.4, -1.0];

/**
 * A device on the station master's desk: a keypad phone, or a laptop,
 * left in an evidence bag with its exhibit tag. Says only what
 * devices_public says; what is on it opens at /device/[id].
 */
export default function RailPhone({ device, index, isNew, opened }: { device: DevicePublic; index: number; isNew?: boolean; opened?: boolean }) {
  const locked = device.is_locked && !opened;
  const phone = device.kind === "phone";
  return (
    <Link
      href={`/device/${device.id}`}
      aria-label={`${locked ? "Locked" : "Open"} ${phone ? "telephone" : "computer"}: ${device.label}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.5}s` } as React.CSSProperties}
      className={`drift sm-item group relative block w-[13.5rem] shrink-0 focus:outline-none sm:w-[15rem] ${isNew ? "sm-arrive" : ""}`}
    >
      <span aria-hidden className="sm-shadow" />
      <div className="sm-lift sm-bag relative h-[9.75rem] overflow-hidden rounded-[4px]">
        <svg aria-hidden viewBox="0 0 240 156" className="absolute inset-0 h-full w-full">
          {phone ? (
            <g transform="translate(78 10)">
              <rect width="58" height="118" rx="12" fill="#1d1f22" stroke="#4a4e54" />
              <rect x="8" y="12" width="42" height="34" rx="3" fill={locked ? "#2c3a2e" : "#a8c8a0"} />
              {locked && <path d="M24 32 v-5 a5 5 0 0 1 10 0 v5 M22 32 h14 v9 h-14 z" fill="none" stroke="#7fa07a" strokeWidth="1.6" />}
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={9 + c * 14} y={58 + r * 13} width="11" height="8" rx="2" fill="#3c4046" />),
              )}
            </g>
          ) : (
            <g transform="translate(54 20)">
              <rect width="110" height="66" rx="4" fill="#25282c" stroke="#4a4e54" />
              <rect x="7" y="6" width="96" height="54" rx="2" fill={locked ? "#1c2a33" : "#9fc0d0"} />
              <path d="M-10 70 h130 l-8 10 h-114 z" fill="#3a3e44" />
            </g>
          )}
        </svg>
        {/* The bag's seal strip */}
        <span aria-hidden className="absolute inset-x-0 top-0 h-3 bg-[#c62c2c]/80" />
        <div className="absolute bottom-3 left-3 right-3">
          <div className="sm-tag px-2.5 py-1.5">
            <p className="sm-print text-[11px] tracking-[0.12em]">
              EXHIBIT · {phone ? "TELEPHONE" : "COMPUTER"} · {locked ? "LOCKED" : "OPEN"}
            </p>
            <p className="sm-hand line-clamp-1 text-[14px] leading-tight">
              {device.label}
              {device.owner_name ? ` · ${device.owner_name}` : ""}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
