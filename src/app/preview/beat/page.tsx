"use client";

import { useState } from "react";
import NoirBeatCard from "@/components/beats/NoirBeatCard";
import CyberBeatCard from "@/components/beats/CyberBeatCard";
import type { StorylineBeat } from "@/lib/types";

/**
 * The story beats, on made-up moments.
 *
 * A beat only fires on a live case that has advanced, which makes the card
 * awkward to look at while it is being designed. This renders both of them
 * against fixed content, with no sign-in and no database.
 *
 * Delete alongside /preview/interview once there is a real case to watch.
 */

const BEATS: Record<string, StorylineBeat> = {
  short: {
    id: "b1",
    storyline_id: null as unknown as string,
    sort_order: 0,
    title: "THE PRESIDENT IS DEAD",
    narration:
      "Ryan Gosling was found in the presidential residence at 02:19 this morning.\n\nYou have until dawn.",
    trigger_kind: "start",
    trigger_minutes: null,
    trigger_lock_id: null,
    opens_accusation: false,
    supersedes_beat_id: null,
    created_at: "",
  },
  long: {
    id: "b2",
    storyline_id: null as unknown as string,
    sort_order: 1,
    title: "THE UNION DID PLAN SOMETHING",
    narration:
      "Understand what you are looking at before you decide what it means.\n\nThe Workers' Union were organising. Two hundred thousand people in the square, buses booked, stewards briefed, a permit applied for and refused. None of that is in dispute and none of it is denied. Arjun Rao has said so eleven times in four hours, and every time he has said it the same way.\n\nA demonstration is not an assassination. But the file you were handed treats them as the same sentence, and somebody wrote that sentence.\n\nWhat you have not been told is who paid for the buses. The money arrived from a wallet that had been quiet for two years, moved through four more, and stopped at a shell company with one director and no employees.\n\nThe question is not whether the Union was funded. It is who wanted them in that square, and why they wanted it badly enough to pay.",
    trigger_kind: "ready",
    trigger_minutes: null,
    trigger_lock_id: null,
    opens_accusation: false,
    supersedes_beat_id: null,
    created_at: "",
  },
  accusation: {
    id: "b3",
    storyline_id: null as unknown as string,
    sort_order: 2,
    title: "NAME THEM",
    narration:
      "You have what you are going to get.\n\nOne name, and the reason you believe it. Nobody sees anyone else's until every answer is in.",
    trigger_kind: "lock_solved",
    trigger_minutes: null,
    trigger_lock_id: null,
    opens_accusation: true,
    supersedes_beat_id: null,
    created_at: "",
  },
};

export default function BeatPreviewPage() {
  const [which, setWhich] = useState<keyof typeof BEATS>("short");
  const [style, setStyle] = useState<"cyber_cia" | "noir">("cyber_cia");
  const [remaining, setRemaining] = useState(2);
  const [showing, setShowing] = useState(true);

  const beat = BEATS[which];
  const Card = style === "cyber_cia" ? CyberBeatCard : NoirBeatCard;

  return (
    <main className="min-h-screen bg-[var(--th-night)] p-6 text-[var(--th-text)]">
      <p className="relative z-[80] typewriter text-[12px] tracking-[0.18em] text-[var(--th-label)]">
        BEAT PREVIEW — NOT A REAL CASE
      </p>

      {/* Above the card's own overlay. A beat covers the screen at z-[75] by
          design — it is the top layer of the app — so these controls have to
          sit over it or they cannot be reached while one is open. Nothing in
          the real app does this. */}
      <div className="relative z-[80] mt-4 flex flex-wrap gap-2">
        {(["short", "long", "accusation"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setWhich(k);
              setShowing(true);
            }}
            className={`btn btn-sm ${which === k ? "btn-primary" : "btn-ghost"}`}
          >
            {k.toUpperCase()}
          </button>
        ))}

        <span className="mx-2 w-px bg-[var(--th-line)]" />

        {(["cyber_cia", "noir"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setStyle(t);
              setShowing(true);
            }}
            className={`btn btn-sm ${style === t ? "btn-primary" : "btn-ghost"}`}
          >
            {t === "cyber_cia" ? "CIA SLIDE" : "1947 PAPER"}
          </button>
        ))}

        <span className="mx-2 w-px bg-[var(--th-line)]" />

        <button
          type="button"
          onClick={() => setRemaining((n) => (n + 1) % 4)}
          className="btn btn-ghost btn-sm"
        >
          QUEUE: {remaining}
        </button>

        {!showing && (
          <button
            type="button"
            onClick={() => setShowing(true)}
            className="btn btn-go btn-sm"
          >
            SHOW AGAIN
          </button>
        )}
      </div>

      {/* The noir card reads its palette from the theme like everything else,
          so previewing it under the terminal needs the tokens put back — the
          same opt-out notes and evidence use. */}
      {showing && (
        <div className={style === "noir" ? "paper-noir" : undefined}>
          <Card
            beat={beat}
            position={1}
            total={remaining + 1}
            onNext={() => setShowing(false)}
            onBack={remaining > 0 ? () => {} : undefined}
            onClose={() => setShowing(false)}
            busy={false}
            nothingYet={false}
          />
        </div>
      )}
    </main>
  );
}
