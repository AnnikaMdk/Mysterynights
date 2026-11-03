"use client";

import Link from "next/link";
import type { DevicePublic } from "@/lib/types";

const ROTATIONS = [2.4, -2.0, 1.2, -0.8];

/**
 * A device in the temple record room, kept as a thing taken from someone
 * is kept here: in a carved sandalwood casket with an exhibit leaf tied to
 * it. Says only what devices_public says; what is on it opens at
 * /device/[id].
 */
export default function Casket({ device, index, isNew, opened }: { device: DevicePublic; index: number; isNew?: boolean; opened?: boolean }) {
  const locked = device.is_locked && !opened;
  const phone = device.kind === "phone";
  return (
    <Link
      href={`/device/${device.id}`}
      aria-label={`${locked ? "Locked" : "Open"} ${phone ? "telephone" : "computer"}: ${device.label}`}
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg`, "--drift-delay": `${(index % 5) * 0.5}s` } as React.CSSProperties}
      className={`drift tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <span aria-hidden className="tr-shadow" />
      <div className="tr-lift relative h-[9.75rem]">
        <svg aria-hidden viewBox="0 4 240 210" preserveAspectRatio="xMidYMin meet" className="absolute inset-0 h-full w-full">
          {/* The lid, open or shut, and the box */}
          {locked ? (
            <path d="M44 40 q76 -26 152 0 v18 h-152 z" fill="#7a4a26" stroke="#3a200c" />
          ) : (
            <path d="M44 56 l14 -40 h124 l14 40 z" fill="#6a3e1e" stroke="#3a200c" opacity=".9" />
          )}
          <rect x="44" y="56" width="152" height="70" rx="3" fill="#8a5630" stroke="#3a200c" />
          {/* Carving: a band of lotus petals, a jali panel */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M${58 + i * 20} 70 q6 -10 12 0 q-6 6 -12 0 z`} fill="#b07a44" />
          ))}
          <rect x="70" y="84" width="100" height="30" fill="none" stroke="#5a3418" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={82 + i * 19} cy="99" r="6" fill="none" stroke="#5a3418" />
          ))}
          <rect x="112" y="52" width="16" height="14" rx="2" fill="#c89236" stroke="#5a3608" />
          {/* Inside, when it is open: the thing itself */}
          {!locked && (phone ? <rect x="104" y="30" width="32" height="22" rx="4" fill="#1d1f22" /> : <rect x="92" y="34" width="56" height="18" rx="2" fill="#25282c" />)}
        </svg>
        <div className="absolute inset-x-3 bottom-0">
          <div className="tr-label px-2.5 py-1">
            <p className="tr-print text-[11px] tracking-[0.12em]">
              EXHIBIT · {phone ? "TELEPHONE" : "COMPUTER"} · {locked ? "LOCKED" : "OPEN"}
            </p>
            <p className="tr-hand line-clamp-1 text-[14px] leading-tight">
              {device.label}
              {device.owner_name ? ` · ${device.owner_name}` : ""}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
