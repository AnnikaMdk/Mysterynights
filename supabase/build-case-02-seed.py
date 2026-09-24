#!/usr/bin/env python3
"""Build the Case 02 seed from the case pack in docs/case-02/.

    python supabase/build-case-02-seed.py

Writes supabase/case-02-seed.sql: the storyline, folders and pages, the
interview groups, locks, Hale's phone and laptop, the answer, and the slide
deck as beats with what each releases. Needs schema-v26.sql (and so v25).

The markdown stays the single source of truth for prose, as with Case 01:
folders come from docs/case-02/files/, slides from 08-slide-story.md. Locks are
defined below because they carry fields that don't exist in prose.

The case is written a piece at a time with its author, so much of it is not
written yet. Anything unfinished is marked ⟨OPEN: ...⟩ in the documents; this
script carries those markers through untouched and lists every one when it
finishes, so the gaps are never mistaken for content. The storyline is seeded
UNPUBLISHED for the same reason.

Every row has a fixed UUID and upserts, so running the SQL twice is safe.
"""

from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs" / "case-02"
OUT = ROOT / "supabase" / "case-02-seed.sql"

STORYLINE_ID = "0c2a0001-0000-4000-8000-000000000001"
FAILURE_TEXT = "Nothing moves."
OPEN = re.compile(r"⟨OPEN[^⟩]*⟩", re.DOTALL)


def uid(prefix: str, n: int) -> str:
    """A stable UUID per row, so re-running updates rather than duplicates."""
    return f"0c2a{prefix}-0000-4000-8000-{n:012d}"


def q(text) -> str:
    """Dollar-quote a literal so apostrophes and quotes need no escaping."""
    if text is None:
        return "null"
    body = str(text)
    tag, i = "$t$", 0
    while tag in body:
        i += 1
        tag = f"$t{i}$"
    return f"{tag}{body}{tag}"


# ---------------------------------------------------------------------------
# Folders, read out of the markdown
# ---------------------------------------------------------------------------

FOLDER_DIR = DOCS / "files"
META = re.compile(
    r"^- \*\*(Title|Subject|Kind|Cover label|Suspect|Interview group):\*\*\s*(.+)$",
    re.MULTILINE,
)
PAGE = re.compile(r"^## Page (\d+)\s*—\s*(.+?)\s*$", re.MULTILINE)


QUESTION = re.compile(r"^### Q\s*—\s*(.+?)\s*$", re.MULTILINE)


def parse_interview(text: str):
    """The '## Interview' section: an Intro line, then '### Q — ...' blocks.

    Inside a block, lines starting '- R: ' are replies, written
    'what the player says → what they say back'. Everything else is the answer.
    """
    intro_m = re.search(r"^Intro:\s*(.+)$", text, re.MULTILINE)
    questions = []
    marks = list(QUESTION.finditer(text))
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        answer, replies = [], []
        for line in text[m.end():end].strip().splitlines():
            if line.startswith("- R: "):
                said, _, back = line[5:].partition(" → ")
                if not back:
                    sys.exit(f"Reply without ' → ': {line!r}")
                replies.append((said.strip(), back.strip()))
            else:
                answer.append(line)
        questions.append({
            "question": m.group(1).strip(),
            "answer": "\n".join(answer).strip(),
            "replies": replies,
        })
    return (intro_m.group(1).strip() if intro_m else None), questions


def parse_folder(path: Path):
    text = path.read_text(encoding="utf-8")
    text, _, interview = text.partition("\n## Interview")
    intro, questions = parse_interview(interview) if interview else (None, [])
    meta = {k.lower().replace(" ", "_"): v.strip() for k, v in META.findall(text)}
    folder = {
        "title": meta.get("title", path.stem),
        "subject": meta.get("subject"),
        "kind": meta.get("kind", "topic"),
        "cover_label": meta.get("cover_label"),
        "is_suspect": meta.get("suspect", "no").lower() == "yes",
        "interview_group": meta.get("interview_group"),
        "interview_intro": intro,
        "questions": questions,
    }
    pages = []
    marks = list(PAGE.finditer(text))
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        body = re.sub(r"\n---\s*$", "", text[m.end():end].strip()).strip()
        pages.append({
            "page_order": int(m.group(1)),
            "heading": m.group(2).strip(),
            "content": body,
        })
    return folder, pages


# ---------------------------------------------------------------------------
# Locks
# ---------------------------------------------------------------------------
#
# Mirrors docs/case-02/03-locks.md. A solution that is still ⟨OPEN⟩ is written
# as a value no player can type, so an unfinished lock stays shut rather than
# opening on a guess.

UNSOLVABLE = "__OPEN__"

CONSOLE_JOURNAL = """\
Console C-06 · E. Cole · window journal · Wed 09 Dec 2026 · recovered

Each OPEN gives the new window a handle. CLOSE shuts the window on top.

21:02  OPEN   w01  mail
21:04  OPEN   w02  trace_7
21:06  OPEN   w03  notes
21:08  CLOSE
21:09  OPEN   w04  chat
21:11  OPEN   w05  feeds
21:13  CLOSE
21:14  CLOSE
21:15  CLOSE
21:17  OPEN   w06  docs
21:19  OPEN   w07  trace_7
21:22  OPEN   w08  chat
21:24  CLOSE
21:26  CLOSE
21:27  OPEN   w09  term
21:29  OPEN   w10  notes
21:31  CLOSE
21:33  CLOSE
21:38  OPEN   w11  trace_7
21:41  OPEN   w12  chat
21:43  OPEN   w13  notes
21:44  CLOSE
21:45  CLOSE
21:47  SCREEN LOCKED

Which window was on the screen when it locked?"""

CONSOLE_RESTORED = """\
w11 · trace_7 · restored

  route resolved
  origin  203.0.113.47

w06 · docs · restored   [beneath w11]

  succession.txt · last edited 21:18

  Not Morgan. Not Reed. Not Carter. Not me.

  H. has been raising his successor for years and never once
  put him on a list. Home Security. A desk nobody wants.

  BLAKE, Adrian
  Service no. HS-40117
  Every posting signed by H. personally.
  Reports to nobody on paper. Reports to H. off it.

  The chair was never ours.

  Leaving it alone."""

LOCKS = [
    {
        "title": "The trace",
        "solution": "203.0.113.47",
        "max_attempts": 999,
        "prompt": "Where did it come from?",
        "success_text": "11 Halloran Ridge Road. The Hollywood Hills, off Mulholland.",
    },
    {
        "title": "Console C-06",
        "solution": "w11",
        "max_attempts": 5,
        "prompt": CONSOLE_JOURNAL,
        "success_text": CONSOLE_RESTORED,
    },
    {
        "title": "Medical — Carter",
        "solution": "Veskara",
        "max_attempts": 5,
        "prompt": "CARTER, Daniel · Director of International Affairs\n\n"
                  "Verification required.\n\n"
                  "Destination of most recent foreign travel:",
        "success_text": "Travel immunisations for Veskara, administered "
                        "Monday 23 November 2026.\n\n"
                        "Cleared for travel 1–8 December.",
    },
    {
        "title": "Medical — Reed",
        "solution": "12/10/2026",
        "max_attempts": 5,
        "prompt": "REED, Marcus · Director of Tactical Operations\n\n"
                  "Verification required.\n\n"
                  "Date of most recent deployment (MM/DD/YYYY):",
        "success_text": "Marksman certification, long range: current. "
                        "Renewed October 2026.\n\n"
                        "Fit for deployment.",
    },
    {
        "title": "Medical — Cole",
        "solution": "C-06",
        "max_attempts": 5,
        "prompt": "COLE, Ethan · Director of Cyber Operations\n\n"
                  "Verification required.\n\n"
                  "Assigned workstation:",
        "success_text": "Found unresponsive at his workstation, Wednesday "
                        "9 December, 23:10. Onset estimated at about 21:30.\n\n"
                        "Toxicology, sample taken Thursday 10 December, 08:00: "
                        "positive for a sedative.\n\n"
                        "Not prescribed to him. No history.\n\n"
                        "Suspended pending review, Thursday 10 December.",
    },
    {
        "title": "Medical — Morgan",
        "solution": "19:38",
        "max_attempts": 5,
        "prompt": "MORGAN, Victoria · Head of Operations\n\n"
                  "Verification required.\n\n"
                  "Time of last call with the President (HH:MM):",
        "success_text": "Emergency contact: A. Blake.\n\n"
                        "Annual review current. No conditions.",
    },
    {
        "title": "Medical — Blake",
        "solution": "HS-40117",
        "max_attempts": 5,
        "prompt": "BLAKE, Adrian · Head of Home Security\n\n"
                  "Verification required.\n\n"
                  "Service number:",
        "success_text": "Record opened 2003, age 19. No next of kin listed.\n\n"
                        "Attending physician: Samuel Price, MD. Private practice. "
                        "Not an Agency physician.\n\n"
                        "Every annual review since 2003 signed by the same hand.",
    },
]

CULPRIT = "Carter, Daniel"


# ---------------------------------------------------------------------------
# The slide deck
# ---------------------------------------------------------------------------

SLIDE = re.compile(r"^## Slide (\d+)\s*—\s*(.+?)\s*$", re.MULTILINE)
FIELD = re.compile(r"^- \*\*(Fires|Releases|Status):\*\*\s*(.+)$", re.MULTILINE)


def parse_slides():
    text = (DOCS / "08-slide-story.md").read_text(encoding="utf-8")
    marks = list(SLIDE.finditer(text))
    slides = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        block = text[m.end():end]
        head, _, narration = block.partition("\n---\n")
        fields = {k.lower(): v.strip() for k, v in FIELD.findall(head)}
        releases = [r.strip() for r in fields.get("releases", "").split("·") if r.strip()]
        slides.append({
            "n": int(m.group(1)),
            "title": m.group(2).strip(),
            "fires": fields.get("fires", "ready"),
            "releases": releases,
            "status": fields.get("status", "draft"),
            "narration": narration.strip(),
        })
    return slides


# ---------------------------------------------------------------------------
# Devices
# ---------------------------------------------------------------------------

# How many of each interview group a team may choose. "Two of four heads" in
# round one; three of the four in round two.
INTERVIEW_GROUPS = {"heads": 2, "staff": 3}


# Ported from src/app/preview/device/page.tsx, where this content was written.
# (contact, meta, [(is_them, body, sent_label)])
THREADS = [
    ("Adrian Blake", "+1 703 555 0119", [
        (False, "Happy birthday, Adrian.", "00:02"),
        (True, "You remembered.", "00:04"),
        (False, "12.11.84. I have remembered every year since I started counting.", "00:05"),
        (True, "Go to bed, sir.", "00:06"),
        (False, "Soon. There is a thing I need to put in writing first, and it concerns you.", "00:11"),
    ]),
    ("Victoria Morgan", "Head of Operations", [
        (True, "Carter is back. He came in through Dulles on his own passport.", "Tue 19:40"),
        (False, "On his own passport. From there.", "Tue 19:52"),
        (True, "That is what I said when I saw it.", "Tue 19:53"),
        (False, "Say nothing to the others yet. Not to any of the three.", "Tue 20:04"),
    ]),
    ("Marcus Reed", "Director of Tactical Operations", [
        (True, "Armoury audit is done. Everything signed back in.", "Mon 08:15"),
        (False, "Everything?", "Mon 09:31"),
        (True, "Everything that was signed out.", "Mon 09:33"),
    ]),
    ("Daniel Carter", "Director of International Affairs", [
        (True, "Landed. Nothing to report that will not keep until Thursday.", "Tue 17:22"),
        (False, "Where did you land from, Daniel?", "Tue 21:10"),
    ]),
    ("Ethan Cole", "Director of Cyber Operations", [
        (True, "I know. I worked it out about a year ago and I have said nothing.", "Sun 23:47"),
        (False, "Worked what out.", "Sun 23:58"),
        (True, "Who it goes to. I am not standing for it. I never was.", "Mon 00:02"),
    ]),
    ("Ethan — personal", "+1 571 555 0142", [
        (True, "You should have told them there was a fifth name.", "01:44"),
        (True, "Now they will find out the hard way.", "01:45"),
    ]),
]

# (contact, meta, direction, duration, when)
CALLS = [
    ("Adrian Blake", "+1 703 555 0119", "out", "11 min 2 sec", "00:14"),
    ("Ethan — personal", "+1 571 555 0142", "missed", None, "01:46"),
    ("Ethan — personal", "+1 571 555 0142", "missed", None, "01:51"),
    ("Victoria Morgan", "Head of Operations", "in", "3 min 40 sec", "Tue 19:38"),
    ("Marcus Reed", "Tactical Operations", "in", "48 sec", "Mon 09:30"),
    ("Duty Desk", "Extension 1", "out", "1 min 12 sec", "Mon 07:02"),
]

# (from_name, from_addr, to_addr, subject, body, sent_label, unread)
EMAILS = [
    ("Richard Hale", "hale.r@cia.gov", "legal-private@cia.gov",
     "Succession — instrument of appointment",
     "Hold the attached until it is needed and do not circulate it.\n\n"
     "The appointment is made. It has been made, in writing, since 2019.\n\n"
     "R.H.",
     "23:41", True),
    ("Daniel Carter", "carter.d@cia.gov", "hale.r@cia.gov",
     "RE: Travel — week of the 9th",
     "Routine liaison, nothing on the record required.\n\nI will brief you "
     "Thursday. It is not a country we have an embassy in at present, which is "
     "precisely why the channel is worth keeping open.\n\nD.C.",
     "Tue 17:30", True),
    ("Victoria Morgan", "morgan.v@cia.gov", "hale.r@cia.gov",
     "Border posture — eastern desk",
     "Two divisions have moved to the line in the last eleven days. Our "
     "assessment is that it is a posture and not an intention, but the "
     "assessment is eleven days old.\n\nIf Carter has been in the room with "
     "them, we should be told what was said. I am asking as Operations, not as a "
     "friend.\n\nV.",
     "Tue 09:12", False),
    ("Tactical Operations", "no-reply@tacops.cia.gov", "hale.r@cia.gov",
     "Armoury reconciliation — Q4",
     "Quarterly reconciliation complete.\n\nAll service weapons accounted for. "
     "Restricted-issue sidearms (Tier III) remain limited to tactical teams under "
     "Director Reed's signature. No Tier III item is issued outside a sanctioned "
     "operation.\n\nNo action required.",
     "Mon 08:02", False),
    ("Facilities", "no-reply@facilities.cia.gov", "all-directors@cia.gov",
     "Residence detail — reduced cover Thursday",
     "The residence detail will run at reduced cover between 22:00 Thursday and "
     "04:00 Friday owing to the training rotation.\n\nDirectorate-level staff "
     "have been notified. No visitors are logged for that window.",
     "Mon 16:20", False),
]

# (folder, name, kind, body, image_url, size_label)
FILES = [
    ("Photographs", "AB-1998-langley.jpg", "image", None,
     "/approach/50-ops.webp", "1.4 MB"),
    ("Photographs", "AB-graduation.jpg", "image", None,
     "/approach/10-facade.webp", "980 KB"),
    ("Photographs", "about-these.txt", "doc",
     "Four of us, and the boy on the end carrying the case.\n\nHe was "
     "fourteen and he had already worked out what the rest\nof them were "
     "doing. I have kept every photograph of him and\nfiled none of them under "
     "his name.\n\nThe initials are enough. Anyone who needs to know who he "
     "is\nalready knows.",
     None, "1 KB"),
]


def emit_devices(w) -> dict[str, str]:
    """Hale's phone and laptop."""
    phone, laptop = uid("0008", 1), uid("0008", 2)
    w("-- 4. Hale's phone and laptop -------------------------------------------")
    w("insert into public.devices")
    w("  (id, storyline_id, kind, label, owner_name, lock_hint, password,")
    w("   case_sensitive, max_attempts, sort_order)")
    w("values")
    w(f"  ({q(phone)}::uuid, {q(STORYLINE_ID)}::uuid, 'phone', {q('Hale — phone')},")
    w(f"   {q('Richard Hale')}, null, null, false, 5, 20),")
    w(f"  ({q(laptop)}::uuid, {q(STORYLINE_ID)}::uuid, 'laptop', {q('Hale — laptop')},")
    w(f"   {q('Richard Hale')}, {q('Six digits.')}, {q('121184')}, false, 5, 21)")
    w("on conflict (id) do update set")
    w("  storyline_id = excluded.storyline_id, kind = excluded.kind,")
    w("  label = excluded.label, owner_name = excluded.owner_name,")
    w("  lock_hint = excluded.lock_hint, password = excluded.password,")
    w("  case_sensitive = excluded.case_sensitive,")
    w("  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;")
    w("")
    # Contents are replaced wholesale: they are text, and nothing keys off them.
    w(f"delete from public.device_threads where device_id = {q(phone)}::uuid;")
    w(f"delete from public.device_calls   where device_id = {q(phone)}::uuid;")
    w(f"delete from public.device_emails  where device_id = {q(laptop)}::uuid;")
    w(f"delete from public.device_files   where device_id = {q(laptop)}::uuid;")
    for tn, (name, meta, messages) in enumerate(THREADS, start=1):
        tid = uid("0009", tn)
        w("insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)")
        w(f"values ({q(tid)}::uuid, {q(phone)}::uuid, {q(name)}, {q(meta)}, {tn});")
        for mn, (them, body, when) in enumerate(messages, start=1):
            w("insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)")
            w(f"values ({q(tid)}::uuid, {'true' if them else 'false'}, {q(body)}, {q(when)}, {mn});")
    for cn, (name, meta, direction, duration, when) in enumerate(CALLS, start=1):
        w("insert into public.device_calls")
        w("  (device_id, contact_name, contact_meta, direction, duration_label, called_label, sort_order)")
        w(f"values ({q(phone)}::uuid, {q(name)}, {q(meta)}, {q(direction)}, {q(duration)}, {q(when)}, {cn});")
    for en, (fname, faddr, to, subject, body, when, unread) in enumerate(EMAILS, start=1):
        w("insert into public.device_emails")
        w("  (device_id, from_name, from_addr, to_addr, subject, body, sent_label, unread, sort_order)")
        w(f"values ({q(laptop)}::uuid, {q(fname)}, {q(faddr)}, {q(to)}, {q(subject)},")
        w(f"        {q(body)}, {q(when)}, {'true' if unread else 'false'}, {en});")
    for fn, (folder, name, kind, body, image, size) in enumerate(FILES, start=1):
        w("insert into public.device_files")
        w("  (device_id, folder, name, kind, body, image_url, size_label, sort_order)")
        w(f"values ({q(laptop)}::uuid, {q(folder)}, {q(name)}, {q(kind)}, {q(body)},")
        w(f"        {q(image)}, {q(size)}, {fn});")
    w("")
    return {"Hale — phone": phone, "Hale — laptop": laptop}


# ---------------------------------------------------------------------------
# Emit
# ---------------------------------------------------------------------------

def main() -> None:
    # Windows consoles default to cp1252, which cannot print the ⟨OPEN⟩ marks.
    sys.stdout.reconfigure(encoding="utf-8")
    folder_files = sorted(FOLDER_DIR.glob("*.md"))
    parsed = [(p, *parse_folder(p)) for p in folder_files]
    slides = parse_slides()

    out = []
    w = out.append
    opens: list[tuple[str, str]] = []
    warnings: list[str] = []

    w("-- Case 02 — Falling Star (The Agency, Hollywood)")
    w("--")
    w("-- Generated by supabase/build-case-02-seed.py. Edit docs/case-02/ and")
    w("-- re-run that script rather than editing this file.")
    w("--")
    w("-- Run AFTER schema-v26.sql (devices, and 'choose two of four').")
    w("-- Every row has a fixed id and upserts, so running it twice is safe.")
    w("--")
    w("-- The storyline is seeded UNPUBLISHED: the deck is not finished yet.")
    w("")
    w("begin;")
    w("")

    # Storyline ------------------------------------------------------------
    w("-- 1. The storyline ---------------------------------------------------")
    w("insert into public.storylines (id, title, blurb, is_published, sort_order, theme)")
    w(f"values ({q(STORYLINE_ID)}::uuid,")
    w(f"        {q('Falling Star')},")
    w(f"        {q('The President of the Agency is a man nobody has met. This morning he stopped answering.')},")
    w("        false, 2, 'cyber_cia')")
    w("on conflict (id) do update set")
    w("  title = excluded.title, blurb = excluded.blurb,")
    w("  is_published = excluded.is_published, sort_order = excluded.sort_order,")
    w("  theme = excluded.theme;")
    w("")

    # Folders ----------------------------------------------------------------
    folder_ids: dict[str, str] = {}
    w("-- 2. Folders and their pages -----------------------------------------")
    for n, (path, folder, pages) in enumerate(parsed, start=1):
        fid = uid("0002", n)
        folder_ids[folder["title"]] = fid
        w(f"-- {folder['title']}  (files/{path.name}, {len(pages)} pages)")
        w("insert into public.folders")
        w("  (id, storyline_id, title, subject, kind, cover_label, is_suspect,")
        w("   interview_group, interview_intro, sort_order)")
        w(f"values ({q(fid)}::uuid, {q(STORYLINE_ID)}::uuid,")
        w(f"        {q(folder['title'])}, {q(folder['subject'])},")
        w(f"        {q(folder['kind'])}, {q(folder['cover_label'])},")
        w(f"        {'true' if folder['is_suspect'] else 'false'},")
        w(f"        {q(folder['interview_group'])}, {q(folder['interview_intro'])}, {n})")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, title = excluded.title,")
        w("  subject = excluded.subject, kind = excluded.kind,")
        w("  cover_label = excluded.cover_label, is_suspect = excluded.is_suspect,")
        w("  interview_group = excluded.interview_group,")
        w("  interview_intro = excluded.interview_intro,")
        w("  sort_order = excluded.sort_order;")
        for p in pages:
            pid = uid("0003", n * 100 + p["page_order"])
            w("insert into public.folder_pages (id, folder_id, page_order, heading, content)")
            w(f"values ({q(pid)}::uuid, {q(fid)}::uuid, {p['page_order']},")
            w(f"        {q(p['heading'])},")
            w(f"        {q(p['content'])})")
            w("on conflict (id) do update set")
            w("  folder_id = excluded.folder_id, page_order = excluded.page_order,")
            w("  heading = excluded.heading, content = excluded.content;")
        w("delete from public.folder_pages")
        w(f" where folder_id = {q(fid)}::uuid and page_order > {len(pages)};")

        # The interview. Upserted on fixed ids, so a re-run keeps who has
        # already asked what; only questions beyond the new count go.
        for qn, qu in enumerate(folder["questions"], start=1):
            qid = uid("000d", n * 100 + qn)
            w("insert into public.interview_questions (id, folder_id, sort_order, question, answer)")
            w(f"values ({q(qid)}::uuid, {q(fid)}::uuid, {qn},")
            w(f"        {q(qu['question'])},")
            w(f"        {q(qu['answer'])})")
            w("on conflict (id) do update set folder_id = excluded.folder_id,")
            w("  sort_order = excluded.sort_order, question = excluded.question,")
            w("  answer = excluded.answer;")
            for rn, (said, back) in enumerate(qu["replies"], start=1):
                rid = uid("000e", (n * 100 + qn) * 10 + rn)
                w("insert into public.interview_replies (id, question_id, sort_order, reply, response)")
                w(f"values ({q(rid)}::uuid, {q(qid)}::uuid, {rn}, {q(said)}, {q(back)})")
                w("on conflict (id) do update set question_id = excluded.question_id,")
                w("  sort_order = excluded.sort_order, reply = excluded.reply,")
                w("  response = excluded.response;")
            w("delete from public.interview_replies")
            w(f" where question_id = {q(qid)}::uuid and sort_order > {len(qu['replies'])};")
        w("delete from public.interview_questions")
        w(f" where folder_id = {q(fid)}::uuid and sort_order > {len(folder['questions'])};")
        w("")

    used = {f["interview_group"] for _, f, _ in parsed if f["interview_group"]}
    unknown = used - INTERVIEW_GROUPS.keys()
    if unknown:
        sys.exit(f"Folders use interview groups with no quota: {sorted(unknown)}")
    w("-- Interview groups: how many of each a team may choose.")
    w(f"delete from public.storyline_interview_groups where storyline_id = {q(STORYLINE_ID)}::uuid;")
    for name, picks in INTERVIEW_GROUPS.items():
        w("insert into public.storyline_interview_groups (storyline_id, group_name, picks)")
        w(f"values ({q(STORYLINE_ID)}::uuid, {q(name)}, {picks});")
    w("")

    # Locks ------------------------------------------------------------------
    lock_ids: dict[str, str] = {}
    w("-- 3. Locks ------------------------------------------------------------")
    w("-- Solutions never reach a player; try_lock() checks them on the server.")
    for n, lk in enumerate(LOCKS, start=1):
        lid = uid("0006", n)
        lock_ids[lk["title"]] = lid
        solution = UNSOLVABLE if OPEN.search(lk["solution"]) else lk["solution"]
        if solution == UNSOLVABLE:
            opens.append(("lock answer", f"{lk['title']}: {lk['solution']}"))
        w(f"-- Lock {n}: {lk['title']}  (answer: {solution})")
        w("insert into public.locks")
        w("  (id, storyline_id, title, prompt, kind, code_length, solution,")
        w("   case_sensitive, success_text, failure_text, hint_text,")
        w("   max_attempts, sort_order)")
        w(f"values ({q(lid)}::uuid, {q(STORYLINE_ID)}::uuid,")
        w(f"        {q(lk['title'])},")
        w(f"        {q(lk['prompt'])},")
        w(f"        'text', {len(solution)},")
        w(f"        {q(solution)}, false,")
        w(f"        {q(lk['success_text'])},")
        w(f"        {q(FAILURE_TEXT)}, null,")
        w(f"        {lk['max_attempts']}, {n})")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, title = excluded.title,")
        w("  prompt = excluded.prompt, kind = excluded.kind,")
        w("  code_length = excluded.code_length, solution = excluded.solution,")
        w("  case_sensitive = excluded.case_sensitive,")
        w("  success_text = excluded.success_text,")
        w("  failure_text = excluded.failure_text, hint_text = excluded.hint_text,")
        w("  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order;")
        w("")

    device_ids = emit_devices(w)

    # The answer ---------------------------------------------------------------
    w("-- 5. Who did it. Admin-only; settle_case() reads it. -------------------")
    w("insert into public.storyline_solutions (storyline_id, culprit_folder_id)")
    w(f"values ({q(STORYLINE_ID)}::uuid, {q(folder_ids[CULPRIT])}::uuid)")
    w("on conflict (storyline_id) do update set")
    w("  culprit_folder_id = excluded.culprit_folder_id;")
    w("")

    # Beats ----------------------------------------------------------------------
    w("-- 6. The slide deck, as beats -----------------------------------------")
    beat_ids = []
    for s in slides:
        bid = uid("0007", s["n"])
        beat_ids.append(bid)
        fires = s["fires"]
        lock_ref = "null"
        if fires.startswith("lock:"):
            name = fires.split(":", 1)[1].strip()
            if name not in lock_ids:
                sys.exit(f"Slide {s['n']} fires on lock {name!r}, which no lock is called.")
            kind, lock_ref = "lock_solved", f"{q(lock_ids[name])}::uuid"
        elif fires in ("start", "ready"):
            kind = fires
        else:
            sys.exit(f"Slide {s['n']}: unknown trigger {fires!r}.")
        w(f"-- Slide {s['n']}: {s['title']}  [{s['status']}]")
        w("insert into public.storyline_beats")
        w("  (id, storyline_id, sort_order, title, narration, trigger_kind,")
        w("   trigger_minutes, trigger_lock_id, opens_accusation)")
        w(f"values ({q(bid)}::uuid, {q(STORYLINE_ID)}::uuid, {s['n']},")
        w(f"        {q(s['title'])},")
        w(f"        {q(s['narration'])},")
        w(f"        '{kind}', null, {lock_ref}, false)")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,")
        w("  title = excluded.title, narration = excluded.narration,")
        w("  trigger_kind = excluded.trigger_kind,")
        w("  trigger_lock_id = excluded.trigger_lock_id,")
        w("  opens_accusation = excluded.opens_accusation;")
        if s["status"] != "approved":
            warnings.append(f"slide {s['n']} ({s['title']}) is still a {s['status']}")
    w("")

    # Releases -------------------------------------------------------------------
    ids_sql = ", ".join(f"{q(b)}::uuid" for b in beat_ids)
    w("-- 7. What each slide releases ----------------------------------------")
    w(f"delete from public.beat_folder_releases where beat_id in ({ids_sql});")
    w(f"delete from public.beat_lock_releases   where beat_id in ({ids_sql});")
    w(f"delete from public.beat_device_releases where beat_id in ({ids_sql});")
    for s in slides:
        bid = uid("0007", s["n"])
        for r in s["releases"]:
            if r in folder_ids:
                w("insert into public.beat_folder_releases (beat_id, folder_id)")
                w(f"values ({q(bid)}::uuid, {q(folder_ids[r])}::uuid);")
            elif r in lock_ids:
                w("insert into public.beat_lock_releases (beat_id, lock_id)")
                w(f"values ({q(bid)}::uuid, {q(lock_ids[r])}::uuid);")
            elif r in device_ids:
                w("insert into public.beat_device_releases (beat_id, device_id)")
                w(f"values ({q(bid)}::uuid, {q(device_ids[r])}::uuid);")
            else:
                sys.exit(f"Slide {s['n']} releases {r!r}, which nothing in the case is called.")
    w("")
    w("commit;")
    w("")
    w("-- Check what landed:")
    w(f"--   select title, is_published, theme from public.storylines where id = {q(STORYLINE_ID)};")
    w(f"--   select sort_order, title, trigger_kind from public.storyline_beats where storyline_id = {q(STORYLINE_ID)} order by sort_order;")

    text = "\n".join(out) + "\n"
    opens.extend(("case-02-seed.sql", s) for s in OPEN.findall(text))
    OUT.write_text(text, encoding="utf-8")

    print(f"wrote {OUT.relative_to(ROOT)}")
    n_q = sum(len(f["questions"]) for _, f, _ in parsed)
    n_r = sum(len(x["replies"]) for _, f, _ in parsed for x in f["questions"])
    print(f"  {n_q} interview questions, {n_r} replies")
    print(f"  {len(parsed)} folders, {sum(len(p) for _, _, p in parsed)} pages, "
          f"{len(LOCKS)} locks, 2 devices, {len(slides)} slides")
    if warnings:
        print("\nwarnings:")
        for x in warnings:
            print(f"  - {x}")
    seen = []
    for _, s in opens:
        s = " ".join(s.split())
        if s not in seen:
            seen.append(s)
    print(f"\nstill open ({len(seen)}):")
    for s in seen:
        print(f"  - {s}")


if __name__ == "__main__":
    main()
