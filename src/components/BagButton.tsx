"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import { useCaseSettings } from "@/lib/caseSettings";

type Kind = "folder" | "lock" | "device";

/** Something released to the team that can be carried. */
type Carryable = {
  kind: Kind;
  id: string;
  name: string;
  place_id: string | null;
};

const KIND_LABEL: Record<Kind, string> = { folder: "File", lock: "Locked", device: "Device" };
const HREF: Record<Kind, string> = { folder: "/folder", lock: "/lock", device: "/device" };

/**
 * The team's bag: a button, and the drawer it opens.
 *
 * It holds a few things the game manager has marked as carryable, so the
 * team can open them from any place on the map. Picking something up only
 * works where it is — `here` is the place this screen shows, `null` for the
 * desk, and leaving it out (the map) means there is nothing to pick up.
 * Putting something in the bag does not take it out of its place.
 *
 * It loads its own data so the desk, every place and the map can all carry
 * it without each passing the same lists down.
 */
export default function BagButton({
  here,
  className,
}: {
  here?: string | null;
  className?: string;
}) {
  const { player, session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [things, setThings] = useState<Carryable[]>([]);
  const [bag, setBag] = useState<{ kind: Kind; id: string }[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [available, setAvailable] = useState(true);
  // Off unless the game manager has given this case the bag.
  const caseSettings = useCaseSettings();
  const enabled = caseSettings.on("bag");
  const size = caseSettings.bag_size;

  const loadBag = useCallback(async (sessionId: string) => {
    const { data, error: e } = await supabase
      .from("session_bag")
      .select("item_kind, item_id")
      .eq("session_id", sessionId)
      .order("added_at");
    // No schema-v60 on this database: no bag at all.
    if (e) {
      setAvailable(false);
      return;
    }
    setBag(((data ?? []) as { item_kind: Kind; item_id: string }[]).map((r) => ({ kind: r.item_kind, id: r.item_id })));
  }, []);

  const loadThings = useCallback(async (sessionId: string, playerId: string) => {
    const pick = "id, title, place_id, carryable";
    const [fG, fP, lG, lP, dG] = await Promise.all([
      supabase.from("session_access").select(`x:folders(${pick})`).eq("session_id", sessionId),
      supabase.from("player_access").select(`x:folders(${pick})`).eq("player_id", playerId),
      supabase.from("session_lock_access").select(`x:locks_public(${pick})`).eq("session_id", sessionId),
      supabase.from("player_lock_access").select(`x:locks_public(${pick})`).eq("player_id", playerId),
      supabase.from("session_device_access").select("x:devices_public(id, label, place_id, carryable)").eq("session_id", sessionId),
    ]);

    const seen = new Map<string, Carryable>();
    const add = (kind: Kind, rows: unknown) => {
      for (const r of (rows ?? []) as {
        x: { id: string; title?: string; label?: string; place_id: string | null; carryable?: boolean } | null;
      }[]) {
        if (!r.x || !r.x.carryable) continue;
        seen.set(`${kind}:${r.x.id}`, {
          kind,
          id: r.x.id,
          name: r.x.title ?? r.x.label ?? "Untitled",
          place_id: r.x.place_id,
        });
      }
    };
    if (!fG.error) add("folder", fG.data);
    if (!fP.error) add("folder", fP.data);
    if (!lG.error) add("lock", lG.data);
    if (!lP.error) add("lock", lP.data);
    if (!dG.error) add("device", dG.data);
    setThings([...seen.values()]);
  }, []);

  useEffect(() => {
    if (!session || !player || !enabled) return;
    const sid = session.id;
    void Promise.resolve().then(() => loadBag(sid));
    const channel = supabase
      .channel(`bag:${sid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "session_bag", filter: `session_id=eq.${sid}` },
        () => void loadBag(sid),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, player, enabled, loadBag]);

  // What can be carried changes as things are released, so it is read again
  // every time the bag is opened rather than kept live.
  useEffect(() => {
    if (!open || !session || !player) return;
    const ids = [session.id, player.id] as const;
    void Promise.resolve().then(() => loadThings(...ids));
  }, [open, session, player, loadThings]);

  async function put(t: Carryable) {
    const key = `${t.kind}:${t.id}`;
    setBusyKey(key);
    setError(null);
    const { error: e } = await supabase.rpc("bag_put", { p_kind: t.kind, p_item_id: t.id });
    if (e) setError(e.message);
    else setBag((prev) => [...prev, { kind: t.kind, id: t.id }]);
    setBusyKey(null);
  }

  async function take(kind: Kind, id: string) {
    setBusyKey(`${kind}:${id}`);
    setError(null);
    const { error: e } = await supabase.rpc("bag_take", { p_kind: kind, p_item_id: id });
    if (e) setError(e.message);
    else setBag((prev) => prev.filter((b) => !(b.kind === kind && b.id === id)));
    setBusyKey(null);
  }

  if (!session || !available || !enabled) return null;

  const inBag = new Set(bag.map((b) => `${b.kind}:${b.id}`));
  const byKey = new Map(things.map((t) => [`${t.kind}:${t.id}`, t]));
  const full = bag.length >= size;
  // Only what is in this place can be picked up from here.
  const pickable =
    here === undefined
      ? []
      : things.filter((t) => (t.place_id ?? null) === here && !inBag.has(`${t.kind}:${t.id}`));
  // Coming back from something opened out of the bag lands here, not in the
  // place it was picked up from.
  const from = `?from=${encodeURIComponent(pathname ?? "/table")}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          className ??
          "rounded border border-[var(--th-line)] px-3 py-1.5 font-mono text-xs font-bold tracking-wider text-[var(--th-text-dim)] transition-all hover:border-[var(--th-accent)] hover:text-[var(--th-accent)]"
        }
      >
        BAG {bag.length}/{size}
      </button>

      {open && (
        <>
          <div
            aria-hidden
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[65] cursor-default bg-black/60"
          />
          <aside
            role="dialog"
            aria-label="Your bag"
            className="fixed inset-y-0 right-0 z-[66] flex w-full max-w-md flex-col border-l border-[var(--th-line)] bg-[var(--th-night-soft)] font-mono text-[var(--th-text)] shadow-[-20px_0_60px_rgba(0,0,0,.8)] animate-[riseIn_.3s_ease-out]"
          >
            <header className="flex items-center justify-between gap-3 border-b border-[var(--th-line)] px-5 py-4">
              <div>
                <p className="text-[12px] tracking-[0.12em] text-[var(--th-text-dim)]">
                  SHARED WITH YOUR TEAM · {bag.length} OF {size}
                </p>
                <h2 className="mt-0.5 text-lg font-bold tracking-[0.1em] text-[var(--th-text-bright)]">THE BAG</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="text-xl leading-none text-[var(--th-text-dim)] hover:text-[var(--th-accent)]"
              >
                ✕
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {error && (
                <p role="alert" className="mb-4 border border-[var(--th-danger)]/60 bg-[var(--th-danger)]/10 p-3 text-[13px] text-[var(--th-err)]">
                  {error}
                </p>
              )}

              <p className="text-[12px] font-bold tracking-[0.12em] text-[var(--th-accent)]">IN THE BAG</p>
              {bag.length === 0 ? (
                <p className="mt-2 text-[14px] text-[var(--th-text-dim)]">
                  The bag is empty. Things you put in it can be opened from any place.
                </p>
              ) : (
                <ul className="mt-2 grid gap-2">
                  {bag.map((b) => {
                    const key = `${b.kind}:${b.id}`;
                    const t = byKey.get(key);
                    return (
                      <li key={key} className="flex items-center gap-3 rounded border border-[var(--th-line)] bg-[var(--th-surface)] p-3">
                        <Link
                          href={`${HREF[b.kind]}/${b.id}${from}`}
                          onClick={() => setOpen(false)}
                          className="min-w-0 flex-1 hover:text-[var(--th-accent)]"
                        >
                          <span className="block text-[12px] text-[var(--th-text-faint)]">{KIND_LABEL[b.kind]}</span>
                          <span className="block truncate text-[15px] text-[var(--th-text-bright)]">
                            {t?.name ?? "…"}
                          </span>
                        </Link>
                        <button
                          type="button"
                          disabled={busyKey === key}
                          onClick={() => void take(b.kind, b.id)}
                          className="shrink-0 rounded border border-[var(--th-line)] px-2.5 py-1 text-[12px] font-bold tracking-wider text-[var(--th-text-dim)] transition hover:border-[var(--th-text-dim)] hover:text-[var(--th-text)] disabled:opacity-50"
                        >
                          TAKE OUT
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {here !== undefined && (
                <>
                  <p className="mt-8 text-[12px] font-bold tracking-[0.12em] text-[var(--th-accent)]">
                    THINGS HERE YOU CAN CARRY
                  </p>
                  {pickable.length === 0 ? (
                    <p className="mt-2 text-[14px] text-[var(--th-text-dim)]">
                      There is nothing here that you can carry.
                    </p>
                  ) : (
                    <ul className="mt-2 grid gap-2">
                      {pickable.map((t) => {
                        const key = `${t.kind}:${t.id}`;
                        return (
                          <li key={key} className="flex items-center gap-3 rounded border border-[var(--th-line)] p-3">
                            <span className="min-w-0 flex-1">
                              <span className="block text-[12px] text-[var(--th-text-faint)]">{KIND_LABEL[t.kind]}</span>
                              <span className="block truncate text-[15px] text-[var(--th-text-bright)]">{t.name}</span>
                            </span>
                            <button
                              type="button"
                              disabled={full || busyKey === key}
                              onClick={() => void put(t)}
                              className="shrink-0 rounded border border-[var(--th-accent)] px-2.5 py-1 text-[12px] font-bold tracking-wider text-[var(--th-accent)] transition hover:bg-[var(--th-accent)] hover:text-[var(--th-night)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              PUT IN BAG
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {full && pickable.length > 0 && (
                    <p className="mt-2 text-[13px] text-[var(--th-text-faint)]">
                      The bag is full. Take something out first.
                    </p>
                  )}
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </>
  );
}
