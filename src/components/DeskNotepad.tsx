"use client";

import { useSession } from "@/components/SessionProvider";
import { openNotebook, useNotebook } from "@/lib/notebook";

const RINGS = [0, 1, 2, 3, 4];

/**
 * The notepad, lying shut on the desk with everything else. It reads as an
 * object you pick up rather than a panel you summon, which is the whole point
 * — the folders, the locks and the plans are all things on a table, and your
 * own notes shouldn't be the one item that lives in a menu.
 *
 * Shut, so it shows a cover and not a ruled leaf. A pad lying open on a desk
 * you haven't touched yet is the odd thing, not the reverse.
 */
export default function DeskNotepad({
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
      style={
        {
          "--tilt": `${index % 2 ? 1.8 : -2.3}deg`,
          "--drift-delay": `${(index % 5) * 0.7}s`,
        } as React.CSSProperties
      }
      className={`drift group relative block w-[13.5rem] shrink-0 text-left hover:[animation-play-state:paused] focus:outline-none sm:w-[15rem] ${className}`}
    >
      <div
        aria-hidden
        className="absolute -bottom-2 right-4 left-4 h-6 rounded-[50%] bg-black/60 blur-md transition-all duration-300 group-hover:bottom-[-1.1rem] group-hover:bg-black/70 group-hover:blur-lg"
      />

      <div className="relative transition-transform duration-300 ease-out group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
        {/* The leaves underneath, just showing past the cover's edge */}
        <div
          aria-hidden
          className="absolute inset-x-[3px] top-[3px] bottom-[-3px] rounded-[3px] bg-[var(--th-page-shade)] shadow-[0_2px_0_var(--th-page-edge)]"
        />

        {/* Wire binding along the top */}
        <div className="absolute -top-1.5 right-5 left-5 z-20 flex justify-between">
          {RINGS.map((i) => (
            <span
              key={i}
              className="h-3.5 w-1.5 rounded-full bg-gradient-to-b from-[var(--th-page-tab)] to-[var(--th-label)] shadow-[0_1px_2px_rgba(0,0,0,.8)]"
            />
          ))}
        </div>

        {/* The cover: pressed board, the way a field pad is bound */}
        <div
          className="relative h-[9.75rem] overflow-hidden rounded-[3px] border border-black/50 shadow-[0_10px_30px_rgba(0,0,0,.7)] transition-shadow duration-300 group-hover:shadow-[0_18px_44px_rgba(0,0,0,.8)]"
          style={{
            background:
              "linear-gradient(158deg,var(--th-leather) 0%,var(--th-leather-mid) 55%,var(--th-leather-deep) 100%)",
          }}
        >
          {/* Mottling, so the board isn't a flat brown rectangle */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 60px 22px at 22% 28%, rgba(180,150,110,.22), transparent 70%), radial-gradient(ellipse 70px 26px at 74% 66%, rgba(160,130,95,.18), transparent 70%), radial-gradient(ellipse 50px 18px at 55% 88%, rgba(120,96,70,.2), transparent 70%)",
            }}
          />

          {/* Pasted label */}
          <div className="absolute inset-x-6 top-9 rotate-[-0.8deg] border border-[var(--th-page-border)]/50 bg-[var(--th-page-light)] px-3 py-2.5 shadow-[0_2px_6px_rgba(0,0,0,.5)]">
            <p className="typewriter text-[11px] tracking-[0.12em] text-[var(--th-label)]">
              YOURS ALONE
            </p>
            <p className="typewriter mt-0.5 text-[15px] leading-tight text-[var(--th-ink)]">
              Notepad
            </p>
            <p className="typewriter mt-1.5 border-t border-dashed border-[var(--th-label)]/40 pt-1 text-[11px] tracking-[0.1em] text-[var(--th-label)]">
              {written === 0
                ? "NOT OPENED YET"
                : `${written} LEAF${written === 1 ? "" : "S"} WRITTEN ON`}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}
