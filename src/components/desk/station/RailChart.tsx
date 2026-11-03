"use client";

import { useSession } from "@/components/SessionProvider";
import { openNotebook, useNotebook } from "@/lib/notebook";

/**
 * The player's own notepad on the station master's desk: a reservation
 * chart sheet on a clipboard, ruled into columns, with their label pasted
 * on. Opens the same notebook as every other desk.
 */
export default function RailChart({ index = 0 }: { index?: number }) {
  const { session } = useSession();
  const { pages } = useNotebook(session?.id ?? null);
  const written = pages.filter((p) => p.body.trim()).length;
  return (
    <button
      type="button"
      onClick={openNotebook}
      aria-label={`Open your notepad. ${written === 0 ? "Nothing written yet." : `${written} written on.`}`}
      style={{ "--tilt": `${index % 2 ? 1.2 : -1.4}deg`, "--drift-delay": "0.4s" } as React.CSSProperties}
      className="drift sm-item group relative block w-[13.5rem] shrink-0 text-left focus:outline-none sm:w-[15rem]"
    >
      <span aria-hidden className="sm-shadow" />
      <div className="sm-lift sm-clipboard relative h-[9.75rem] rounded-[4px] p-2.5 pt-5">
        <span aria-hidden className="sm-clip" />
        <div className="sm-chart relative h-full overflow-hidden rounded-[1px]">
          <div className="absolute inset-x-4 top-5 rotate-[-0.8deg] border border-[#b9ab8e] bg-[#fbf6e6] px-2.5 py-2 shadow-[0_2px_5px_rgba(0,0,0,.35)]">
            <p className="sm-print text-[11px] tracking-[0.12em]">YOURS ALONE</p>
            <p className="sm-hand text-[15px] leading-tight">Notepad</p>
            <p className="sm-print mt-1 border-t border-dashed border-[#8a7a5a]/50 pt-1 text-[11px] tracking-[0.1em]">
              {written === 0 ? "NOT OPENED YET" : `${written} LEAF${written === 1 ? "" : "S"} WRITTEN ON`}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}
