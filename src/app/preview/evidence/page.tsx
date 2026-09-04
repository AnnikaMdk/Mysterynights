"use client";

/* eslint-disable @next/next/no-img-element -- same reason as everywhere else:
   these are plain public paths and the project configures no remotePatterns. */

import { useState } from "react";
import ImageLightbox from "@/components/ImageLightbox";

/**
 * Evidence, and what happens when you click it.
 *
 * The real drawer reads from the database, so before a single piece of
 * evidence has been written there is nothing to click. These three are files
 * in public/evidence — deliberately text-heavy, because that is the case for
 * the feature: at eighty pixels they are grey smudges, and enlarged they are
 * a timestamp that contradicts a witness.
 *
 * Delete alongside the other previews once there is real evidence to look at.
 */

const ITEMS = [
  {
    id: "e1",
    title: "WU_MANIFESTO.pdf — file properties",
    label: "DOCUMENT VAULT",
    body: "Pulled from the leaked bundle. Nobody reads the metadata.",
    image_url: "/evidence/wu-manifesto-metadata.png",
  },
  {
    id: "e2",
    title: "Wallet trace, A through E",
    label: "BLOCKCHAIN",
    body: "Somebody paid for the buses. Follow it to the end.",
    image_url: "/evidence/transaction-trace.png",
  },
  {
    id: "e3",
    title: "Residence auth log — night of",
    label: "SYSTEM LOGS",
    body: "Two logins, one deletion, and thirty-four minutes.",
    image_url: "/evidence/access-log.png",
  },
];

export default function EvidencePreviewPage() {
  const [open, setOpen] = useState<(typeof ITEMS)[number] | null>(null);

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <p className="typewriter text-[10px] tracking-[0.3em] text-[var(--th-label)]">
          EVIDENCE PREVIEW — NOT A REAL CASE
        </p>
        <h1 className="typewriter mt-2 text-2xl tracking-[0.14em] text-[var(--th-text-bright)]">
          CLICK A PHOTOGRAPH
        </h1>
        <p className="dossier-body mt-2 text-[var(--th-text-dim)]">
          The frame around the enlargement follows the theme. Switch the case
          between the two worlds and open one again.
        </p>

        <ul className="mt-8 grid gap-3">
          {ITEMS.map((item) => (
            <li key={item.id} className="paper-noir paper grain p-4">
              <div className="relative z-10 flex gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(item)}
                  aria-label={`Enlarge the photograph of ${item.title}`}
                  className="group relative h-20 w-20 shrink-0 overflow-hidden border-[3px] border-[var(--th-note)]"
                >
                  <img
                    src={item.image_url}
                    alt=""
                    className="h-full w-full object-cover grayscale transition duration-300 group-hover:grayscale-0"
                  />
                  <span className="typewriter absolute inset-x-0 bottom-0 bg-[var(--th-night)]/75 py-0.5 text-center text-[7px] tracking-[0.14em] text-[var(--th-text)] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                    ENLARGE
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <p className="typewriter text-[9px] tracking-[0.16em] text-[var(--th-label)]">
                    {item.label}
                  </p>
                  <p className="typewriter mt-0.5 text-[13px] leading-tight text-[var(--th-ink)]">
                    {item.title}
                  </p>
                  <p className="dossier-body mt-1 text-[10px]">{item.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {open && (
        <ImageLightbox
          src={open.image_url}
          caption={open.title}
          label={open.label}
          onClose={() => setOpen(null)}
        />
      )}
    </main>
  );
}
