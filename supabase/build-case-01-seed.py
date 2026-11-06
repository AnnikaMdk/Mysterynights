#!/usr/bin/env python3
"""Build supabase/case-01-seed.sql from the case pack in docs/case-01/.

The folder pages are read straight out of the markdown, so those documents stay
the single source of truth: edit the prose in docs/case-01/, run this again,
and paste the new seed.

Locks and evidence are defined below, because they carry fields that don't
exist in prose — solutions, attempt limits, which folder a card hangs off.

    python supabase/build-case-01-seed.py

Every row is inserted with a fixed UUID and an `on conflict (id) do update`, so
running the SQL twice is safe and re-running it after an edit overwrites the old
text instead of duplicating it.

Rule for the text in this file: a lock prompt holds the puzzle and nothing else,
and an evidence card holds the document and nothing else. No explanation of the
method, no pointing at the answer, no "note what this is not". The deducing is
the players' job.
"""

from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs" / "case-01"
OUT = ROOT / "supabase" / "case-01-seed.sql"

STORYLINE_ID = "0c1a0001-0000-4000-8000-000000000001"

MAX_ATTEMPTS = 5
FAILURE_TEXT = "Nothing moves."


def uid(prefix: str, n: int) -> str:
    """A stable UUID per row, so re-running updates rather than duplicates."""
    return f"0c1a{prefix}-0000-4000-8000-{n:012d}"


def q(text) -> str:
    """Dollar-quote a literal so apostrophes and quotes need no escaping."""
    if text is None:
        return "null"
    body = str(text)
    tag = "$t$"
    i = 0
    while tag in body:                      # pathological, but be safe
        i += 1
        tag = f"$t{i}$"
    return f"{tag}{body}{tag}"


# ---------------------------------------------------------------------------
# Folders, read out of the markdown
# ---------------------------------------------------------------------------

# (file, kind, sort_order). Order here is the order they sit on the desk.
FOLDER_FILES = [
    ("01-crime-scene.md", "topic", 0),
    ("02-suspects/nicholas-fenner.md", "person", 1),
    ("02-suspects/constance-vane.md", "person", 2),
    ("02-suspects/isolde-marchmont.md", "person", 3),
    ("02-suspects/marchmont-second-interview.md", "person", 4),
    ("02-suspects/tobias-grieve.md", "person", 5),
    ("02-suspects/grieve-second-interview.md", "person", 6),
    ("02-suspects/ruth-amberley.md", "person", 7),
    ("06-the-notebook.md", "topic", 8),
]

PHOTO_LINE = re.compile(r"^\*\[photo:.*?\]\*\s*$", re.MULTILINE | re.DOTALL)
META = re.compile(r"^- \*\*(Title|Subject|Kind|Cover label):\*\*\s*(.+)$", re.MULTILINE)
PAGE = re.compile(r"^## Page (\d+)\s*—\s*(.+?)\s*$", re.MULTILINE)


def parse_folder(path: Path):
    """Pull the folder's metadata and its pages out of one markdown file."""
    text = path.read_text(encoding="utf-8")

    meta = {k.lower().replace(" ", "_"): v.strip() for k, v in META.findall(text)}
    folder = {
        "title": meta.get("title", path.stem),
        "subject": meta.get("subject"),
        "cover_label": meta.get("cover_label"),
    }

    pages = []
    marks = list(PAGE.finditer(text))
    for i, m in enumerate(marks):
        start = m.end()
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        body = text[start:end]

        # Drop the trailing --- separator and the [photo: ...] direction; the
        # image belongs in image_url, which you fill in later in the app.
        body = re.sub(r"\n---\s*$", "", body.strip())
        body = PHOTO_LINE.sub("", body).strip()

        pages.append({
            "page_order": int(m.group(1)),
            "heading": m.group(2).strip(),
            "content": body,
        })

    return folder, pages


# ---------------------------------------------------------------------------
# Locks — the puzzle, the answer, and nothing else
# ---------------------------------------------------------------------------
#
# Five attempts each, one generic failure line, and no hint_text at all: a hint
# the app hands out on a wrong guess is a hint the game gives away by itself.
# Say hints out loud, at the table, when you judge they are needed.

LOCKS = [
    {
        "title": "The flyleaf",
        "kind": "text",
        "code_length": 8,
        "solution": "MERIDIAN",
        "prompt": (
            "Written in pencil on the flyleaf of the winding book:\n\n"
            "TLYPKPHU\n\n"
            "every letter runs seven hours fast"
        ),
        "success_text": "MERIDIAN.",
    },
    {
        "title": "The acrostic",
        "kind": "text",
        "code_length": 12,
        "solution": "FOURTH DIAL",
        "prompt": (
            "Pencilled beneath the grid, in blocks of five:\n\n"
            "NIYQQ LTUQJ FCUBH QUEC\n\n"
            "the key is a word and not a number, and thou hast it already\n\n"
            "Answer with the last two words."
        ),
        "success_text": "BEHIND THE FOURTH DIAL.",
    },
    {
        "title": "The last leaf",
        "kind": "text",
        "code_length": 18,
        "solution": "THE HOUR HAND LIES",
        "prompt": (
            "The last written leaf of the pocket-book. One line, and nothing "
            "else on the page:\n\n"
            "ELH NSLC LDTH CTIV"
        ),
        "success_text": "THE HOUR HAND LIES.",
    },
    {
        "title": "The strongbox",
        "kind": "keypad",
        "code_length": 4,
        "solution": "0846",
        "prompt": (
            "The strongbox in the steward's room. Four figures.\n\n"
            "On the back of the photograph, in pencil: the strongbox. what it "
            "truly says."
        ),
        "success_text": (
            "The door comes open. One envelope lies in the bottom of the box, "
            "addressed in Nicholas Fenner's hand to nobody at all.\n\n"
            "Fourteen months of Tuesdays, deciphered, in plain English. A sum "
            "at the foot of the column: forty-nine pounds and some shillings, "
            "underscored twice.\n\n"
            "And one half-sheet on top of the pile:\n\n"
            "T.G. pays himself out of the Tuesday takings. Every week. Two "
            "years. Between the tally and the box, which is the one arrow with "
            "one man standing on it.\n\n"
            "He taught me this alphabet himself, in the passage outside the "
            "plate cupboard, because he thought it a pretty thing to teach a "
            "young man who writes everything down.\n\n"
            "He has worked out that I keep a book.\n\n"
            "He has not worked out that I keep the word somewhere else.\n\n"
            "If you are reading this and it was not I who put it into your "
            "hand — then ask him what a signals man does when the message "
            "stops being his."
        ),
    },
]


# ---------------------------------------------------------------------------
# Evidence — (title, body, kind, folder title)
# ---------------------------------------------------------------------------
#
# Each card is the document itself, with no commentary attached. A card only
# reaches a player once you have released the folder it hangs off, so this list
# is the order the case comes apart in. Release them one at a time.

EVIDENCE = [
    ("The bent key",
     "Closed in his right hand. Bent some fifteen degrees along the shaft.\n\n"
     "It opens the subscription box in the steward's room. The box was found "
     "locked and undamaged, and the money in it correct.",
     "clue", "Ashgrove House — the winding room"),

    ("The pocket drawn out",
     "His coat hung on the back of the winding-room door. The inside pocket "
     "has been drawn out and is empty.\n\n"
     "Nothing else in the coat is disturbed, and the coat has not been "
     "rummaged.",
     "clue", "Ashgrove House — the winding room"),

    ("Two rings in the dust",
     "One cup of tea gone cold on the bench, and two overlapping rings in the "
     "dust beside it.\n\n"
     "The room is eight feet by ten. He shut the door of it even when he was "
     "only sitting in it.\n\n"
     "Every person in this house says they did not go into the winding room.",
     "note", "Ashgrove House — the winding room"),

    ("The last entry in the winding book",
     "Timed ten minutes to two, an hour after the subscription box was counted "
     "and locked.\n\n"
     ".... .   -.- -. --- .-- ...",
     "clue", "Ashgrove House — the winding room"),


    ("Counting along the cases",
     "From the second housemaid, who was not in the house that night:\n\n"
     "\"He was particular about the row in the gallery. He would walk along "
     "the cases and count them off with his hand, the way you would count "
     "stairs going down in the dark.\n\n"
     "I said once I would hold a dial for him while he set it back, and he "
     "said it was not a two-person job. Which it is, sir. It is a two-person "
     "job.\n\n"
     "And he kept a little tin of dial pins in the bench drawer, brass ones, "
     "and I never once saw him use one, because dials in this house are "
     "pinned already and have been since before I came.\"\n\n"
     "The tin holds four pins. There are twelve clocks in that row.",
     "clue", "Fenner, Nicholas"),

    ("Four Wednesday mornings",
     "Four cash payments in over fourteen months, four to nine pounds apiece, "
     "every one across the counter on a Wednesday morning.\n\n"
     "The house was paying him nothing beyond his quarter.",
     "clue", "Fenner, Nicholas"),

    ("Leave the Tuesdays",
     "Mrs Amberley —\n\n"
     "Leave the Tuesdays. I shall deal with the Tuesdays myself after Lady "
     "Day. Reconcile the rest, and do not put the Tuesdays in a note.\n\n"
     "C.V.",
     "photo", "Vane, Lady Constance"),

    ("Her trouble with the clock",
     "Asked directly about the time on the great clock, Lady Constance was, "
     "for the first time in the interview, slow.\n\n"
     "\"It said a quarter past three. I know what it said. I looked at it on "
     "the way to the bell, because I always look at it.\n\n"
     "It could not have said that. I had wound it. In nineteen years I have "
     "not once not wound it, and it is an eight-day movement, and you may "
     "have it taken to pieces on the table if you like and any man in the "
     "trade will tell you the same.\n\n"
     "So if you are asking me whether somebody laid a hand inside my "
     "father's clock and stopped it — yes. Somebody did. And I should like "
     "you to leave off asking me where I was, and begin asking me that.\"",
     "note", "Vane, Lady Constance"),

    ("The garden door was unbolted",
     "The porter bolts the garden door at midnight. The first housemaid "
     "unbolts it at six.\n\n"
     "On the morning of the twelfth she found it already unbolted, and she "
     "says so plainly and will not be talked out of it.",
     "clue", "Marchmont, Isolde"),

    ("Bell Court, twenty past two",
     "Second interview, after the garden door was raised with her.\n\n"
     "Q. The garden door was unbolted.\n"
     "A. Was it.\n"
     "Q. You went out of the house.\n"
     "A. [no reply]\n"
     "Q. Miss Marchmont, a man was killed here between ten to three and ten "
     "past, and you have told me you were in your room.\n"
     "A. I have.\n"
     "Q. Were you?\n\n"
     "\"No. I was at Dr Aubrey's door in Bell Court from about twenty past "
     "two until about ten to three, and he did not wish to open it at that "
     "hour, and he opened it. And I would very much rather you thought I "
     "killed Nicholas Fenner than ask me what I went there for.\"\n\n"
     "[Dr Aubrey's night-book has her against those hours.]",
     "clue", "Marchmont, Isolde — second interview"),

    ("QUO FAS ET GLORIA DUCUNT",
     "Cut into the base of a brass vesta case, found under the winding bench, "
     "against the wall.\n\n"
     "The deceased did not smoke. It is not a maker's mark.",
     "photo", "Grieve, Tobias"),

    ("One name on a Tuesday",
     "The house duty board carries two names against the counting of the box "
     "on every night of the week but one.\n\n"
     "Tuesday has carried a single name for fourteen months, and it is the "
     "same name.",
     "clue", "Grieve, Tobias"),

    ("The day-book, the night of the eleventh",
     "The steward keeps the house day-book and closes each entry with the "
     "hour he left. On the night of the eleventh he drew the hall dial in the "
     "margin instead of writing the time in figures.\n\n"
     "The sketch is neat. The hands stand at a quarter past three.\n\n"
     "The four on his dial is drawn IV.",
     "photo", "Grieve, Tobias"),


    ("Two pounds a month",
     "Fourteen months of two pounds a month, in cash, across a counter, "
     "always in the first week.\n\n"
     "Q. Who paid you this?\n"
     "A. I would rather —\n"
     "Q. Mrs Amberley.\n"
     "A. Mr Grieve. Mr Grieve paid me.\n"
     "Q. For what?\n\n"
     "\"He said it was a thing for the servants' hall at Christmas that her "
     "ladyship would not fund. And I let the Tuesdays alone. And I took the "
     "two pounds. And I want to be very clear with you that I knew. I knew "
     "when I took the first one.\n\n"
     "He had no need to pay me at all. Her ladyship had already told me to "
     "leave it — and he heard her tell me.\"",
     "clue", "Amberley, Ruth"),


    ("He was taught this",
     "The examining clerk, on the dead man's blocks of five:\n\n"
     "\"The hand is unhurried and the letters are separated deliberately, "
     "which is characteristic of a man who has been taught to write out an "
     "encipherment rather than one inventing a scribble of his own.\"",
     "clue", "Behind the fourth dial"),
]


# ---------------------------------------------------------------------------
# Emit
# ---------------------------------------------------------------------------

def main() -> None:
    out = []
    w = out.append

    w("-- Case 01 — The Hour Hand Lies (Ashgrove House, 1897)")
    w("--")
    w("-- Generated by supabase/build-case-01-seed.py. Edit the prose in")
    w("-- docs/case-01/ and re-run that script rather than editing this file.")
    w("--")
    w("-- Paste the whole thing into Supabase → SQL Editor → New query → Run.")
    w("-- Every row has a fixed id and upserts, so running it twice is safe and")
    w("-- re-running after an edit overwrites the old text instead of duplicating.")
    w("--")
    w(f"-- Creates: 1 storyline, {len(FOLDER_FILES)} folders and their pages,")
    w(f"-- {len(LOCKS)} locks, {len(EVIDENCE)} evidence cards.")
    w("-- No floor plan: left out on purpose until it works properly.")
    w("--")
    w("-- It grants nothing to anybody. Releasing files and cards one at a time")
    w("-- stays a manual act in the Control Room, which is the game.")
    w("")
    w("begin;")
    w("")

    # Storyline ------------------------------------------------------------
    w("-- 1. The storyline ---------------------------------------------------")
    w("insert into public.storylines (id, title, blurb, is_published, sort_order)")
    w(f"values ({q(STORYLINE_ID)}::uuid,")
    w(f"        {q('The Hour Hand Lies')},")
    w(f"        {q('Ashgrove House, Candle Lane, the twelfth of March 1897. Two hundred and fourteen clocks, and the man who wound them is dead on the floor of the winding room. The clock in the hall says a quarter past three. Nothing else in the house agrees.')},")
    w("        true, 1)")
    w("on conflict (id) do update set")
    w("  title = excluded.title, blurb = excluded.blurb,")
    # Same as case 02: re-seeding must not take a live case off the menu.
    w("  sort_order = excluded.sort_order;")
    w("")

    # Folders and pages ----------------------------------------------------
    folder_ids = {}
    w("-- 2. Folders and their pages -----------------------------------------")
    for n, (rel, kind, order) in enumerate(FOLDER_FILES, start=1):
        folder, pages = parse_folder(DOCS / rel)
        fid = uid("0002", n)
        folder_ids[folder["title"]] = fid

        w(f"-- {folder['title']}  ({rel}, {len(pages)} pages)")
        w("insert into public.folders")
        w("  (id, storyline_id, title, subject, kind, cover_label, sort_order)")
        w(f"values ({q(fid)}::uuid, {q(STORYLINE_ID)}::uuid,")
        w(f"        {q(folder['title'])}, {q(folder['subject'])},")
        w(f"        {q(kind)}, {q(folder['cover_label'])}, {order})")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, title = excluded.title,")
        w("  subject = excluded.subject, kind = excluded.kind,")
        w("  cover_label = excluded.cover_label, sort_order = excluded.sort_order;")
        w("")

        for p in pages:
            pid = uid("0003", n * 100 + p["page_order"])
            w("insert into public.folder_pages")
            w("  (id, folder_id, page_order, heading, content)")
            w(f"values ({q(pid)}::uuid, {q(fid)}::uuid, {p['page_order']},")
            w(f"        {q(p['heading'])},")
            w(f"        {q(p['content'])})")
            w("on conflict (id) do update set")
            w("  folder_id = excluded.folder_id, page_order = excluded.page_order,")
            w("  heading = excluded.heading, content = excluded.content;")

        # Pages left over from an earlier, longer version of this folder would
        # otherwise sit in the app forever.
        w("delete from public.folder_pages")
        w(f" where folder_id = {q(fid)}::uuid and page_order > {len(pages)};")
        w("")

    # Locks ----------------------------------------------------------------
    w("-- 3. Locks ------------------------------------------------------------")
    w("-- Solutions live here and are never sent to a player; a guess is checked")
    w("-- on the server by try_lock().")
    for n, lk in enumerate(LOCKS, start=1):
        lid = uid("0006", n)
        w(f"-- Lock {n}: {lk['title']}  (answer: {lk['solution']})")
        w("insert into public.locks")
        w("  (id, storyline_id, title, prompt, kind, code_length, solution,")
        w("   case_sensitive, success_text, failure_text, hint_text,")
        w("   max_attempts, sort_order)")
        w(f"values ({q(lid)}::uuid, {q(STORYLINE_ID)}::uuid,")
        w(f"        {q(lk['title'])},")
        w(f"        {q(lk['prompt'])},")
        w(f"        {q(lk['kind'])}, {lk['code_length']},")
        w(f"        {q(lk['solution'])}, false,")
        w(f"        {q(lk['success_text'])},")
        w(f"        {q(FAILURE_TEXT)},")
        w("        null,")
        w(f"        {MAX_ATTEMPTS}, {n})")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, title = excluded.title,")
        w("  prompt = excluded.prompt, kind = excluded.kind,")
        w("  code_length = excluded.code_length, solution = excluded.solution,")
        w("  case_sensitive = excluded.case_sensitive,")
        w("  success_text = excluded.success_text,")
        w("  failure_text = excluded.failure_text, hint_text = excluded.hint_text,")
        w("  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;")
        w("")

    # Evidence -------------------------------------------------------------
    w("-- 4. Evidence ---------------------------------------------------------")
    w("-- Each card hangs off a folder, so a player only finds it in their")
    w("-- pinboard drawer once you have released that folder to them.")
    for n, (title, body, kind, folder_title) in enumerate(EVIDENCE, start=1):
        eid = uid("0004", n)
        fid = folder_ids.get(folder_title)
        if folder_title and fid is None:
            raise SystemExit(
                f"Evidence card {title!r} names folder {folder_title!r}, "
                "which no document in docs/case-01/ creates."
            )
        w(f"-- {n}. {title}  ->  {folder_title}")
        w("insert into public.evidence")
        w("  (id, folder_id, title, body, kind, sort_order)")
        w(f"values ({q(eid)}::uuid, {q(fid)}::uuid,")
        w(f"        {q(title)},")
        w(f"        {q(body)},")
        w(f"        {q(kind)}, {n})")
        w("on conflict (id) do update set")
        w("  folder_id = excluded.folder_id, title = excluded.title,")
        w("  body = excluded.body, kind = excluded.kind,")
        w("  sort_order = excluded.sort_order;")
    w("")

    w("commit;")
    w("")
    w("-- Check what landed:")
    w("--   select title, sort_order from public.folders order by sort_order;")
    w("--   select title, kind, max_attempts from public.locks order by sort_order;")
    w("--   select count(*) from public.folder_pages;")
    w("--   select count(*) from public.evidence;")

    OUT.write_text("\n".join(out) + "\n", encoding="utf-8")

    pages_total = sum(len(parse_folder(DOCS / rel)[1]) for rel, _, _ in FOLDER_FILES)
    print(f"wrote {OUT.relative_to(ROOT)}")
    print(f"  {len(FOLDER_FILES)} folders, {pages_total} pages, "
          f"{len(LOCKS)} locks, {len(EVIDENCE)} evidence cards, no floor plan")


if __name__ == "__main__":
    main()
