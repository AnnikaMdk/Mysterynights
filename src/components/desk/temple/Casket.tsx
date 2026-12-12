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
      style={{ "--tilt": `${ROTATIONS[index % ROTATIONS.length]}deg` } as React.CSSProperties}
      className={`tr-item group relative block w-[14rem] shrink-0 focus:outline-none sm:w-[16rem] ${isNew ? "tr-arrive" : ""}`}
    >
      <div className="tr-lift relative">
        <svg aria-hidden viewBox="38 10 164 120" className="mx-auto block h-[9rem] w-[12.3rem] rotate-[var(--tilt)] drop-shadow-[5px_10px_6px_rgba(0,0,0,.5)]">
          {/* The lid, open or shut, and the box */}
          {locked ? (
            <path d="M44 40 q76 -26 152 0 v18 h-152 z" fill="#a8683a" stroke="#3a200c" />
          ) : (
            <path d="M44 56 l14 -40 h124 l14 40 z" fill="#6a3e1e" stroke="#3a200c" opacity=".9" />
          )}
          <rect x="44" y="56" width="152" height="70" rx="3" fill="#b87a46" stroke="#3a200c" />
          {/* Carving: a band of lotus petals, a jali panel */}
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M${58 + i * 20} 70 q6 -10 12 0 q-6 6 -12 0 z`} fill="#e3b87c" stroke="#5a3418" strokeWidth=".8" />
          ))}
          <rect x="66" y="82" width="108" height="34" fill="#5e331a" stroke="#e3b87c" strokeWidth="1.2" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={82 + i * 19} cy="99" r="9.4" fill="none" stroke="#dba869" strokeWidth="1.8" />
          ))}
          <rect x="112" y="52" width="16" height="14" rx="2" fill="#c89236" stroke="#5a3608" />
          {/* Inside, when it is open: the thing itself */}
          {!locked && (phone ? <rect x="104" y="30" width="32" height="22" rx="4" fill="#1d1f22" /> : <rect x="92" y="34" width="56" height="18" rx="2" fill="#25282c" />)}
        </svg>
        <div className="mx-auto mt-2 w-[14rem]">
          <div className="tr-leaf relative py-2 pr-4 pl-9">
            <span aria-hidden className="tr-hole left-[0.9rem]" />
            <p className="tr-print text-[11px] tracking-[0.12em]">
              EXHIBIT · {phone ? "TELEPHONE" : "COMPUTER"} · {locked ? "LOCKED" : "OPEN"}
            </p>
            <p className="tr-hand line-clamp-2 text-[17px] leading-tight">
              {device.label}
              {device.owner_name ? ` · ${device.owner_name}` : ""}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
