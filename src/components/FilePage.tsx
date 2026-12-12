"use client";

import { forwardRef } from "react";
import type { Folder, FolderPage } from "@/lib/types";
import { useWords } from "@/lib/words";

const STAMPS = ["Confidential", "Eyes only", "Do not copy", "Restricted"];

/** Placeholder portrait: a silhouette with the face scratched out. */
function RedactedPhoto({ seed }: { seed: number }) {
  return (
    <svg viewBox="0 0 100 120" className="h-full w-full" aria-label="Photograph withheld">
      <rect width="100" height="120" fill="#2f2a22" />
      <rect width="100" height="120" fill="url(#ph-grain)" opacity="0.5" />
      <defs>
        <filter id="ph-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <circle cx="50" cy="44" r="22" fill="#4d453a" />
      <path d="M12 120 Q14 76 50 74 Q86 76 88 120 Z" fill="#4d453a" />
      {/* scratched-out face */}
      <g stroke="#141110" strokeWidth="5" strokeLinecap="round" opacity="0.85">
        <line x1={24 + (seed % 5)} y1="30" x2="76" y2="58" />
        <line x1="76" y1="28" x2={24 + (seed % 7)} y2="60" />
      </g>
      <rect x="0" y="96" width="100" height="12" fill="#141110" opacity="0.9" />
      <text x="50" y="105" textAnchor="middle" fill="#6b5836" fontSize="7" letterSpacing="1.5">
        NO IMAGE ON FILE
      </text>
    </svg>
  );
}

/** A table row written the markdown way: `| a | b | c |`. */
function cells(line: string) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

/** The `|---|---|` line under a table's heading row. */
const RULE = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;

/**
 * A page's text, with any table in it drawn as a table.
 *
 * Pages are written as plain text, and plain text is shown as it was typed.
 * The one exception is a table (a run of lines starting with `|`), which
 * otherwise reads as a wall of bars.
 */
function PageText({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ({ kind: "text"; text: string } | { kind: "table"; head: string[] | null; rows: string[][] })[] = [];
  let i = 0;
  while (i < lines.length) {
    if (lines[i].trim().startsWith("|")) {
      const run: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) run.push(lines[i++]);
      const hasHead = run.length > 1 && RULE.test(run[1].trim());
      blocks.push({
        kind: "table",
        head: hasHead ? cells(run[0]) : null,
        rows: (hasHead ? run.slice(2) : run).filter((l) => !RULE.test(l.trim())).map(cells),
      });
    } else {
      const run: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("|")) run.push(lines[i++]);
      blocks.push({ kind: "text", text: run.join("\n") });
    }
  }
  return (
    <>
      {blocks.map((b, n) =>
        b.kind === "text" ? (
          b.text.trim() ? (
            <p key={n} className="dossier-body file-body">
              {b.text.replace(/^\n+|\n+$/g, "")}
            </p>
          ) : null
        ) : (
          <div key={n} className="my-3 overflow-x-auto">
            <table className="file-table">
              {b.head && (
                <thead>
                  <tr>
                    {b.head.map((c, k) => (
                      <th key={k}>{c}</th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {b.rows.map((r, k) => (
                  <tr key={k}>
                    {r.map((c, m) => (
                      <td key={m}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      )}
    </>
  );
}

type Props = {
  page: FolderPage;
  folder: Folder;
  pageNumber: number;
  totalPages: number;
};

/**
 * One leaf of a dossier: aged paper, a photograph, typed body copy, and the
 * annotations somebody added by hand afterwards.
 *
 * forwardRef because react-pageflip attaches a ref to every child.
 */
const FilePage = forwardRef<HTMLDivElement, Props>(function FilePage(
  { page, folder, pageNumber, totalPages },
  ref,
) {
  const w = useWords();
  const isCover = pageNumber === 1;
  const stamp = STAMPS[pageNumber % STAMPS.length];

  return (
    <div ref={ref} className="paper grain h-full w-full overflow-hidden">
      <div className="relative z-10 flex h-full flex-col p-6 sm:p-8">
        {/* Header */}
        <header className="flex items-start justify-between gap-3 border-b-2 border-[var(--th-ink)]/60 pb-2">
          <div className="min-w-0">
            <p className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
              {folder.kind === "person" ? w("file_person") : w("file_case")}
            </p>
            <h2 className="typewriter truncate text-sm tracking-[0.1em] text-[var(--th-ink)] sm:text-base">
              {page.heading ?? folder.title}
            </h2>
          </div>
          <span className="stamp shrink-0 rotate-[-9deg] text-[10px] sm:text-[11px]">
            {stamp}
          </span>
        </header>

        {/* Body */}
        <div className="mt-4 flex min-h-0 flex-1 gap-4">
          {isCover && (folder.kind === "person" || page.image_url) && (
            <figure className="relative w-[6.5rem] shrink-0 sm:w-28">
              <div
                aria-hidden
                className="tape absolute -top-2 left-1/2 z-10 h-5 w-16 -translate-x-1/2 rotate-[-4deg]"
              />
              <div className="h-[8.5rem] w-full border-[6px] border-[#efe6cf] shadow-[0_4px_12px_rgba(0,0,0,.55)] sm:h-36">
                {page.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={page.image_url}
                    alt=""
                    className="h-full w-full object-cover grayscale"
                  />
                ) : (
                  <RedactedPhoto seed={pageNumber} />
                )}
              </div>
              <figcaption className="typewriter mt-1 text-center text-[11px] tracking-[0.1em] text-[var(--th-label)]">
                {folder.subject ?? "UNKNOWN"}
              </figcaption>
            </figure>
          )}

          <div className="min-w-0 flex-1 overflow-y-auto pr-1">
            {page.content ? (
              <PageText text={page.content} />
            ) : (
              <p className="dossier-body file-body">— page intentionally blank —</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-3 flex items-end justify-between border-t border-[var(--th-label)]/40 pt-2">
          <span className="font-mono text-[11px] text-[var(--th-label)]">
            REF/{folder.id.slice(-6).toUpperCase()}
          </span>
          <span className="typewriter text-[12px] tracking-[0.12em] text-[var(--th-label)]">
            {pageNumber} / {totalPages}
          </span>
        </footer>
      </div>
    </div>
  );
});

export default FilePage;
