"use client";

import { useSession } from "@/components/SessionProvider";
import { openNotebook, useNotebook } from "@/lib/notebook";

/**
 * The player's own notepad in the temple record room: a writing slate in a
 * wooden frame, chalk-dusted, with their label tied on. Opens the same
 * notebook as every other desk.
 */
export default function Slate({ index = 0 }: { index?: number }) {
  const { session } = useSession();
  const { pages } = useNotebook(session?.id ?? null);
  const written = pages.filter((p) => p.body.trim()).length;
  return (
    <button
      type="button"
      onClick={openNotebook}
      aria-label={`Open your notepad. ${written === 0 ? "Nothing written yet." : `${written} written on.`}`}
      style={{ "--tilt": `${index % 2 ? 1.2 : -1.2}deg`, "--drift-delay": "0.4s" } as React.CSSProperties}
      className="drift tr-item group relative block w-[14rem] shrink-0 text-left focus:outline-none sm:w-[16rem]"
    >
      <span aria-hidden className="tr-shadow" />
      <div className="tr-lift tr-slate relative h-[9.75rem] rounded-[4px] p-3">
        <div className="tr-slate-face relative h-full rounded-[2px]">
          <div className="absolute inset-x-4 top-4 rotate-[-1deg] border border-[#c9b48a] bg-[#f6ecd2] px-2.5 py-2 shadow-[0_2px_5px_rgba(0,0,0,.4)]">
            <p className="tr-print text-[11px] tracking-[0.12em]">YOURS ALONE</p>
            <p className="tr-hand text-[15px] leading-tight">Notepad</p>
            <p className="tr-print mt-1 border-t border-dashed border-[#8a6a3a]/50 pt-1 text-[11px] tracking-[0.1em]">
              {written === 0 ? "NOT OPENED YET" : `${written} LEAF${written === 1 ? "" : "S"} WRITTEN ON`}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}
