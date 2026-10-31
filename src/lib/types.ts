import type { Theme } from "@/lib/theme";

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
  /** Which visual world the case is played in. See supabase/schema-v13.sql. */
  theme: Theme;
  /** The picture the case's places are pinned on. See schema-v59.sql. */
  map_image_url?: string | null;
  /** How many things the team bag holds. See schema-v60.sql. */
  bag_size?: number;
  /** Tools switched on or off for this case. See src/lib/features.ts. */
  features?: Partial<Record<string, boolean>>;
  created_at: string;
};

/**
 * A place on the case's map — the Agency, a house, a cabin.
 *
 * Files, floor plans, locks and devices can be put in one with their
 * `place_id`; anything without one stays on the desk. A place can also be
 * where the interview rooms or the request desk are. See schema-v59.sql.
 */
export type Place = {
  id: string;
  storyline_id: string | null;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  /** The pin, in percent across and down the map picture. */
  x: number;
  y: number;
  has_interviews: boolean;
  has_requests: boolean;
  /** The slide after which this place is shut. See schema-v61.sql. */
  closes_after_beat_id?: string | null;
  sort_order: number;
  created_at: string;
};

/**
 * How far through the ending a case is. The manager moves it by hand.
 *
 * `revealed` shows everyone's accusation at once and says nothing about who
 * is right — the last lock is the ending, not this. `settled` is pressed
 * afterwards, and is the only stage at which the app names anybody.
 */
export type AccusationStage = "closed" | "open" | "revealed" | "settled";

/** A group playing one storyline. The session is also the board. */
export type Session = {
  id: string;
  storyline_id: string;
  name: string;
  join_code: string;
  /** See supabase/schema-v17.sql. waiting and paused both hold the room. */
  status: "waiting" | "open" | "paused" | "closed";
  accusation_stage: AccusationStage;
  /** The case releases its own beats and needs no game manager. */
  auto_run: boolean;
  /**
   * Whether this room may see the prepared interview questions.
   *
   * Off by default: they type what they want to ask and the matcher
   * answers. The manager turns it on for a team getting nothing out of
   * somebody. Enforced in the policy, not here — schema-v48.
   */
  show_interview_questions: boolean;
  /**
   * How many times the manager has pressed RUN NEXT. A 'ready' beat fires on
   * the room's hands, or on a banked press for a stuck room — schema-v36.
   */
  beats_released: number;
  created_by: string | null;
  created_at: string;
};

/** What makes a beat land. See supabase/schema-v9.sql. */
export type BeatTrigger =
  | "start"
  | "elapsed"
  | "lock_solved"
  | "accusation_revealed"
  // Added to the database by schema-v10 and never added here, so any code
  // reading a 'ready' beat's trigger_kind was being told a value it had been
  // promised could not exist. Since schema-v36: the whole room pressing
  // READY, or the manager pressing RUN NEXT for a stuck room.
  | "ready";

/**
 * One moment in a self-running night: some words to read, and the things that
 * arrive with them. What a beat releases is deliberately not readable by a
 * player — they find out by seeing it land on the desk.
 */
export type StorylineBeat = {
  id: string;
  storyline_id: string;
  sort_order: number;
  title: string;
  narration: string;
  trigger_kind: BeatTrigger;
  trigger_minutes: number | null;
  trigger_lock_id: string | null;
  opens_accusation: boolean;
  supersedes_beat_id: string | null;
  created_at: string;
};

/** A beat that has actually happened, to one case. */
export type SessionBeat = {
  session_id: string;
  beat_id: string;
  fired_at: string;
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
  /** Offered as a name on the accusation form. Not every person folder is. */
  is_suspect: boolean;
  /** The room this person is interviewed in. Null means no interview. */
  interview_room_url: string | null;
  /** Them, cut out, to stand beside their answer. */
  interview_figure_url: string | null;
  /** What the room says before the first question. */
  interview_intro: string | null;
  /**
   * Interviews in one group share a quota — "two of these four". Null means
   * no limit. Ignored since schema-v28: a team now gets one interview per
   * arc, whoever they are.
   */
  interview_group: string | null;
  /** Shown in place of the interview once the round has turned. */
  interview_summary: string | null;
  /** Which place on the map it is in. Null or missing means the desk. */
  place_id?: string | null;
  /** Can go in the team bag. See schema-v60.sql. */
  carryable?: boolean;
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
  place_id?: string | null;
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
  place_id?: string | null;
  carryable?: boolean;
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

/** One name and one reason. One per player, per case. */
export type Accusation = {
  id: string;
  session_id: string;
  player_id: string;
  /** Null when they typed a name instead of picking one, which is allowed. */
  suspect_folder_id: string | null;
  suspect_name: string;
  reason: string;
  /**
   * Written by settle_case() and nothing else. Null means either "not settled
   * yet" or "no answer on file" — the screen says nothing in both cases.
   */
  was_correct: boolean | null;
  created_at: string;
  updated_at: string;
};

/** Admin-only. Never fetched by a player — see session_verdict instead. */
export type StorylineSolution = {
  storyline_id: string;
  culprit_folder_id: string | null;
  closing_text: string | null;
  updated_at: string;
};

/** Readable only once the case is settled. Enforced by the view, not here. */
export type SessionVerdict = {
  session_id: string;
  culprit_folder_id: string | null;
  culprit_name: string | null;
  culprit_subject: string | null;
  closing_text: string | null;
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

/**
 * One thing lying on the desk. Folders, scenes and locks reach a player
 * through separate tables and separate grants, but they land on the same
 * surface and sort into one order — so the desk carries them as a union
 * rather than as three lists.
 *
 * It lives here rather than beside the table screen because both desks (the
 * 1947 one and the CIA terminal) are handed the same array, and two copies of
 * this type would be free to drift apart.
 */
export type DeskItem =
  | { kind: "folder"; sortOrder: number; data: Folder }
  | { kind: "floorplan"; sortOrder: number; data: FloorPlan }
  | { kind: "lock"; sortOrder: number; data: LockPublic }
  | { kind: "device"; sortOrder: number; data: DevicePublic };

/**
 * One prepared question, and what they say back.
 *
 * The answer travels to the browser with the question, unlike a lock's
 * solution or the culprit. That is on purpose: the player is going to read
 * every answer eventually, so there is nothing here to keep from them. What
 * the policy does enforce is release — you only see the questions for a
 * folder your case has been given. See supabase/schema-v16.sql.
 */
export type InterviewQuestion = {
  id: string;
  folder_id: string;
  sort_order: number;
  question: string;
  answer: string;
  /** No longer shown. See InterviewQuestion.tell. */
  tell: string | null;
  /** The person after this line is put to them. Falls back to the question. */
  figure_url: string | null;
  created_at: string;
};

/**
 * One room's standing, as returned by the leaderboard() function.
 *
 * Everything here is a count or a name. There is deliberately no player, no
 * lock, no hotspot and no suspect in this shape — the function is a hole cut
 * in the isolation between rooms, and it is cut exactly this big. See
 * supabase/schema-v18.sql.
 */
export type LeaderboardRow = {
  session_id: string;
  room: string;
  locks_opened: number;
  scenes_found: number;
  /** Only ever above zero once the manager has settled the case. */
  named_right: number;
  adjustment: number;
  score: number;
  is_mine: boolean;
};

/**
 * One of the three things a player can say back, and what it gets them.
 *
 * None is correct and none is scored: the interview is for reading people,
 * not for guessing which button the author preferred. All three stay
 * available, so nothing in a case can be permanently missed by choosing
 * badly. See supabase/schema-v23.sql.
 */
export type InterviewReply = {
  id: string;
  question_id: string;
  sort_order: number;
  /** What the player says. A line of dialogue, not a paragraph. */
  reply: string;
  /** What they say back to that particular line. */
  response: string;
  /** No longer shown. See InterviewQuestion.tell. */
  tell: string | null;
  /** The person after this line is put to them. Falls back to the question. */
  figure_url: string | null;
  created_at: string;
};

/**
 * A device is evidence you operate rather than look at.
 *
 * Everything below arrives as one JSON payload from open_device(); none of
 * these tables has a player select policy of its own. A locked laptop comes
 * back with `locked: true` and no `emails` or `files` keys at all — the
 * contents are absent from the payload rather than hidden inside it, which
 * is the whole point. See supabase/schema-v25.sql.
 */
export type DeviceKind = "phone" | "laptop";

export type DeviceMessage = {
  id: string;
  /** True when they sent it: left and grey. False is the owner: right, lit. */
  is_them: boolean;
  body: string;
  sent_label: string | null;
};

export type DeviceThread = {
  id: string;
  contact_name: string;
  contact_meta: string | null;
  sort_order: number;
  messages: DeviceMessage[];
};

export type DeviceCall = {
  id: string;
  contact_name: string;
  contact_meta: string | null;
  direction: "in" | "out" | "missed";
  duration_label: string | null;
  called_label: string | null;
};

/** A note somebody keeps on their phone. See supabase/schema-v27.sql. */
export type DeviceNote = {
  id: string;
  title: string;
  /**
   * Null while the note is locked. open_device() leaves the column out
   * rather than sending the words and hiding them - see schema-v42.sql.
   */
  body: string | null;
  edited_label: string | null;
  locked?: boolean;
  lock_hint?: string | null;
};

export type DeviceEmail = {
  id: string;
  from_name: string;
  from_addr: string | null;
  to_addr: string | null;
  subject: string;
  body: string | null;
  sent_label: string | null;
  unread: boolean;
};

export type DeviceFile = {
  id: string;
  folder: string;
  name: string;
  kind: "doc" | "image" | "sheet";
  body: string | null;
  image_url: string | null;
  size_label: string | null;
};

/** The payload open_device() returns. Contents are absent while locked. */
export type DevicePayload = {
  id: string;
  kind: DeviceKind;
  label: string;
  owner_name: string | null;
  lock_hint: string | null;
  /**
   * A second hint. open_device() withholds it until a player is within two
   * attempts of the limit, so it is absent from the payload rather than
   * hidden inside it — same rule as the password.
   */
  late_hint?: string | null;
  locked: boolean;
  attempts_left: number;
  success_text: string | null;
  threads?: DeviceThread[];
  calls?: DeviceCall[];
  notes?: DeviceNote[];
  emails?: DeviceEmail[];
  files?: DeviceFile[];
};

/** What a player may read about a device directly: that it exists. */
export type DevicePublic = {
  id: string;
  storyline_id: string | null;
  kind: DeviceKind;
  label: string;
  owner_name: string | null;
  lock_hint: string | null;
  is_locked: boolean;
  max_attempts: number;
  sort_order: number;
  created_at: string;
  place_id?: string | null;
  carryable?: boolean;
};

/**
 * One row of interview_roster(): who this team can go and talk to.
 *
 * `open` is the person they are questioning in the round the case is in now.
 * `closed` is somebody they used in an earlier round — the questions are
 * gone and only the summary is left. See supabase/schema-v28.sql.
 */
export type InterviewState = "open" | "closed" | "available" | "unavailable";

export type InterviewRosterRow = {
  folder_id: string;
  state: InterviewState;
  /** The round they were picked in, when they were. */
  round: number | null;
  /** Picks the team has left in the round it is in now. */
  picks_left: number;
  /** Only ever set on a closed one. */
  summary: string | null;
};

/**
 * What ask_interview() says back when a player types a question.
 *
 * `matched` false means nobody wrote an answer to that, and `answer` is this
 * person's own refusal. Nothing is ever generated: see schema-v43.sql.
 */
export type AskResult = {
  matched: boolean;
  question_id: string | null;
  question: string | null;
  answer: string;
  tell: string | null;
  score: number;
  /**
   * What they could say next — the follow-up lines written under whichever
   * question this landed on, WITHOUT their answers. Answers are earned by
   * asking. Only sent when the game manager has switched the prepared
   * questions on for this room; otherwise always empty. See schema-v55.sql.
   */
  replies?: { id: string; reply: string }[];
};

/**
 * One line of request_menu(): something this team may ask the Agency for.
 *
 * `label` is all a team gets until they ask. Whether a request is granted,
 * and what comes back, lives in a table with no player SELECT policy — so an
 * unanswered row carries nulls rather than a hidden answer. See
 * supabase/schema-v29.sql.
 */
export type RequestMenuRow = {
  request_id: string;
  label: string;
  answered: boolean;
  granted: boolean | null;
  response: string | null;
  asked_at: string | null;
};

/** What submit_request() says back. */
export type RequestResult = {
  ok: boolean;
  granted: boolean;
  message: string;
};
