"use client";

import { useCallback, useEffect, useState } from "react";

export type Settings = {
  /** Vanta fog on the start screen. */
  fog: boolean;
  /** Film-grain overlay across the game screens. */
  grain: boolean;
  /** Show the folder-flip page-turn animation. */
  pageFlip: boolean;
};

const KEY = "mn.settings";
const EVENT = "mn:settings-changed";

export const DEFAULT_SETTINGS: Settings = {
  fog: true,
  grain: true,
  pageFlip: true,
};

function read(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** localStorage-backed settings, kept in sync across components and tabs. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(read());
    const sync = () => setSettings(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    const next = { ...read(), ...patch };
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { settings, update };
}
