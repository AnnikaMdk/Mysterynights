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
