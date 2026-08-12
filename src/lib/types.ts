export type Player = {
  id: string;
  user_id: string | null;
  name: string;
  avatar_url: string | null;
  current_session_id: string | null;
  /** Issued at signup, so the card is already filled in when they see it. */
  badge_no: string | null;
  station: string | null;
  rank: string;
  /** False until they've signed their card. */
  onboarded: boolean;
  created_at: string;
};

export type Storyline = {
  id: string;
  title: string;
  blurb: string | null;
  cover_image_url: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
};

/** A group playing one storyline. The session is also the board. */
export type Session = {
  id: string;
  storyline_id: string;
  name: string;
  join_code: string;
  status: "open" | "closed";
  created_by: string | null;
  created_at: string;
};

export type SessionMember = {
  session_id: string;
  player_id: string;
  joined_at: string;
};

export type Folder = {
  id: string;
  storyline_id: string | null;
  title: string;
  subject: string | null;
  kind: "person" | "topic";
  cover_label: string | null;
  sort_order: number;
  created_at: string;
};

export type FolderPage = {
  id: string;
  folder_id: string;
  page_order: number;
  heading: string | null;
  content: string | null;
  image_url: string | null;
  created_at: string;
};

export type SessionAccess = {
  session_id: string;
  folder_id: string;
  granted_at: string;
};

export type PinKind = "note" | "photo" | "clue";

/** Admin-authored clue. Players pin these; they don't create them. */
export type Evidence = {
  id: string;
  folder_id: string | null;
  title: string;
  body: string | null;
  image_url: string | null;
  kind: PinKind;
  sort_order: number;
  created_at: string;
};

export type Pin = {
  id: string;
  session_id: string;
  /** Kept for older rows; ownership now lives on the session. */
  player_id: string | null;
  created_by: string | null;
  evidence_id: string | null;
  x: number;
  y: number;
  label: string;
  body: string | null;
  image_url: string | null;
  kind: PinKind;
  created_at: string;
};

export type PinConnection = {
  id: string;
  session_id: string;
  player_id: string | null;
  created_by: string | null;
  pin_a_id: string;
  pin_b_id: string;
  created_at: string;
};

export type FloorPlan = {
  id: string;
  storyline_id: string | null;
  title: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  created_at: string;
};

/** What a player is allowed to see: the region, none of the answer. */
export type FloorPlanHotspotPublic = {
  id: string;
  floor_plan_id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  sort_order: number;
};

/** Admin-only. Never fetched by a player — see search_hotspot() instead. */
export type FloorPlanHotspot = FloorPlanHotspotPublic & {
  is_correct: boolean;
  response_text: string;
  created_at: string;
};

export type LockKind = "keypad" | "dial" | "text";

/** What a player is allowed to see: the puzzle, none of the answer. */
export type LockPublic = {
  id: string;
  storyline_id: string | null;
  title: string;
  prompt: string | null;
  image_url: string | null;
  kind: LockKind;
  code_length: number;
  max_attempts: number;
  sort_order: number;
};

/** Admin-only. Never fetched by a player — see try_lock() instead. */
export type Lock = LockPublic & {
  solution: string;
  case_sensitive: boolean;
  success_text: string;
  failure_text: string;
  hint_text: string | null;
  created_at: string;
};

export type PlayerLockProgress = {
  player_id: string;
  lock_id: string;
  attempts_used: number;
  extra_attempts: number;
  solved: boolean;
  solved_at: string | null;
  last_guess: string | null;
  updated_at: string;
};

/** What try_lock() hands back. */
export type LockAttemptResult = {
  correct: boolean;
  attempts_left: number;
  message: string;
  reward_text: string | null;
};

export type PlayerHotspotAttempt = {
  id: string;
  player_id: string;
  session_id: string | null;
  floor_plan_id: string;
  hotspot_id: string;
  was_correct: boolean;
  created_at: string;
};
