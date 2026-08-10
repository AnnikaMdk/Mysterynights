"use client";

import type { Player } from "./types";

const KEY = "mn.player";

/**
 * v1 player identity: no auth, just the players row id kept in localStorage.
 * Swap this for real Supabase Auth when you harden things.
 */
export function getStoredPlayer(): Player | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Player;
    return parsed?.id ? parsed : null;
  } catch {
    return null;
  }
}

export function storePlayer(player: Player) {
  window.localStorage.setItem(KEY, JSON.stringify(player));
  window.dispatchEvent(new Event("mn:player-changed"));
}

export function clearPlayer() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("mn:player-changed"));
}
