"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import RequestDesk from "@/components/requests/RequestDesk";
import { useBackTo } from "@/lib/backTo";
import type { RequestMenuRow, RequestResult } from "@/lib/types";
import { useFeatureGate } from "@/lib/caseSettings";

/**
 * The request desk.
 *
 * Everything a team may ask for is written in advance, so this page is a
 * dropdown and a button and nothing else. There is no free text on purpose:
 * a request is a thing the case either does or refuses, and both answers are
 * authored.
 *
 * What is NOT here is as deliberate. The page never learns whether an entry
 * will be granted — request_menu() hands over labels and keeps the answers
 * behind the function, so an unasked request looks identical to every other
 * unasked request however hard somebody reads the network tab.
 */
export default function RequestsPage() {
  // Back to the desk if this case does not have requests.
  useFeatureGate("requests");
  const { session, loading: sessionLoading } = useSession();
  // Back to the place on the map that holds the request desk, if one does.
  const back = useBackTo({ hosts: "requests" });

  const [menu, setMenu] = useState<RequestMenuRow[]>([]);
  const [choice, setChoice] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The request answered just now, so the case file can mark it. */
  const [justAnswered, setJustAnswered] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    const { data, error: menuError } = await supabase.rpc("request_menu");
    if (menuError) {
      setError(menuError.message);
    } else {
      setMenu((data ?? []) as RequestMenuRow[]);
      setError(null);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (sessionLoading || !session) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it only sets state once the answer is back
    void load();
  }, [session, sessionLoading, load]);

  async function submit() {
    if (!choice || busy) return;
    const asked = menu.find((m) => m.request_id === choice);
    if (
      asked &&
      !window.confirm(
        `Put this to the Agency?\n\n${asked.label}\n\n` +
          `An answer is final, and anything they agree to goes on your ` +
          `case file.`,
      )
    )
      return;

    setBusy(true);
    setJustAnswered(null);
    const { data, error: rpcError } = await supabase.rpc("submit_request", {
      p_request_id: choice,
    });
    setBusy(false);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    const row = (Array.isArray(data) ? data[0] : data) as RequestResult | null;

    // An interview the arc cannot pay for comes back ok:false, and it is not
    // written to the log. The desk says why, the name stays on the menu, and
    // the choice stays in the box so it is obvious nothing was spent.
    if (row && !row.ok) {
      setError(row.message);
      return;
    }

    if (row?.ok) setJustAnswered(choice);
    setChoice("");
    setError(null);
    await load();
  }

  return (
    <RequestDesk
      menu={menu}
      choice={choice}
      onChoose={setChoice}
      onSubmit={submit}
      justAnswered={justAnswered}
      // With no case there is nothing to wait for.
      loaded={loaded || (!sessionLoading && !session)}
      busy={busy}
      error={error}
      backHref={back.href}
      backLabel={back.place ? `‹ BACK TO ${back.place.toUpperCase()}` : undefined}
    />
  );
}
