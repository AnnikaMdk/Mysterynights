# Interviews that open up

The plan for the interview changes *Platform 9* needs.
Written 6 November 2026. **Built the same day** in schema-v76.sql, with
`scripts/db/interviews-test.mjs`. Not built yet: §4.5 (the Story Builder's
fields). §4.6 is `supabase/build-case-03-seed.py`, which reads the pack's
markdown rather than `interview_kb.json`.

---

## 1. What the story asks for

Its interview knowledge base (`interview_kb.json`, 13 people, 112 answers)
works in a way the interview room doesn't yet support:

1. **An answer waits for evidence.** Deepak only admits the 18:40 call once
   the team holds Arun's phone (E06). Rao only names Menon once they hold
   E21 and E22. Before that, the same question gets the cover story.
2. **An answer can hand something over.** Rekha gives the key (E12). Sunita
   gives her laptop (E17) and her statement (E18). Ramulu gives the phone.
   Anjali gives the photos (E22).
3. **An answer can wait for another answer.** Ramulu only talks about the
   drain after he has told you about the policeman (`asked:ram_police`).
4. **The truthful answer beats the cover story.** Once it is open, the gated
   answer wins over the one that matched before (`priority`).
5. **Several "I don't know" lines,** taken in turn.
6. **Every answer a team gets is logged,** so the manager can see who is
   stuck.

## 2. What the room does today

`ask_interview()` (schema-v58) matches a typed question against the
**written questions** for that person: shared words (with synonyms and
near-spellings), then how alike the sentences are. Follow-ups open once
their question has been answered. "Held" questions have to be aimed at.
Each person has one refusal line and one "already told you" line.

Every answer is the same all night. Nothing is released by an interview.
No rule can hear one.

## 3. The idea: an answer is a small rule

The rules engine (schema-v68) already has the parts:

- **Conditions:** `item_released`, `slide_shown`, `flag`, `lock_solved`,
  and `all` / `any` / `not` to combine them.
- **Actions:** `release` (items), `set_flag`, `emit` (an event), and the
  rest.

So each written question gets an optional **condition** (when it can be
answered) and optional **actions** (what answering it does), in the same
format a rule uses. Nothing new is invented, and the Story Builder can
reuse the rule editor's pickers.

| Story's term | In the app |
|---|---|
| `needs: ["E06"]` | condition `{"item_released": <E06's id>}` |
| `needs: ["E21", "E20"]` | `{"all": [{"item_released": …}, {"item_released": …}]}` |
| `needs: ["ACT3"]` | `{"flag": {"key": "act3"}}`, set by slide 18's rule. Or `{"slide_shown": <slide 18>}`. |
| `needs: ["asked:ram_police"]` | **new** condition `{"asked": <question id>}`: anyone in the team has had that answer |
| `releases: ["E12"]` | actions `[{"release": [<E12's id>]}]` |
| `priority: 3` | **new** column `priority` |
| `keywords: [...]` | **new** column `keywords` (see §4.3) |
| `fallbacks: [...]` | **new** column on the person: `interview_declines`, taken in turn |
| log every answer | each answer emits `interview.answered` into `session_events` |

The new `interview.answered` event also means a **rule** can listen to an
interview. Slide 12's gate ("ask Rekha about the train") becomes a rule:
WHEN `interview.answered` with Rekha's train answer, THEN show slide 13.

## 4. The changes

### 4.1 Database: one migration (schema-v76)

On `interview_questions`:

- `needs jsonb not null default '{}'`. This is a rule condition. `{}` means
  always, which is every question today.
- `actions jsonb not null default '[]'`. These are rule actions.
- `priority integer not null default 0`.
- `keywords text[] not null default '{}'`.
- Checks: `rule_condition_ok(needs)` and `rule_actions_ok(actions)`, the same
  checks a rule gets, so nothing that isn't on the closed list gets in.

On `folders` (and `characters`, kept in step):

- `interview_declines text[] not null default '{}'`. If it's empty, the one
  existing `interview_decline` line is used, as now.

The rules engine:

- **New condition** `asked`: a question id. True when any member of the
  room has been given that answer (from `interview_asked`, joined through
  `session_members`).
- **New event** `interview.answered`, with payload
  `{"question_id", "character_id"}`. Also `interview.declined`, so a room
  stuck on refusals shows up.

### 4.2 `ask_interview()`

Four changes. Falling Star must come out exactly as before:

1. **Only open questions are candidates.** Before scoring, drop any question
   whose `needs` is false for this room
   (`rule_condition(session, player, needs)`). Follow-ups of a closed
   question are dropped with it. Today every `needs` is `{}`, so nothing is
   dropped.
2. **Priority, once a question is in the running.** The order becomes: has
   any hit (or a near-exact sentence) first, **then priority**, then hits,
   then the rest as today. A one-word match on the truthful answer beats a
   three-word match on the cover story. That's the story's rule 4. But a
   question with no hits at all can't win just by being important. Today
   every priority is 0, so the order is unchanged.
3. **Actions run once per room.** After the answer is chosen and logged,
   run its `actions` through `rule_actions()`, then
   `emit_event('interview.answered', …)`. To make it once: if the room has
   already had this answer, skip the actions. Asking Rekha twice doesn't
   hand over two keys.
4. **Refusals take turns.** If `interview_declines` has lines, give the
   next one. The turn is counted from that player's `interview.declined`
   events with this person. Each refusal emits `interview.declined`.

### 4.3 Keywords

The knowledge base matches on keyword lists, not on whole questions. The
app can match both. Each entry becomes a written question in plain words
(for the "TAKEN AS" line and for the Builder), and its `keywords` are added
to the words a typed question is matched against.

**Note.** The room ignores very common words, like *who, when, where,
what, how, that, night, think*. Keywords that are only those words will
never match by themselves. That helps: "who" in Deepak's paid answer would
otherwise catch almost every question. Where an entry depends on one of
them, the conversion gives it a real word instead, like "who pays" →
"pays".

### 4.4 Who can read what

Players can read the rows of `interview_questions` when a room shows the
prepared questions (`show_interview_questions`). With gates, that would
show a locked answer before it's earned. The policy changes so that a
player never reads a row whose `needs` isn't `{}`. Gated answers only
arrive through `ask_interview()`. The leak test gets a check for it.

### 4.5 The Story Builder (INTERVIEWS tab)

For each question:

- **Opens when:** the same picker as a rule's IF. Items held, a slide
  shown, a flag, an earlier answer.
- **Gives:** pick items, or set a flag.
- **Priority:** a number.
- **Keywords:** a list.

For each person: the "I don't know" lines, one per line.

The story checker warns about a gate that can never open, for example an
item nothing hands out.

### 4.6 The seed

`supabase/build-case-03-seed.py` reads `interview_kb.json` as it is. It
maps E-ids to item ids, `ACT2`/`ACT3` to flags, `asked:` to question ids,
and `RAO_PHONE` to the phone. No hand conversion of the 112 answers.

### 4.7 Tests

- `db:golden` must still **match**. That proves Falling Star is unchanged.
- **New** `scripts/db/interviews-test.mjs`, on a small test story:
  - a gated answer is refused, then given once the item arrives;
  - the higher priority wins;
  - `asked:` opens only after the other answer;
  - an answer releases its item once, even when asked twice;
  - refusals take turns;
  - `interview.answered` can fire a rule that shows a slide;
  - a player can't read a gated row.

## 5. Not in this step

Each is its own piece of work, after this one:

- The final form: six questions, points per question, Ending A or B.
- Answers typed in free text ("not at the stall, about 22:45").
- The railway map with pins and thread.
- "Ask Selvi" hints.
- Rao's call in the team's phone feed.
- The voice note as real audio.

## 6. Questions for Annika

1. **Interview limits.** Falling Star rations interviews per arc. Can this
   story talk to anyone who is open, with no limit?
2. **Menon** has to be a character on the accusation list to be named. Is
   that all right?
3. **Gated answers in the prepared list.** When a room shows the prepared
   questions, should a gated question's *wording* appear once it opens, or
   stay hidden so teams have to think of it?
