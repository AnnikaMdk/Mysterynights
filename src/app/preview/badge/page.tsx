"use client";

import { useState } from "react";
import BadgeCard from "@/components/BadgeCard";
import type { Player } from "@/lib/types";

/**
 * The badge, on nobody.
 *
 * BadgeCard was split out of BadgeIntake so its look could be exercised
 * without a real session, and then never was — which is why three rounds of
 * colour bugs on it were found by signing up rather than by looking. This is
 * the screen that should have existed.
 *
 * Delete alongside the other previews.
 */

const PLAYER: Player = {
  id: "preview",
  user_id: null,
  name: "",
  badge_no: "MN-4518",
  station: "PRECINCT 22",
  rank: "Rookie Detective",
  avatar_url: null,
  onboarded: false,
  current_session_id: null,
  created_at: "2026-09-05T00:00:00.000Z",
};

export default function BadgePreviewPage() {
  const [signed, setSigned] = useState(false);

  return (
    <main className="relative min-h-screen bg-[var(--th-night)] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-label)]">
          BADGE PREVIEW — NOBODY REAL
        </p>
        <p className="dossier-body mt-2 text-[var(--th-text-dim)]">
          Switch the case between the two worlds to see both. The card face
          stays light in either — it is a laminated credential, and the ink on
          it has to stay legible.
        </p>

        <div className="mt-8">
          <BadgeCard
            player={{ ...PLAYER, name: signed ? "A. MADAKATTE" : "" }}
            email="operative@example.com"
            onSign={async () => {
              setSigned(true);
              return null;
            }}
          />
        </div>

        {signed && (
          <button
            type="button"
            onClick={() => setSigned(false)}
            className="btn btn-ghost btn-sm mt-6"
          >
            RESET
          </button>
        )}
      </div>
    </main>
  );
}
