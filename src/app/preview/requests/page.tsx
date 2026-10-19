"use client";

import { useState } from "react";
import RequestDesk from "@/components/requests/RequestDesk";
import type { RequestMenuRow } from "@/lib/types";

/**
 * The request desk, driven by a fixture.
 *
 * The real one needs a case, a seeded menu and schema-v29. This runs the same
 * component against four entries held in memory, so the screen can be looked
 * at and argued about before any of that exists. Asking answers it here too:
 * the entry moves down to the case file and leaves the dropdown, exactly as
 * it does at the table.
 *
 * Delete alongside the other previews once there is a real case to open.
 */

const MENU: (RequestMenuRow & { secret_granted: boolean; secret_response: string })[] = [
  {
    request_id: "r1",
    label: "Ask what Director Cole was suspended for",
    answered: false,
    granted: null,
    response: null,
    asked_at: null,
    secret_granted: true,
    secret_response:
      "Medical, to the investigation team.\n\n" +
      "Director E. Cole, suspended 10 December pending review. He was found " +
      "at his desk at 23:10 on the 9th and did not wake until the following " +
      "morning.\n\n" +
      "He failed the test. There was a sedative in his blood, at a level " +
      "consistent with onset around 21:30, and he holds no prescription for " +
      "it and never has.",
  },
  {
    request_id: "r2",
    label: "Ask the Directorate to name the President's successor",
    answered: false,
    granted: null,
    response: null,
    asked_at: null,
    secret_granted: false,
    secret_response:
      "Office of the Directorate.\n\n" +
      "The succession is not an investigative matter and will not be " +
      "discussed with an investigation team.\n\n" +
      "If there is a name, you are not cleared for it. If there is not, the " +
      "question answers itself.",
  },
  {
    request_id: "r3",
    label: "Request a search of the tactical armory",
    answered: false,
    granted: null,
    response: null,
    asked_at: null,
    secret_granted: false,
    secret_response:
      "Office of the Directorate.\n\n" +
      "Refused. The armory was audited on Monday and the count balanced.\n\n" +
      "A second search would be a statement about a serving Director, in " +
      "writing, with his name on it. Bring us something first.",
  },
  {
    request_id: "r4",
    label: "Ask for road or gate footage from the President's house",
    answered: false,
    granted: null,
    response: null,
    asked_at: null,
    secret_granted: false,
    secret_response:
      "Home Security.\n\n" +
      "There is none. That road carries four properties and no cameras, " +
      "which is why he bought on it.\n\n" +
      "The house protocol logs presence and nothing else.",
  },
];

export default function RequestsPreviewPage() {
  const [menu, setMenu] = useState(MENU);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false);
  const [justAnswered, setJustAnswered] = useState<string | null>(null);

  function submit() {
    const row = menu.find((m) => m.request_id === choice);
    if (!row) return;
    setBusy(true);
    // A beat of delay, because the real one is a round trip and the button
    // spends that time saying SENDING.
    window.setTimeout(() => {
      setMenu((rows) =>
        rows.map((m) =>
          m.request_id === row.request_id
            ? {
                ...m,
                answered: true,
                granted: m.secret_granted,
                response: m.secret_response,
                asked_at: new Date().toISOString(),
              }
            : m,
        ),
      );
      setJustAnswered(row.request_id);
      setChoice("");
      setBusy(false);
    }, 450);
  }

  return (
    <>
      <p className="bg-[var(--th-night)] px-4 pt-8 text-center font-mono text-[12px] tracking-[0.18em] text-[var(--th-text-faint)] sm:px-6">
        REQUEST DESK PREVIEW — NOT A REAL CASE
      </p>
      <RequestDesk
        menu={menu}
        choice={choice}
        onChoose={setChoice}
        onSubmit={submit}
        justAnswered={justAnswered}
        loaded
        busy={busy}
        error={null}
      />
    </>
  );
}
