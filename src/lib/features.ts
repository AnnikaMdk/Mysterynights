/**
 * Every tool a player can be given, and whether a case has it unless the
 * game manager says otherwise.
 *
 * A case stores only the switches the game manager has changed, in
 * storylines.features (schema-v62). Anything not stored there takes the
 * default below. So adding a tool is one line here and nothing in the
 * database: write the line, gate its button and its page with it, and it
 * appears in the Control Room with its default.
 */
export const FEATURES = [
  {
    key: "map",
    label: "The map",
    help: "Places to go. When it is off, everything is on the desk and places are ignored.",
    default: true,
  },
  {
    key: "evidence",
    label: "The evidence drawer",
    help: "The clues released to the players, on their desk.",
    default: true,
  },
  {
    key: "interviews",
    label: "The interview rooms",
    help: "Questioning the people in the case.",
    default: true,
  },
  {
    key: "requests",
    label: "The request desk",
    help: "Asking the Agency for files, searches and interviews.",
    default: true,
  },
  {
    key: "standings",
    label: "The standings",
    help: "Every team's score, updated while the hall plays.",
    default: true,
  },
  {
    key: "bag",
    label: "The bag",
    help: "Carry a few things out of a place and open them anywhere, even after the place closes.",
    default: false,
  },
  {
    key: "pinboard",
    label: "The pinboard",
    help: "A shared board with pins and thread. Heavy on the live connection: try it with a full room first.",
    default: false,
  },
] as const;

export type FeatureKey = (typeof FEATURES)[number]["key"];

/** The switches a case has stored; anything missing takes its default. */
export type FeatureMap = Partial<Record<FeatureKey, boolean>>;

export function isOn(stored: FeatureMap | null | undefined, key: FeatureKey): boolean {
  const value = stored?.[key];
  if (typeof value === "boolean") return value;
  return FEATURES.find((f) => f.key === key)!.default;
}
