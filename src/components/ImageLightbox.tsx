"use client";

/* eslint-disable @next/next/no-img-element -- remote Supabase Storage URLs;
   the project configures no remotePatterns, so next/image would refuse them. */

import { useEffect, useRef } from "react";

/**
 * A piece of evidence, held up to the light.
 *
 * Evidence is a photograph of a thing — a gun, a ledger, a screen — and at
 * eighty pixels in a drawer you cannot see any of it. Clicking opens it as
 * large as the screen allows.
 *
 * The frame around it follows the theme, and does so entirely in CSS: under
 * the terminal it is a targeting reticle with corner brackets and a readout,
 * under 1947 it is a photograph on a light box. The component itself knows
 * nothing about which — it draws the same markup and the tokens decide, which
 * is the same trick the rest of the app uses.
 */
export default function ImageLightbox({
  src,
  caption,
  label,
  onClose,
}: {
  src: string;
  /** What the thing is. Read out under the picture. */
  caption: string;
  /** Where it came from — the file it belongs to. */
  label?: string | null;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      // Below the story beat at z-[75]: a beat firing while somebody is
      // staring at a photograph still has to land on top of it.
      className="fixed inset-0 z-[70] grid place-items-center bg-[var(--th-night)]/90 p-4 backdrop-blur-sm sm:p-8"
    >
      <figure
        role="dialog"
        aria-modal="true"
        aria-label={`${caption}, enlarged`}
        onClick={(e) => e.stopPropagation()}
        className="lightbox-frame relative flex max-h-full w-full max-w-4xl flex-col"
      >
        {/* Corner brackets. Four spans rather than a border, so they can sit
            proud of the picture and read as an instrument rather than a box. */}
        <span aria-hidden className="lightbox-corner lightbox-corner-tl" />
        <span aria-hidden className="lightbox-corner lightbox-corner-tr" />
        <span aria-hidden className="lightbox-corner lightbox-corner-bl" />
        <span aria-hidden className="lightbox-corner lightbox-corner-br" />

        <div className="flex items-start justify-between gap-4 px-4 pt-3">
          <div className="min-w-0">
            <p className="typewriter truncate text-[12px] tracking-[0.12em] text-[var(--th-label)]">
              {label ? label.toUpperCase() : "EVIDENCE"} · ENLARGED
            </p>
            <p className="typewriter mt-0.5 truncate text-[15px] tracking-[0.1em] text-[var(--th-text-bright)]">
              {caption}
            </p>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close the enlarged image"
            className="btn btn-ghost btn-sm shrink-0"
          >
            ✕
          </button>
        </div>

        {/* min-h-0 so the picture is what shrinks on a short screen, rather
            than the header and the caption being pushed off it. */}
        <div className="relative min-h-0 flex-1 p-4">
          <img
            src={src}
            alt={caption}
            className="mx-auto max-h-[70vh] w-auto max-w-full object-contain"
          />
          <span aria-hidden className="lightbox-scan pointer-events-none absolute inset-4" />
        </div>

        <figcaption className="typewriter px-4 pb-3 text-center text-[12px] tracking-[0.12em] text-[var(--th-mute)]">
          CLICK OUTSIDE, OR PRESS ESC, TO PUT IT BACK
        </figcaption>
      </figure>
    </div>
  );
}
