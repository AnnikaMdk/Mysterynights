# Theme words, for your approval

The CIA terminal's words were on every theme's screens: "DOSSIER" on the
files, "CIPHER" on the locks, a whole detention facility in the interview
rooms. Now the CIA terminal keeps its own words, and noir, Old India and
Modern India get plain ones.

Every plain word is a draft. Reply with a number and your version, or "ok".
They live in one file, `src/lib/words.ts`. A case's own look can still
replace any of them.

An empty plain word hides its line (number 20).

| # | Where | CIA terminal (unchanged) | Every other theme (draft) |
|---|---|---|---|
| 1 | A person's file | SUBJECT DOSSIER | SUBJECT FILE |
| 2 | Any other file | CASE DOSSIER | CASE FILE |
| 3 | Person card on the interview list | DOSSIER | FILE |
| 4 | A lock whose answer is a word | CIPHER | A WORD |
| 5 | Seal on a person's file (temple desk) | Classified | Private |
| 6 | Interview list, top line | INTERROGATION WING // DETENTION FACILITY | THE INTERVIEW ROOMS |
| 7 | Interview list, top line | RESTRICTED ACCESS | BY PERMISSION ONLY |
| 8 | Interview list, above the title | AVAILABLE SUBJECTS // DIRECT TESTIMONY | THE PEOPLE IN THE CASE |
| 9 | Interview list, title | INTERVIEW DIRECTORY | INTERVIEWS |
| 10 | Interview list, under the title | Select an operative or person of interest to proceed to their interrogation room. | Choose a person to go to their interview room. |
| 11 | Interview list, the count | CLEARED: | ALLOWED: |
| 12 | Interview list, nobody yet | DETENTION LOG // 0x00 | THE WAITING ROOM |
| 13 | Interview list, nobody yet | STATUS: EMPTY | NOBODY YET |
| 14 | Interview list, nobody yet | NO SUBJECTS CURRENTLY RELEASED FOR INTERVIEW | NOBODY IS READY TO BE INTERVIEWED YET |
| 15 | Interview list, nobody yet | The lead investigator or story directives have not cleared any persons of interest for questioning yet. As suspects and witnesses are identified, their rooms will appear in this roster. | Nobody can be interviewed yet. When someone can, their room will show here. |
| 16 | Interview list, the button back | RETURN TO INVESTIGATION DESK › | BACK TO YOUR DESK › |
| 17 | Person card, can be interviewed | INTERVIEW CLEARED | READY TO TALK |
| 18 | Person card, foot | STAGE: ADMISSIBLE | ON THE RECORD |
| 19 | Interview list, bottom | MYSTERY NIGHTS DETENTION FACILITY // RECORDING SYSTEM ACTIVE | EVERYTHING SAID HERE IS WRITTEN DOWN |
| 20 | Interview list, bottom | EVIDENCE ADMISSIBLE UNDER MARTIAL JURISDICTION | *(hidden)* |
| 21 | Interview room, top | REC · LIVE CHAMBER | IN THE ROOM |
| 22 | Interview room, when a question fails | AUDIO WIRE INTERCEPTION FAULT: | THAT DID NOT GO THROUGH: |
| 23 | Interview room, the questions box | TESTIMONY RECORD | WHAT THEY HAVE SAID |
| 24 | A question already asked | STATEMENT ON FILE | ALREADY ASKED |
| 25 | A question not asked yet | SUBJECT UNDER OATH | NOT ASKED YET |

## Not changed

- The CIA desk, slides and front door have their own components, and keep
  their words.
- Words that fit every theme stay as they are: FILE IT, CASE CLOSED,
  PIN IT, OPEN IT, ASK FOR AN ANALYST.
- Old India and Modern India get the same plain words. If you want them
  to differ ("THE TEMPLE COURT", "THE CITY STATION"), say which numbers,
  and each theme gets its own column.
