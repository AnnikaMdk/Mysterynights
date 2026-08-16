"use client";

import { useCallback, useSyncExternalStore } from "react";

export type NotebookPage = {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
};

const PREFIX = "mn.notebook.v1";
const EVENT = "mn:notebook-changed";
const OPEN_EVENT = "mn:notebook-open";

/**
 * Ask for the notepad from anywhere. A window event rather than context so
 * the object on the desk and the panel that opens don't have to be wired
 * together through every screen that renders one of them.
 */
export function openNotebook() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenNotebook(handler: () => void) {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}

/** Stable reference for the server snapshot — a new [] every call loops. */
const EMPTY: NotebookPage[] = [];

/**
 * Notes are kept per case. A leaf of working-out from one night surfacing in
 * the next one would be worse than useless — half of it would be right.
 */
export function notebookKey(sessionId: string | null) {
  return `${PREFIX}.${sessionId ?? "loose"}`;
}

// Same cached-snapshot trick as settings.ts, but keyed, because which
// notebook we're reading depends on which case you're on.
const cache = new Map<string, { raw: string | null; value: NotebookPage[] }>();

function snapshotFor(key: string): NotebookPage[] {
  const raw = window.localStorage.getItem(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value;

  let value: NotebookPage[] = EMPTY;
  try {
    const parsed = raw ? (JSON.parse(raw) as NotebookPage[]) : EMPTY;
    if (Array.isArray(parsed)) value = parsed;
  } catch {
    // Corrupt or hand-edited — start clean rather than throwing on a screen
    // somebody is in the middle of using.
    value = EMPTY;
  }
  cache.set(key, { raw, value });
  return value;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  // Fires when another tab writes, so two tabs on one case stay in step.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function blankPage(index: number): NotebookPage {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: index === 0 ? "Working" : `Leaf ${index + 1}`,
    body: "",
    updatedAt: Date.now(),
  };
}

/**
 * The notebook for one case, backed by this browser and nothing else. There
 * is no server side to this on purpose: it's a private scratchpad, not a
 * thing the table shares.
 */
export function useNotebook(sessionId: string | null) {
  const key = notebookKey(sessionId);

  const getSnapshot = useCallback(() => snapshotFor(key), [key]);
  const getServerSnapshot = useCallback(() => EMPTY, []);

  const pages = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const write = useCallback(
    (next: NotebookPage[]) => {
      window.localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );

  return { pages, write };
}
