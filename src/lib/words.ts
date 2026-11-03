"use client";

import { useTheme } from "@/components/ThemeProvider";
import { useCaseSettings } from "@/lib/caseSettings";

/**
 * The words on the screens every theme shares: the file page, the interview
 * list, the interview room, and the lock and file pieces on the desks.
 *
 * They were the CIA terminal's words everywhere, so a temple file said
 * "DOSSIER" and an Old India lock said "CIPHER". Now the terminal keeps its
 * own words and every other theme gets plain ones. A case's own look
 * (schema-v71) can replace any of them by key.
 *
 * Drafts, for Annika's approval: docs/architecture/09-theme-words.md.
 * An empty plain word hides the line it is on.
 */
const WORDS = {
  file_person:        { cia: "SUBJECT DOSSIER", plain: "SUBJECT FILE" },
  file_case:          { cia: "CASE DOSSIER", plain: "CASE FILE" },
  file_label:         { cia: "DOSSIER", plain: "FILE" },
  lock_word:          { cia: "CIPHER", plain: "A WORD" },
  seal_person:        { cia: "Classified", plain: "Private" },

  interviews_wing:    { cia: "INTERROGATION WING // DETENTION FACILITY", plain: "THE INTERVIEW ROOMS" },
  interviews_access:  { cia: "RESTRICTED ACCESS", plain: "BY PERMISSION ONLY" },
  interviews_kicker:  { cia: "AVAILABLE SUBJECTS // DIRECT TESTIMONY", plain: "THE PEOPLE IN THE CASE" },
  interviews_title:   { cia: "INTERVIEW DIRECTORY", plain: "INTERVIEWS" },
  interviews_intro:   { cia: "Select an operative or person of interest to proceed to their interrogation room.",
                        plain: "Choose a person to go to their interview room." },
  interviews_none_text: {
    cia: "The lead investigator or story directives have not cleared any persons of interest for questioning yet. As suspects and witnesses are identified, their rooms will appear in this roster.",
    plain: "Nobody can be interviewed yet. When someone can, their room will show here.",
  },
  interviews_back:    { cia: "RETURN TO INVESTIGATION DESK ›", plain: "BACK TO YOUR DESK ›" },
  interviews_cleared: { cia: "CLEARED", plain: "ALLOWED" },
  interviews_log:     { cia: "DETENTION LOG // 0x00", plain: "THE WAITING ROOM" },
  interviews_empty:   { cia: "STATUS: EMPTY", plain: "NOBODY YET" },
  interviews_none:    { cia: "NO SUBJECTS CURRENTLY RELEASED FOR INTERVIEW", plain: "NOBODY IS READY TO BE INTERVIEWED YET" },
  interview_open:     { cia: "INTERVIEW CLEARED", plain: "READY TO TALK" },
  interview_stage:    { cia: "STAGE: ADMISSIBLE", plain: "ON THE RECORD" },
  interviews_footer:  { cia: "MYSTERY NIGHTS DETENTION FACILITY // RECORDING SYSTEM ACTIVE", plain: "EVERYTHING SAID HERE IS WRITTEN DOWN" },
  interviews_law:     { cia: "EVIDENCE ADMISSIBLE UNDER MARTIAL JURISDICTION", plain: "" },

  room_live:          { cia: "REC · LIVE CHAMBER", plain: "IN THE ROOM" },
  room_fault:         { cia: "AUDIO WIRE INTERCEPTION FAULT:", plain: "THAT DID NOT GO THROUGH:" },
  room_record:        { cia: "TESTIMONY RECORD", plain: "WHAT THEY HAVE SAID" },
  room_asked:         { cia: "STATEMENT ON FILE", plain: "ALREADY ASKED" },
  room_waiting:       { cia: "SUBJECT UNDER OATH", plain: "NOT ASKED YET" },
} as const;

export type WordKey = keyof typeof WORDS;

/**
 * The word for this theme. `w("file_label")` is "DOSSIER" on the terminal and
 * "FILE" everywhere else, unless the case's look says otherwise.
 */
export function useWords() {
  const { theme } = useTheme();
  const { look } = useCaseSettings();
  return (key: WordKey): string =>
    look?.words?.[key] ?? (theme === "cyber_cia" ? WORDS[key].cia : WORDS[key].plain);
}
