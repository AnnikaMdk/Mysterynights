"use client";

import { useSession } from "@/components/SessionProvider";
import { openNotebook, useNotebook } from "@/lib/notebook";

const RULES = [0, 1, 2, 3, 4];

/**
 * The notepad, lying on the desk with everything else. It reads as an object
 * you pick up rather than a panel you summon, which is the whole point — the
 * folders, the locks and the plans are all things on a table, and your own
 * notes shouldn't be the one item that lives in a menu.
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

  const written = pages.filter((p) => p.body.trim() || p.title.trim()).length;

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
        {/* Wire binding along the top */}
        <div className="absolute -top-1.5 right-5 left-5 z-20 flex justify-between">
          {RULES.map((i) => (
            <span
              key={i}
              className="h-3.5 w-1.5 rounded-full bg-gradient-to-b from-[#cbb98f] to-[#6b5836] shadow-[0_1px_2px_rgba(0,0,0,.8)]"
            />
          ))}
        </div>

        <div
          className="relative h-[9.75rem] overflow-hidden rounded-[3px] border border-[#b9a684]/40 shadow-[0_10px_30px_rgba(0,0,0,.7)] transition-shadow duration-300 group-hover:shadow-[0_18px_44px_rgba(0,0,0,.8)]"
          style={{ background: "linear-gradient(170deg,#f3ead3,#ddd0ae)" }}
        >
          {/* Ruled leaf */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, transparent 0 17px, rgba(90,120,150,.28) 17px 18px)",
              backgroundPosition: "0 34px",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-7 w-px bg-[#b4231a]/40"
          />

          <div className="relative z-10 flex h-full flex-col justify-between p-4 pt-6">
            <div>
              <p className="typewriter text-[9px] tracking-[0.22em] text-[#6b5836]">
                YOURS ALONE
              </p>
              <p className="typewriter mt-1 text-[15px] leading-tight tracking-[0.06em] text-[#2c231a]">
                Notepad
              </p>
            </div>

            <p className="typewriter text-[9px] tracking-[0.16em] text-[#6b5836]">
              {written === 0
                ? "NOTHING WRITTEN YET"
                : `${written} LEAF${written === 1 ? "" : "S"} WRITTEN ON`}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}
