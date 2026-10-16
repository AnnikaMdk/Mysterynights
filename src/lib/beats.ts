/**
 * Which slides this player has read.
 *
 * Kept in localStorage, not in the database: reading is a per-player act on a
 * per-player laptop, and a room of two should not have to agree about it.
 *
 * It lives here rather than inside StoryBeats because the desk needs the same
 * answer. A team is not supposed to read the files for an arc before they
 * have read the arc, so the desk hides what it holds while a slide is
 * waiting — and it can only know that by asking the same question the deck
 * asks, off the same key.
 */

export const seenKey = (playerId: string) => `mn.beats.seen.v1.${playerId}`;

export function readSeen(playerId: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(seenKey(playerId));
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

export function writeSeen(playerId: string, seen: Set<string>) {
  try {
    window.localStorage.setItem(seenKey(playerId), JSON.stringify([...seen]));
  } catch {
    /* private mode — a slide may push open twice, which is survivable */
  }
}

/** How many slides have landed for this room that this player has not read. */
export function countUnread(beatIds: string[], playerId: string): number {
  const seen = readSeen(playerId);
  return beatIds.filter((id) => !seen.has(id)).length;
}

/**
 * Fired when the deck marks a slide read, so anything else on the page can
 * recount without polling localStorage. The desk listens for it.
 */
export const BEATS_READ_EVENT = "mn:beats-read";

export function announceBeatsRead() {
  try {
    window.dispatchEvent(new Event(BEATS_READ_EVENT));
  } catch {
    /* nothing listening is fine */
  }
}
