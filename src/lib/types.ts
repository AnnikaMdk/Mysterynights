export type Player = {
  id: string;
  user_id: string | null;
  name: string;
  avatar_url: string | null;
  created_at: string;
};

export type Folder = {
  id: string;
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

export type PlayerAccess = {
  player_id: string;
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
  player_id: string;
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
  player_id: string;
  pin_a_id: string;
  pin_b_id: string;
  created_at: string;
};
