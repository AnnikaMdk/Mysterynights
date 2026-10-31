import type { AccusationStage, DeskItem, Place, Player, Session } from "@/lib/types";

/**
 * Everything a desk needs to draw itself.
 *
 * Both desks — the 1947 table and the CIA terminal — take exactly this, and
 * neither queries anything. src/app/table/page.tsx owns the loading, the
 * Realtime subscriptions and the two-source merge of what has been released,
 * and hands the result to whichever world the case is being played in.
 *
 * Keeping the shape in one place is the point: a desk that reached for its
 * own data would be a second copy of the rules about who may see what.
 */
export type DeskProps = {
  player: Player | null;
  session: Session | null;
  items: DeskItem[];
  /** Lock ids this player has already opened. */
  solvedLocks: Set<string>;
  /** Device ids this player has signed in to. */
  openedDevices: Set<string>;
  /** Ids that landed just now over Realtime, for an arrival cue. */
  justArrived: Set<string>;
  /**
   * Slides this room has had that this player has not read yet.
   *
   * While it is above zero the desk holds everything back: the files for an
   * arc are not supposed to be readable before the arc is.
   */
  briefingUnread: number;
  stage: AccusationStage;
  /** Whether this player has filed their accusation. */
  filed: boolean;
  /** Names still to file, shown while the call is open. */
  waitingOn: string[];
  /** Realtime is connected. */
  live: boolean;
  busy: boolean;
  error: string | null;
  isAdmin: boolean;
  /** The film-grain setting, from the field kit. */
  grain: boolean;
  /** The place being shown, or null when this is the desk itself. */
  place: Place | null;
  /** The case has a map, so the screen offers a way to it. */
  hasMap: boolean;
  /** Whether the interview room and request desk buttons belong here. */
  showInterviews: boolean;
  showRequests: boolean;
  /** The evidence drawer and the standings, each switched per case. */
  showEvidence: boolean;
  showStandings: boolean;
};
