"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import type { RequestMenuRow, RequestResult } from "@/lib/types";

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
  const { session, loading: sessionLoading } = useSession();

  const [menu, setMenu] = useState<RequestMenuRow[]>([]);
  const [choice, setChoice] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The answer to the request just made, shown until the next one. */
  const [reply, setReply] = useState<RequestResult | null>(null);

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
    if (sessionLoading) return;
    if (!session) {
      setLoaded(true);
      return;
    }
    void load();
  }, [session, sessionLoading, load]);

  async function submit() {
    if (!choice || busy) return;
    const asked = menu.find((m) => m.request_id === choice);
    if (
      asked &&
      !window.confirm(
        `Put this to the Agency?\n\n${asked.label}\n\n` +
          `It goes on your case file either way.`,
      )
    )
      return;

    setBusy(true);
    setReply(null);
    const { data, error: rpcError } = await supabase.rpc("submit_request", {
      p_request_id: choice,
    });
    setBusy(false);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    const row = (Array.isArray(data) ? data[0] : data) as RequestResult | null;
    if (row) setReply(row);
    setChoice("");
    setError(null);
    await load();
  }

  const answered = menu.filter((m) => m.answered);
  const open = menu.filter((m) => !m.answered);

  return (
    <main className="min-h-screen bg-[var(--th-night)] px-4 py-10 text-[var(--th-text)] sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href="/table"
          className="font-mono text-[10px] tracking-[0.2em] text-[var(--th-text-dim)] transition hover:text-[var(--th-accent)]"
        >
          ‹ BACK TO THE DESK
        </Link>

        <header className="mt-6 border-b border-[var(--th-line)] pb-5">
          <p className="font-mono text-[10px] tracking-[0.28em] text-[var(--th-accent)]">
            AGENCY · INTERNAL
          </p>
          <h1 className="mt-1 font-mono text-2xl font-extrabold tracking-[0.16em] text-[var(--th-text-bright)] sm:text-3xl">
            REQUEST DESK
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--th-text-dim)]">
            The Agency will consider a request from the investigation team.
            Choose one from the list. You will be told whether it has been
            approved, and a refusal is final.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded border border-[var(--th-danger)] bg-[var(--th-glow-danger)] p-4 font-mono text-xs text-[var(--th-danger)]"
          >
            {error}
          </div>
        )}

        {/* The desk itself */}
        <section className="mt-7 rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-5">
          <label
            htmlFor="request"
            className="font-mono text-[10px] tracking-[0.22em] text-[var(--th-text-dim)]"
          >
            SUBMIT A REQUEST
          </label>

          <select
            id="request"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
            disabled={busy || open.length === 0}
            className="mt-2 w-full rounded border border-[var(--th-line)] bg-[var(--th-night)] px-3 py-2.5 text-sm text-[var(--th-text)] outline-none transition focus:border-[var(--th-accent)] disabled:opacity-50"
          >
            <option value="">
              {open.length === 0
                ? "Nothing further can be requested at this stage."
                : "Select a request…"}
            </option>
            {open.map((m) => (
              <option key={m.request_id} value={m.request_id}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={submit}
            disabled={!choice || busy}
            className="mt-4 rounded border border-[var(--th-accent)] bg-[var(--th-glow)] px-5 py-2 font-mono text-xs font-bold tracking-[0.16em] text-[var(--th-accent)] transition hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "SENDING…" : "SEND TO THE DESK ›"}
          </button>
        </section>

        {/* The answer to the one just sent */}
        {reply && (
          <section
            className={`mt-6 border-l-2 bg-[var(--th-surface)] p-5 ${
              reply.granted
                ? "border-[var(--th-accent)]"
                : "border-[var(--th-danger)]"
            }`}
          >
            <p
              className={`font-mono text-[10px] tracking-[0.28em] ${
                reply.granted
                  ? "text-[var(--th-accent)]"
                  : "text-[var(--th-danger)]"
              }`}
            >
              {reply.granted ? "APPROVED" : "DENIED"}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--th-text)]">
              {reply.message}
            </p>
          </section>
        )}

        {/* Everything this team has already put in */}
        {answered.length > 0 && (
          <section className="mt-9">
            <h2 className="font-mono text-[10px] tracking-[0.22em] text-[var(--th-text-dim)]">
              ON YOUR CASE FILE
            </h2>
            <ul className="mt-3 space-y-3">
              {answered.map((m) => (
                <li
                  key={m.request_id}
                  className="rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--th-text-bright)]">
                      {m.label}
                    </p>
                    <span
                      className={`font-mono text-[10px] tracking-[0.2em] ${
                        m.granted
                          ? "text-[var(--th-accent)]"
                          : "text-[var(--th-danger)]"
                      }`}
                    >
                      {m.granted ? "APPROVED" : "DENIED"}
                    </span>
                  </div>
                  {m.response && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--th-text-dim)]">
                      {m.response}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {loaded && menu.length === 0 && !error && (
          <p className="mt-8 font-mono text-xs leading-relaxed tracking-[0.12em] text-[var(--th-text-faint)]">
            THE DESK IS NOT TAKING REQUESTS ON THIS CASE YET.
          </p>
        )}
      </div>
    </main>
  );
}
