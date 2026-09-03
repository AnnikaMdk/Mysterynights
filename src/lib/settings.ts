"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Theme } from "@/lib/theme";

export type Settings = {
  /** Vanta fog on the start screen. */
  fog: boolean;
  /** Film-grain overlay across the game screens. */
  grain: boolean;
  /** Page-turn animation in the dossier viewer. */
  pageFlip: boolean;
  /** Fog wipe when moving between screens. */
  transitions: boolean;
  /** Background music. */
  music: boolean;
  /** One-shot sounds, like the page turn. */
  sfx: boolean;
  /** Music volume, 0 to 1. */
  volume: number;
  /**
   * An explicit choice of visual world, which beats whatever the case asks
   * for. null means "follow the case" — the normal state, and the reason this
   * is nullable rather than defaulting to a theme: a default here would mean
   * every browser silently overrides every storyline.
   */
  theme: Theme | null;
};

const KEY = "mn.settings";
const EVENT = "mn:settings-changed";

export const DEFAULT_SETTINGS: Settings = {
  fog: true,
  grain: true,
  pageFlip: true,
  transitions: true,
  // Off by default. Sound that starts on its own is worse than sound you
  // asked for, and browsers block it before a click anyway.
  music: false,
  // On by default: unlike music, these only ever fire in response to
  // something you just did.
  sfx: true,
  volume: 0.4,
  // Follow the case. See supabase/schema-v13.sql for why that is the default.
  theme: null,
};

// Cached so getSnapshot returns a stable reference between renders —
// useSyncExternalStore loops forever otherwise.
let cachedRaw: string | null = null;
let cached: Settings = DEFAULT_SETTINGS;

function getSnapshot(): Settings {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = raw
        ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) }
        : DEFAULT_SETTINGS;
    } catch {
      cached = DEFAULT_SETTINGS;
    }
  }
  return cached;
}

function getServerSnapshot(): Settings {
  return DEFAULT_SETTINGS;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** localStorage-backed settings, kept in sync across components and tabs. */
export function useSettings() {
  const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const update = useCallback((patch: Partial<Settings>) => {
    const next = { ...getSnapshot(), ...patch };
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { settings, update };
}
