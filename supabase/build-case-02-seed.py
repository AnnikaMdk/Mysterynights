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
    """Quote a literal the plain SQL way: 'text', with ' doubled.

    This used to dollar-quote ($t$text$t$), which Postgres reads perfectly and
    the Supabase SQL editor does not: its tokenizer treats the apostrophe in
    "He's" as the start of a string, and the seed is run from that editor. As
    the case gained lines with apostrophes the editor started cutting the file
    in the wrong places, and the run failed without a word. Standard quoting is
    understood by every editor there is.
    """
    if text is None:
        return "null"
    return "'" + str(text).replace("'", "''") + "'"


# ---------------------------------------------------------------------------
# Folders, read out of the markdown
# ---------------------------------------------------------------------------

FOLDER_DIR = DOCS / "files"
META = re.compile(
    r"^- \*\*(Title|Subject|Kind|Cover label|Suspect|Interview group|"
    r"Figure image|Room image):\*\*\s*(.+)$",
    re.MULTILINE,
)
PAGE = re.compile(r"^## Page (\d+)\s*—\s*(.+?)\s*$", re.MULTILINE)


# "### Q — ..." is listed on screen. "### Q (held) — ..." is not: it is in
# the bank with the small talk, reachable only by a player who already
# knows enough to ask it. That is how a question that gives away what it
# knows stays out of a team's way until they have earned it.
QUESTION = re.compile(r"^### Q(\s*\(held\))?\s*—\s*(.+?)\s*$", re.MULTILINE)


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
            "question": m.group(2).strip(),
            "answer": "\n".join(answer).strip(),
            "replies": replies,
            "hidden": bool(m.group(1)),
        })
    return (intro_m.group(1).strip() if intro_m else None), questions


def parse_folder(path: Path):
    text = path.read_text(encoding="utf-8")
    text, _, summary = text.partition("\n## Summary")
    text, _, small = text.partition("\n## Small talk")
    text, _, interview = text.partition("\n## Interview")
    for name, blob in (("summary", summary), ("small", small)):
        # Sections can be written in any order; whichever came first swallowed
        # the ones after it. Split them back out.
        if blob and "## Interview" in blob:
            if name == "summary":
                summary, _, interview = blob.partition("\n## Interview")
            else:
                small, _, interview = blob.partition("\n## Interview")
    if summary and "## Small talk" in summary:
        summary, _, small = summary.partition("\n## Small talk")
    intro, questions = parse_interview(interview) if interview else (None, [])

    # The hidden bank. Same shape, never listed on screen: these are only
    # reachable by typing, so that a team who asks an ordinary human question
    # gets an answer in that person's voice instead of a shrug. The last line
    # of the section, "Declines: ...", is what they say to anything nobody
    # wrote an answer for.
    decline = None
    if small:
        d = re.search(r"^Declines:\s*(.+)$", small, re.MULTILINE)
        decline = d.group(1).strip() if d else None
        _, hidden = parse_interview(small)
        for q in hidden:
            q["hidden"] = True
        questions = questions + hidden
    meta = {k.lower().replace(" ", "_"): v.strip() for k, v in META.findall(text)}
    folder = {
        "title": meta.get("title", path.stem),
        "subject": meta.get("subject"),
        "kind": meta.get("kind", "topic"),
        "cover_label": meta.get("cover_label"),
        "is_suspect": meta.get("suspect", "no").lower() == "yes",
        "interview_group": meta.get("interview_group"),
        # Them, cut out, standing in the room the app draws. No photographic
        # backdrop: every room shot we have has the person in it, so using one
        # puts a ghost of them at the table behind their own cut-out.
        "interview_figure_url": meta.get("figure_image"),
        "interview_room_url": meta.get("room_image"),
        "interview_intro": intro,
        "interview_summary": summary.strip() or None,
        "interview_decline": decline,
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

  notes.txt · last edited 21:18

  Wednesday.

  Still chewing on this. It isn't Vicky, it isn't Reed, it
  isn't Carter, and it was never going to be me.

  He's been bringing someone up for years and kept him off
  every list. Home Security, of all places. Adrian Blake,
  HS-40117. Every posting he's ever had, signed off by H.
  himself. On paper the man reports to nobody.

  I've been telling myself for a year I should say something.
  I'm not going to. Let it go."""

LOCKS = [
    {
        "title": "The trace",
        "solution": "203.0.113.47",
        "max_attempts": 999,
        "prompt": "Find the IP address.",
        "success_text": "11 Halloran Ridge Road. The Hollywood Hills, off Mulholland.",
    },
    {
        # Arc three. The keypad on the door. Facilities closed a work order at
        # the residence that morning and reset the code to its last six
        # digits, and the notice saying so is in the traffic file they have
        # had since the badge. The note in his phone — "gate 190372" — is the
        # same number, which they only see afterwards.
        # Ten tries, not unlimited: the traffic file carries the code he used
        # BEFORE the engineer came, and a team who types that one without
        # reading the date should pay for it. Ten is enough to recover from.
        "title": "The door",
        "solution": "190372",
        "max_attempts": 10,
        "prompt": "Six digits on the keypad beside the door.",
        "success_text": "The door opens.",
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
        "success_text": "Travel shots for Veskara, given Monday, November 23."
                        "\n\nCleared to travel December 1-8.",
    },
    {
        "title": "Medical — Reed",
        "solution": "12/10/2026",
        "max_attempts": 5,
        "prompt": "REED, Marcus · Director of Tactical Operations\n\n"
                  "Verification required.\n\n"
                  "Date of most recent deployment (MM/DD/YYYY):",
        "success_text": "Long-range marksman certification: current, renewed "
                        "in October.\n\nCleared for deployment.",
    },
    {
        "title": "Medical — Cole",
        "solution": "C-06",
        "max_attempts": 5,
        "prompt": "COLE, Ethan · Director of Cyber Operations\n\n"
                  "Verification required.\n\n"
                  "Assigned workstation:",
        "success_text": "Found unresponsive at his desk Wednesday, December 9, "
                        "11:10 PM. Best estimate is he went under around "
                        "9:30.\n\nTox screen, sample taken Thursday morning: "
                        "positive for a sedative. Not prescribed to him, no "
                        "history of use.\n\nSuspended pending review, Thursday, "
                        "December 10.",
    },
    {
        "title": "Medical — Morgan",
        "solution": "19:38",
        "max_attempts": 5,
        "prompt": "MORGAN, Victoria · Head of Operations\n\n"
                  "Verification required.\n\n"
                  "Time of last call with the President (HH:MM):",
        "success_text": "Emergency contact: A. Blake.\n\nAnnual physical up to "
                        "date. Nothing on file.",
    },
    {
        "title": "Medical — Blake",
        "solution": "HS-40117",
        "max_attempts": 5,
        "prompt": "BLAKE, Adrian · Head of Home Security\n\n"
                  "Verification required.\n\n"
                  "Service number:",
        "success_text": "File opened in 2003. He was 19. No next of kin "
                        "listed.\n\nSeen by Samuel Price, MD — private "
                        "practice, not one of ours.\n\nEvery annual since 2003 "
                        "signed by the same hand.",
    },
    {
        # Arc six into seven. The forgery is the only cutting that survives no
        # search, and the only thing it carries that is worth carrying is a
        # three-digit number. The number is a personnel code, which is on the
        # first page of five files the team has had since arc five — but the
        # lock does not say so, and neither does the slide that follows it.
        "title": "The cuttings",
        "solution": "162",
        "max_attempts": 3,
        "prompt": "The six cuttings are on your desk, under THE CUTTINGS.\n\n"
                  "Three digits. They belong to one of the papers.",
        "success_text": "It is not an address.",
    },
    {
        # Arc six. The answer is one line of the C-06 window log, and which
        # line it is comes from the medical record: the sedative took hold
        # around 21:30, so everything logged after that was somebody else at
        # Cole's desk. Three of the four property lookups are decoys.
        "title": "The cabin",
        "solution": "Lone Pine",
        "max_attempts": 5,
        "prompt": "Somebody went looking for him on a machine that was not "
                  "theirs.\n\nWhere?",
        "success_text": "2 Blackpine Road, Lone Pine. Two hundred miles north, "
                        "in a name that is not his.",
    },
]

CULPRIT = "Carter, Daniel"

# What a room reads when the case settles. It names the man and it names the
# reason, because the reason is the part a team has to assemble themselves:
# the doctor's card in the wallet, the medical record, and Cole's note.
CLOSING_TEXT = (
    "Daniel Carter.\n\n"
    "He flew home on his own passport on the eighth and never said where he "
    "had been. The rifle that went through the President's window left the "
    "armory on a liaison tasking raised against his own standing authority, "
    "and the entry was amended the next morning onto a date he could prove "
    "he was out of the country for. That was the point of it.\n\n"
    "Marcus Reed signed a false count to cover six men on a different night, "
    "and has been the obvious answer since the first morning. He is not the "
    "answer.\n\n"
    "As for why: the chair was never going to be one of the four. Richard "
    "Hale had spent more than twenty years quietly bringing somebody up and keeping him "
    "off every list — no next of kin on file, every posting signed off by "
    "Hale himself, and the same private doctor as Hale in the wallet on the "
    "table. Ethan Cole found it and decided to say nothing. Daniel Carter "
    "found it and decided otherwise.\n\n"
    "The President is alive. He was never in the chair."
)

# For the answer key: where a team is supposed to find each answer, and what
# to say to one that is stuck. Keyed by lock title.
LOCK_SOURCE = {
    "The trace": (
        "Page 1 of *Three days of the President*. Every message goes through "
        "one of three Agency relays (198.51.100.12, .13, .14) except one: "
        "**Wednesday 16:52**, a dull note to the duty desk — \"Nothing from "
        "me tonight. Don't hold the line open.\" — which left from "
        "203.0.113.47. Not the Tuesday 23:20 message to Cole: that one sounds "
        "like the secret and goes through a normal relay, on purpose. Teams "
        "have to read the addresses, not the words.",
        "Ask them which message did not go the way the others did."),
    "The door": (
        "Page 2 of *Three days of the President*. Thursday 06:34, a "
        "Facilities notice: work order WO-4471-190372 closed at the "
        "residence, keypad reset, code is the last six of the order.\n"
        "  **The trap:** Wednesday 06:11, the day before, he tells Facilities "
        "the panel code is `180372` and to change it once the engineer has "
        "gone. A team reading the messages and not the notices types that one "
        "and burns a try. Ten tries, so it is a cost and not a wall.",
        "Ask them which of the two codes is the later one."),
    "Console C-06": (
        "The journal itself. Each OPEN puts a window on top of the stack and "
        "each CLOSE takes the top one off; w11 is what is left on top at the "
        "end. Reward: the resolved trace, and Cole's note naming Blake and "
        "his service number.",
        "Tell them to track what is on top, not what is open."),
    "The cuttings": (
        "**THE CUTTINGS** on their own desk — the link appears with this "
        "lock and not before. The lock says only \"Three digits. They belong to "
        "one of the papers.\" Five of the six survive a search; the sixth (The "
        "Harbor Ledger, San Pedro) does not exist anywhere, and its date, "
        "Thursday June 14 2019, was a Friday. **162 is printed once in the "
        "whole set, in that story: Berth 162 on Terminal Island.** Four of the "
        "other papers carry three-digit numbers of their own (issue numbers, a "
        "freight rate, a box number, page numbers) so a team has to find the "
        "fake paper first. Searching the web is allowed.",
        "Ask them which story they cannot find anywhere else."),
    "The cabin": (
        "*Disk activity, C-06*, released by the second granted request. The "
        "sedative took hold about 21:30 (the medical record says so), and "
        "everything after that was somebody else at his desk — including "
        "four property lookups. Three are decoys; the fourth is in the name "
        "HALE.",
        "Ask them what time Cole stopped being the person at that keyboard."),
    "Medical — Carter": (
        "Morgan says it in her interview, and his travel clearance names it.",
        "Ask them where Carter had just come back from."),
    "Medical — Reed": (
        "Page 2 of Reed's own personnel file — the tasking order he filed.",
        "Point them at the raid paperwork in his file."),
    "Medical — Cole": (
        "His service record: assigned workstation C-06. The emails on the "
        "laptop use the same code in the subject line.",
        "Ask them which desk he was found at."),
    "Medical — Morgan": (
        "The traffic file. She called him Tuesday evening — the log gives "
        "the minute.",
        "Ask them when she last spoke to him, to the minute."),
    "Medical — Blake": (
        "Only from the Console C-06 reward: Cole's note gives Blake's "
        "service number. A team that never opens that lock cannot open this "
        "one.",
        "This one is gated. If they have not opened the console, they cannot "
        "have it yet."),
}


# ---------------------------------------------------------------------------
# The slide deck
# ---------------------------------------------------------------------------

SLIDE = re.compile(r"^## Slide (\d+)\s*—\s*(.+?)\s*$", re.MULTILINE)
FIELD = re.compile(
    r"^- \*\*(Fires|Releases|Status|Turns the round|Interviews|Opens the accusation):\*\*\s*(.+)$",
    re.MULTILINE,
)


REQUEST = re.compile(r"^## Request\s*—\s*(.+?)\s*$", re.MULTILINE)
RFIELD = re.compile(
    r"^- \*\*(Answer|Available from|After|Listed after|Releases|Interview|Counts as|Status):\*\*\s*(.+)$",
    re.MULTILINE,
)


def parse_requests():
    """The preset menu at the request desk. See docs/case-02/07-requests.md."""
    path = DOCS / "07-requests.md"
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8")
    marks = list(REQUEST.finditer(text))
    requests = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        block = text[m.end():end]
        head, _, response = block.partition("\n---\n")
        # A section heading or a second rule after the reply is notes for
        # the author, not something the desk says.
        response = re.split(r"\n---\n|\n# ", "\n" + response, maxsplit=1)[0]
        fields = {k.lower(): v.strip() for k, v in RFIELD.findall(head)}
        answer = fields.get("answer", "denied").lower()
        if answer not in ("granted", "denied"):
            sys.exit(f"Request {m.group(1)!r}: answer must be granted or denied.")
        requests.append({
            "n": i + 1,
            "label": m.group(1).strip(),
            "granted": answer == "granted",
            "from_slide": fields.get("available from"),
            "after": fields.get("after"),
            "releases": [r.strip() for r in fields.get("releases", "").split("·") if r.strip()],
            # Set when the request IS an interview: the person asked for.
            "interview": fields.get("interview"),
            # A kind that is rationed per arc. "file" is the personnel
            # records: one at a time, so pulling a file is a choice.
            "counts_as": fields.get("counts as"),
            # Where it sits on the menu, when that is not where it sits in
            # the document: straight after the request named here.
            "listed_after": fields.get("listed after"),
            "status": fields.get("status", "draft"),
            "response": response.strip(),
        })
    return requests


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
            "turns_round": fields.get("turns the round", "no").lower().startswith("y"),
            # How many interviews the arc this slide opens is worth. Absent
            # means the storyline's own number.
            "interviews": int(fields["interviews"]) if "interviews" in fields else None,
            # The slide that calls for a name. advance_session() opens the
            # accusation when this beat fires; nothing else does.
            "opens_accusation":
                fields.get("opens the accusation", "no").lower().startswith("y"),
            "narration": narration.strip(),
        })
    return slides


# ---------------------------------------------------------------------------
# Devices
# ---------------------------------------------------------------------------

# How many of each interview group a team may choose. "Two of four heads" in
# round one; three of the four in round two.
INTERVIEW_GROUPS = {"heads": 2, "staff": 3}


# Photographs, which hang in the evidence drawer rather than on a page: at
# thumbnail size they are a smudge, and the whole point of them is what is
# there when you enlarge one. Attached to a folder, so they arrive and are
# withheld with it.
# (folder title, title, body, image, kind)
EVIDENCE = [
    ("The room", "West glass, from inside",
     "One hole, chest height. The cracks run from it, not towards it.",
     "/scene/window-shots.webp", "photo"),
    ("The room", "Recovered from the plaster",
     "The round, out of the north wall. The headstamp is legible.",
     "/scene/cartridge.png", "photo"),

    # The wallet, in the drawer. Not a second copy of the folder — four
    # things worth carrying out of it, in the order they matter. The first
    # is the whole reason the wallet exists: nobody in the Agency has ever
    # known the President's name, and it is printed on a driving licence.
    ("The wallet", "A driving licence",
     "HALE, RICHARD. 11 Halloran Ridge Road, Los Angeles. "
     "DOB 03/02/1961. No Agency identification of any kind, anywhere in it.",
     None, "clue"),
    ("The wallet", "A doctor's card",
     "SAMUEL PRICE, MD · Internal Medicine · By appointment only. "
     "A private physician, carried loose. Not the Agency's.",
     None, "clue"),
    ("The wallet", "A photograph, not recent",
     "Two men on a dock, neither looking at the camera. One is him, twenty "
     "years younger. The other has his back half turned.",
     None, "clue"),
    ("The wallet", "A service call, unpaid",
     "CASCADE GATE & FENCE. Gate motor, no charge, under warranty. Second "
     "visit. Dated 10 December, engineer's initials only.",
     None, "note"),
]


# Shown on the fourth go of five, by open_device(). It names no number. It
# says only that the number is somewhere they have already been, and that it
# is in two places: written down in his notes and typed out in his messages.
LAPTOP_LATE_HINT = (
    "It is in the phone twice. He wrote it down once, and he typed it out "
    "once."
)


# Ported from src/app/preview/device/page.tsx, where this content was written.
# (contact, meta, [(is_them, body, sent_label)])
THREADS = [
    ("Adrian Blake", "+1 703 555 0119", [
        (False, "Happy birthday, Adrian.", "00:02"),
        (True, "you remembered", "00:04"),
        (False, "13.11.84. I've never forgotten it.", "00:05"),
        (True, "go to bed sir", "00:06"),
        (False, "Soon. Just need to get something down in writing first.", "00:11"),
    ]),
    ("Victoria Morgan", "Head of Operations", [
        (True, "carter's back", "Tue 19:40"),
        (True, "dulles, own passport", "Tue 19:41"),
        (False, "His own passport? Coming from over there?", "Tue 19:52"),
        (True, "yeah", "Tue 19:53"),
        (False, "Keep this between us.", "Tue 20:04"),
        (True, "ok", "Tue 20:04"),
    ]),
    ("Marcus Reed", "Director of Tactical Operations", [
        (True, "audit's done, everything's signed back in", "Mon 08:15"),
        (False, "Everything?", "Mon 09:31"),
        (True, "everything we went out with, yeah", "Mon 09:33"),
        (True, "want me to send over the sheet?", "Mon 09:33"),
    ]),
    ("Daniel Carter", "Director of International Affairs", [
        (True, "just landed. nothing that can't wait until thurs", "Tue 17:22"),
        (False, "Where exactly did you fly in from, Daniel?", "Tue 21:10"),
    ]),
    ("Ethan Cole", "Director of Cyber Operations", [
        (True, "we need to talk. not over the phone", "Thu 14:20"),
        (False, "Thursday.", "Thu 14:46"),
        (True, "it can't wait", "Thu 14:47"),
        (False, "Thursday, Ethan.", "Thu 18:02"),
    ]),
    ("Ethan — personal", "+1 571 555 0142", [
        (True, "think someone's been screwing with my machine", "01:44"),
        (True, "call me as soon as you see this", "01:45"),
        (True, "please", "01:51"),
    ]),
    ("Cascade Gate & Fence", "+1 818 555 0186", [
        (True, "Morning! Just confirming Thursday between 8-10am to fix the gate motor?", "Mon 11:02"),
        (False, "Thursday works fine.", "Mon 11:30"),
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

# Notes on the phone. (title, body, edited_label, password, lock_hint)
#
# A note with a password is withheld by open_device() until it is typed: the
# body is not in the payload, so the words have not reached the browser. It is
# optional by design and nothing in the case depends on what is in one.
#
# A man who keeps his numbers on his phone and never keeps the real one. The
# rule is checkable without guessing: the gate code in here is one day on from
# the one he gives Facilities in his own traffic, so a team can prove the
# habit before spending an attempt on the laptop.
NOTES = [
    # Keyed on HS-40117 — Blake's service number, which is also the answer to
    # his medical record. A team has it from Cole's notes on Console C-06, two
    # arcs after they pick the phone up, so this is a lock they come back to.
    #
    # Nothing depends on it. What it pays out is the WHY: the succession, in
    # Hale's own shorthand, the week he went dark. Adrian has been kept off
    # every page for twenty-three years (his file opens in 2003, aged 19);
    # Samuel Price is the private doctor in the wallet and on Blake's record.
    # The last line is a pointer, not an answer: "D." is Daniel Carter, back
    # on Tuesday 8 December, still fishing about the succession — the same
    # thing Cole says he came to talk about on Wednesday. It does not name the
    # shooter, the rifle or the night, and a team who never opens it can
    # still name Carter.
    ("the letter",
     "the letter\n\n"
     "in the safe at the office, not here. do not leave it to a lawyer\n\n"
     "tell Adrian first. he should hear it from me and not from a list\n"
     "with his name suddenly on it\n\n"
     "twenty-three years of keeping him off every page, and the keeping\n"
     "is the part he will not forgive me for\n\n"
     "Samuel says put it in writing while there is still somebody to\n"
     "argue with about it\n\n"
     "if the four hear it before he does they will each make it about\n"
     "themselves\n\n"
     "D. asked about the list again on Tuesday. told him there isn't one.\n"
     "he didn't believe me",
     None, "HS-40117", "Two letters and five digits. Somebody's service number."),
    ("never the day itself",
     "never the day itself\n\n"
     "gate      190372\n"
     "store 4   230917\n"
     "safe      260558\n"
     "AB        131184\n"
     "bike      0184\n"
     "car       7742",
     "14 Nov"),
    ("Thursday",
     "Thursday\n\n"
     "gate motor, 8-10\n"
     "call Jean back\n"
     "flowers — Friday, before 11\n"
     "cancel the car",
     "Thu"),
    ("lake house",
     "lake house\n\n"
     "gutters\n"
     "boat out before the frost\n"
     "someone about the road",
     "Nov"),
    ("milk, coffee, batteries (AA)",
     "milk, coffee, batteries (AA)\n"
     "bin bags\n"
     "the good bread if they have it",
     "Sun"),
]

# (from_name, from_addr, to_addr, subject, body, sent_label, unread)
EMAILS = [
    # The lead on Cole. Without this there is nothing pointing a team at his
    # suspension, and the request that opens arc five has no reason to be
    # asked. It says a result exists and is being kept off the file; it does
    # not say what the result was.
    ("Kwame Osei, MD", "osei.k@cia.gov", "hale.r@cia.gov",
     "C-06 — Wednesday night",
     "Richard,\n\nThe toxicology screen came back positive. I have not "
     "entered it into his official record, and I won't until you tell me "
     "to.\n\nHe keeps asking what he was tested for. I haven't answered. He "
     "doesn't seem to be acting, for whatever my opinion is worth.\n\nHow do "
     "you want to handle this?",
     "Thu 07:46", True),
    ("Richard Hale", "hale.r@cia.gov", "osei.k@cia.gov",
     "Re: C-06 — Wednesday night",
     "Nothing goes on his record. Suspend him effective today and tell him "
     "the cause remains classified with my office.\n\nIf he pushes, tell him "
     "the file is under internal review.",
     "Thu 09:58", True),
    ("Richard Hale", "hale.r@cia.gov", "legal-private@cia.gov",
     "the envelope",
     "Jean,\n\nDon't pass the attached around, and don't tuck it away anywhere "
     "clever. Nothing has changed since 2019.\n\nOpen it the day after I'm "
     "gone. Not a moment before.\n\nR",
     "23:41", True),
    ("Daniel Carter", "carter.d@cia.gov", "hale.r@cia.gov",
     "Re: your travel",
     "Richard,\n\nThere's nothing I'd put in writing, and nothing that can't "
     "wait until Thursday.\n\nI know exactly how it looks. We haven't had an "
     "embassy there in six years, which is the exact reason someone needs to "
     "keep talking to them.\n\nDan",
     "Tue 17:30", True),
    ("Executive Office", "exec-office@cia.gov", "all-directors@cia.gov",
     "Friday 9am — room change",
     "Friday's directorate meeting has moved to the 6th floor conference room. "
     "Same time.\n\nThe usual room is being recarpeted, of all things. Sorry "
     "for the runaround.\n\nPriya",
     "Tue 11:45", False),
    ("Security Training", "no-reply@training.cia.gov", "hale.r@cia.gov",
     "Reminder: annual refresher overdue (3rd notice)",
     "Our records show your annual security refresher is overdue.\n\nThe module "
     "takes about 40 minutes and can be completed at any workstation. Please "
     "complete it by the end of the month.\n\nIf you believe you have received "
     "this message in error, reply to this email.",
     "Mon 06:00", False),
    ("Victoria Morgan", "morgan.v@cia.gov", "hale.r@cia.gov",
     "eastern desk",
     "Two more divisions moved up to the line this week. We're still treating "
     "it as posturing, but that intel is eleven days old and I don't feel good "
     "relying on it.\n\nIf Daniel has been sitting in a room with these people, "
     "I need to know what was said. Asking strictly from an Ops "
     "standpoint.\n\nV",
     "Tue 09:12", False),
    ("Tactical Operations", "no-reply@tacops.cia.gov", "hale.r@cia.gov",
     "Q4 reconciliation closed",
     "The Q4 reconciliation is now closed. All gear is accounted for.\n\nJust a "
     "reminder: Tier III equipment stays with the teams and cannot leave "
     "without Director Reed's explicit signature for a sanctioned op.\n\nNo "
     "action required on your end.\n\n— TacOps Automated Systems",
     "Mon 08:02", False),
    ("Dolores Ntim", "ntim.d@cia.gov", "floor-4-all@cia.gov",
     "Marjorie's last day!!",
     "After 31 years (!!) Marjorie is finally getting out of here.\n\nCake in "
     "the 4th floor kitchen Friday at 3. Card is going around with me — come "
     "find me if you haven't signed it yet.\n\nNo gifts, she was very firm "
     "about that, but she also said that twice, so.\n\nDee",
     "Wed 15:08", False),
    ("Facilities", "no-reply@facilities.cia.gov", "all-directors@cia.gov",
     "Residence cover Thursday night",
     "All,\n\nSecurity coverage at the residence will drop between 22:00 "
     "Thursday and 04:00 Friday due to a training rotation. Everything returns "
     "to normal Friday morning.\n\nNo visitors are scheduled.\n\nFacilities",
     "Mon 16:20", False),
]

# (folder, name, kind, body, image_url, size_label)
#
# Four of the six are filed AB-. Blake is in all four of those and in neither
# of the others, and nothing says so out loud — the naming is the clue.
FILES = [
    ("Photographs", "AB-2009-langley.jpg", "image", None,
     "/photos/ab-2009-langley.png", "1.4 MB"),
    ("Photographs", "AB-2003-first-day.jpg", "image", None,
     "/photos/ab-2003-first-day.png", "1.9 MB"),
    ("Photographs", "AB-2011-outside-hq.jpg", "image", None,
     "/photos/ab-2011-outside-hq.png", "1.8 MB"),
    ("Photographs", "AB-2016-function.jpg", "image", None,
     "/photos/ab-2016-function.png", "1.9 MB"),
    ("Photographs", "dinner-oct.jpg", "image", None,
     "/photos/dinner-oct.png", "2.0 MB"),
    ("Photographs", "tahoe.jpg", "image", None,
     "/photos/tahoe.png", "2.1 MB"),
    ("Photographs", "about-these.txt", "doc",
     "The four of us, and the kid standing on the end.\n\n"
     "Twenty-five, and he'd already figured out what the rest of them were "
     "up to.",
     None, "1 KB"),
]


def emit_devices(w) -> dict[str, str]:
    """Hale's phone and laptop."""
    phone, laptop = uid("0008", 1), uid("0008", 2)
    w("-- 4. Hale's phone and laptop -------------------------------------------")
    w("insert into public.devices")
    w("  (id, storyline_id, kind, label, owner_name, lock_hint, password,")
    w("   case_sensitive, max_attempts, sort_order, late_hint)")
    w("values")
    w(f"  ({q(phone)}::uuid, {q(STORYLINE_ID)}::uuid, 'phone', {q('Hale — phone')},")
    w(f"   {q('Richard Hale')}, {q('Four digits.')}, {q('0361')},")
    w(f"   false, 5, 20, null),")
    w(f"  ({q(laptop)}::uuid, {q(STORYLINE_ID)}::uuid, 'laptop', {q('Hale — laptop')},")
    w(f"   {q('Richard Hale')}, {q('Six digits. He wrote his down.')},")
    w(f"   {q('131184')}, false, 5, 21, {q(LAPTOP_LATE_HINT)})")
    w("on conflict (id) do update set")
    w("  storyline_id = excluded.storyline_id, kind = excluded.kind,")
    w("  label = excluded.label, owner_name = excluded.owner_name,")
    w("  lock_hint = excluded.lock_hint, password = excluded.password,")
    w("  case_sensitive = excluded.case_sensitive,")
    w("  max_attempts = excluded.max_attempts, sort_order = excluded.sort_order,")
    w("  late_hint = excluded.late_hint;")
    w("")
    # Contents are replaced wholesale: they are text, and nothing keys off them.
    w(f"delete from public.device_threads where device_id = {q(phone)}::uuid;")
    w(f"delete from public.device_calls   where device_id = {q(phone)}::uuid;")
    w(f"delete from public.device_notes   where device_id = {q(phone)}::uuid;")
    w(f"delete from public.device_emails  where device_id = {q(laptop)}::uuid;")
    w(f"delete from public.device_files   where device_id = {q(laptop)}::uuid;")
    for tn, (name, meta, messages) in enumerate(THREADS, start=1):
        tid = uid("0009", tn)
        w("insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)")
        w(f"values ({q(tid)}::uuid, {q(phone)}::uuid, {q(name)}, {q(meta)}, {tn});")
        for mn, (them, body, when) in enumerate(messages, start=1):
            w("insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)")
            w(f"values ({q(tid)}::uuid, {'true' if them else 'false'}, {q(body)}, {q(when)}, {mn});")
    for nn, note in enumerate(NOTES, start=1):
        title, body, when = note[0], note[1], note[2]
        pw   = note[3] if len(note) > 3 else None
        hint = note[4] if len(note) > 4 else None
        w("insert into public.device_notes")
        w("  (device_id, title, body, edited_label, sort_order, password, lock_hint)")
        w(f"values ({q(phone)}::uuid, {q(title)}, {q(body)}, {q(when)}, {nn},")
        w(f"        {q(pw)}, {q(hint)});")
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

def emit_evidence(w, folder_ids) -> None:
    """Photographs in the evidence drawer, hung off the folder they belong to."""
    w("-- 4b. Evidence --------------------------------------------------------")
    ids = [uid("000b", n) for n, _ in enumerate(EVIDENCE, start=1)]
    all_ids = ", ".join(f"{q(i)}::uuid" for i in ids) or "null"
    w("-- Evidence cut from the case.")
    w(f"delete from public.evidence where id not in ({all_ids})")
    w(f"  and folder_id in (select id from public.folders where id in (")
    w("    " + ", ".join(f"{q(folder_ids[t])}::uuid"
                         for t in sorted({e[0] for e in EVIDENCE})) + "));")
    for n, (folder, title, body, image, kind) in enumerate(EVIDENCE, start=1):
        if folder not in folder_ids:
            sys.exit(f"Evidence {title!r} hangs off {folder!r}, which is no folder.")
        w("insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)")
        w(f"values ({q(uid('000b', n))}::uuid, {q(folder_ids[folder])}::uuid,")
        w(f"        {q(title)}, {q(body)}, {q(image)}, {q(kind)}, {n})")
        w("on conflict (id) do update set")
        w("  folder_id = excluded.folder_id, title = excluded.title,")
        w("  body = excluded.body, image_url = excluded.image_url,")
        w("  kind = excluded.kind, sort_order = excluded.sort_order;")
    w("")


def emit_requests(w, requests, folder_ids, lock_ids, device_ids, slide_ns,
                  warnings) -> None:
    """The request desk: what may be asked, and what the Agency says back."""
    w("-- 8. The request desk ------------------------------------------------")

    # Prefix "000a" is the requests’. It used to be "0008", which is the
    # devices’ — so the first two requests carried the phone’s and the
    # laptop’s ids exactly. Nothing joined the two tables, so nothing broke,
    # but an id is supposed to name one thing in this case and those named two.
    dupes = [l for l in {r["label"] for r in requests}
             if sum(1 for r in requests if r["label"] == l) > 1]
    if dupes:
        sys.exit("Two requests share a label, and a label is how they are "
                 f"referred to: {dupes[0]!r}.")
    ids = {r["label"]: uid("000a", r["n"]) for r in requests}
    # The menu order. Ten apart, so a request "listed after" another can sit
    # just behind it without its id (which is its place in the document)
    # changing.
    by_label = {r["label"]: r for r in requests}
    def menu_order(r, seen=()):
        after = r["listed_after"]
        if not after:
            return r["n"] * 10
        if after not in by_label or after in seen:
            sys.exit(f"Request {r['label']!r} is listed after {after!r}, which is no request.")
        return menu_order(by_label[after], seen + (r["label"],)) + 1
    all_ids = ", ".join(f"{q(i)}::uuid" for i in ids.values()) or "null"
    w("-- Requests cut from the menu.")
    w("delete from public.storyline_requests")
    w(f" where storyline_id = {q(STORYLINE_ID)}::uuid and id not in ({all_ids});")
    w("")

    # A request that comes after another is written after it, whatever order
    # the document has them in. Otherwise the foreign key refuses the seed on
    # an empty database.
    ordered, placed = [], set()
    def place(r, seen=()):
        if r["label"] in placed:
            return
        if r["label"] in seen:
            sys.exit(f"Request {r['label']!r} ends up coming after itself.")
        if r["after"] in by_label:
            place(by_label[r["after"]], seen + (r["label"],))
        placed.add(r["label"])
        ordered.append(r)
    for r in requests:
        place(r)

    for r in ordered:
        rid = ids[r["label"]]
        beat_ref = "null"
        if r["from_slide"]:
            n = re.search(r"\d+", r["from_slide"])
            if not n:
                sys.exit(f"Request {r['label']!r}: 'Available from' needs a slide number.")
            # The seed deletes beats that have been cut from the deck, so a
            # request pointing at one would take the whole transaction down
            # with a foreign key error instead of a sentence.
            if int(n.group()) not in slide_ns:
                sys.exit(f"Request {r['label']!r} waits on slide {n.group()}, "
                         "which is not in the deck.")
            beat_ref = f"{q(uid('0007', int(n.group())))}::uuid"
        after_ref = "null"
        if r["after"]:
            if r["after"] not in ids:
                sys.exit(f"Request {r['label']!r} comes after {r['after']!r}, which is no request.")
            after_ref = f"{q(ids[r['after']])}::uuid"

        w(f"-- {r['label']}  [{'granted' if r['granted'] else 'denied'} · {r['status']}]")
        w("insert into public.storyline_requests")
        w("  (id, storyline_id, label, is_granted, response,")
        w("   available_from_beat_id, requires_request_id, interview_folder_id,")
        w("   counts_as, sort_order)")
        w(f"values ({q(rid)}::uuid, {q(STORYLINE_ID)}::uuid,")
        w(f"        {q(r['label'])}, {'true' if r['granted'] else 'false'},")
        w(f"        {q(r['response'])},")
        person_ref = "null"
        if r["interview"]:
            if r["interview"] not in folder_ids:
                sys.exit(f"Request {r['label']!r} interviews {r['interview']!r}, who is no folder.")
            person_ref = f"{q(folder_ids[r['interview']])}::uuid"
        w(f"        {beat_ref}, {after_ref}, {person_ref},")
        w(f"        {q(r['counts_as'])}, {menu_order(r)})")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, label = excluded.label,")
        w("  is_granted = excluded.is_granted, response = excluded.response,")
        w("  available_from_beat_id = excluded.available_from_beat_id,")
        w("  requires_request_id = excluded.requires_request_id,")
        w("  interview_folder_id = excluded.interview_folder_id,")
        w("  counts_as = excluded.counts_as,")
        w("  sort_order = excluded.sort_order;")
        if r["status"] != "approved":
            warnings.append(f"request '{r['label']}' is still a {r['status']}")
        if r["releases"] and not r["granted"]:
            sys.exit(f"Request {r['label']!r} is denied but releases something.")
        # submit_request() spends the arc’s interview before it looks at the
        # answer, so a refused interview would cost a team the arc and tell
        # them nothing. See supabase/schema-v30.sql.
        if r["interview"] and not r["granted"]:
            sys.exit(f"Request {r['label']!r} interviews somebody but is "
                     "denied. An interview request has to be granted.")

    if ids:
        w(f"delete from public.request_folder_releases where request_id in ({all_ids});")
        w(f"delete from public.request_lock_releases   where request_id in ({all_ids});")
        w(f"delete from public.request_device_releases where request_id in ({all_ids});")
    for r in requests:
        rid = ids[r["label"]]
        for name in r["releases"]:
            if name in folder_ids:
                w("insert into public.request_folder_releases (request_id, folder_id)")
                w(f"values ({q(rid)}::uuid, {q(folder_ids[name])}::uuid);")
            elif name in lock_ids:
                w("insert into public.request_lock_releases (request_id, lock_id)")
                w(f"values ({q(rid)}::uuid, {q(lock_ids[name])}::uuid);")
            elif name in device_ids:
                w("insert into public.request_device_releases (request_id, device_id)")
                w(f"values ({q(rid)}::uuid, {q(device_ids[name])}::uuid);")
            else:
                sys.exit(f"Request {r['label']!r} releases {name!r}, which nothing is called.")
    w("")


def write_answer_key(slides, requests) -> None:
    """A run sheet for whoever is in the room: every answer, and the chains.

    Generated on every build so it cannot drift from the case. Edit the case,
    not this file.
    """
    L = []
    w = L.append
    w("# Answer key — Case 02")
    w("")
    w("**Generated by `supabase/build-case-02-seed.py`. Do not edit by hand.**")
    w("")
    w("For the person running the room. Everything a team can be stuck on, "
      "what the answer is, where it lives, and the one line to give them.")
    w("")
    w("---")
    w("")
    w("## The locks")
    w("")
    for lk in LOCKS:
        src, nudge = LOCK_SOURCE.get(lk["title"], ("⟨OPEN⟩", "⟨OPEN⟩"))
        tries = ("unlimited" if lk["max_attempts"] > 20
                 else f"{lk['max_attempts']} tries")
        w(f"### {lk['title']}")
        w("")
        w(f"- **Answer:** `{lk['solution']}`  ({tries})")
        w(f"- **Asks:** {lk['prompt'].splitlines()[0]}")
        w(f"- **Answer lives in:** {src}")
        w(f"- **If they are stuck:** {nudge}")
        w("")

    w("## The two devices in the house")
    w("")
    w("### The phone")
    w("")
    w("- **Code:** `0361` (5 tries). His date of birth, on the licence in "
      "the wallet, which the same slide hands over: `DOB 03/02/1961`. It is "
      "the month and the year — the first field and the last — with the day "
      "dropped.")
    w("- **Hint shown:** Four digits.")
    w("- **What they will try first:** `0302`, `0203`, `1961`. Nothing tells "
      "them to drop the day, so most teams spend two or three of their five "
      "goes before they get there. Watch for a team at two left.")
    w("- **The nudge:** *\"A Californian licence puts the month first. Read "
      "the first part and the last part.\"*")
    w("- The notes app is the third icon.")
    w("")
    w("### The locked note in the phone")
    w("")
    w("- **Key:** `HS-40117`. Blake's service number, the same answer as "
      "Blake's medical record, so they can only open it once they have had "
      "the Console C-06 reward — two arcs after they pick the phone up.")
    w("- **Hint shown:** Two letters and five digits. Somebody's service "
      "number.")
    w("- **Tries:** unlimited. Guessing costs them nothing.")
    w("- **Nothing depends on it.** It pays out the motive in Hale's own "
      "words — twenty-three years of keeping Adrian off every page, a letter "
      "naming him in the office safe — and one pointer: \"D. asked about "
      "the list again on Tuesday\". D. is Daniel Carter, home that Tuesday. "
      "It names nobody as the shooter; a team who never opens it can still "
      "win.")
    w("- They will see it locked in arc three and ask what it is. The honest "
      "answer is that they cannot open it yet and should come back.")
    w("")
    w("### The laptop")
    w("")
    w("- **Password:** `131184` (5 tries). Blake's birthday, 13.11.84.")
    w("- **First hint, always shown:** Six digits. He wrote his down.")
    w("- **Second hint, from the fourth try:** it is in the phone twice — "
      "written down in the notes (`AB 131184`) and typed out in Blake's "
      "birthday message.")
    w("")

    w("## The request desk")
    w("")
    w("Granted and refused are both written in advance. A refusal costs them "
      "nothing and stays on the menu.")
    w("")
    w("| Request | Answer | Shows up |")
    w("| --- | --- | --- |")
    for r in requests:
        when = []
        if r["from_slide"]:
            when.append(f"after slide {r['from_slide'].strip().split()[-1]}")
        if r["after"]:
            when.append(f"after *{r['after']}*")
        if r["interview"]:
            when.append(f"spends the arc's interview on **{r['interview']}**")
        w(f"| {r['label']} | {'granted' if r['granted'] else 'refused'} | "
          f"{', '.join(when) or 'from the start'} |")
    w("")

    w("## Rules a team will run into")
    w("")
    w("- **No interviews before slide 11.** The rooms are not on the menu "
      "until that slide releases them, and the slide says so on screen. "
      "Arcs one to three are the case on paper.")
    w("- **Four interviews when slide 11 opens the rooms**, then two at "
      "slide 18 and two at slide 19. Personnel files open at slide 12, one "
      "per stage. A person already questioned can be asked for again in a "
      "later stage, at the cost of an interview.")
    w("- **One personnel file per arc**, from slide 7. A file and an "
      "interview are rationed separately, so pulling a file does not cost "
      "them a room.")
    w("- **A refused interview is not recorded.** They keep the name and can "
      "ask again in the next arc.")
    w("- **The slides hold the desk.** While a slide they have not read is "
      "waiting, the terminal shows nothing. They read first.")
    w("- **A solved lock usually fires a slide.** The lock screen tells them "
      "to go and read it.")
    w("")

    w("## Scoring")
    w("")
    w("- A lock is 10 on the first go and 5 on the last one it allows, "
      "sliding between. Never opened is 0. Tries count for the room, both "
      "players together.")
    w("- Naming the right person at the end is 25.")
    w("- You can add or take away points by hand in the Control Room.")
    w("")

    w("## The answer")
    w("")
    w(f"**{CULPRIT}.** Reed is the loud wrong one and Blake is the quiet "
      "wrong one.")
    w("")

    out = DOCS / "09-answer-key.md"
    out.write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)}")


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
    w("-- Run AFTER schema-v30.sql (interviews by request), which needs v25-v29.")
    w("-- Every row has a fixed id and upserts, so running it twice is safe.")
    w("--")
    w("-- The storyline is seeded UNPUBLISHED: the deck is not finished yet.")
    w("")
    w("begin;")
    w("")

    # Storyline ------------------------------------------------------------
    w("-- 1. The storyline ---------------------------------------------------")
    w("insert into public.storylines")
    w("  (id, title, blurb, is_published, sort_order, theme,")
    w("   interview_picks_per_round, file_picks_per_round)")
    w(f"values ({q(STORYLINE_ID)}::uuid,")
    w(f"        {q('Falling Star')},")
    w(f"        {q('The President of the Agency is a man nobody has met. This morning he stopped answering.')},")
    w("        false, 2, 'cyber_cia', 1, 1)")
    w("on conflict (id) do update set")
    w("  title = excluded.title, blurb = excluded.blurb,")
    # Never unpublish a case that is already on the menu. Re-running the seed
    # to fix a line of dialogue used to take Falling Star away from players,
    # because start_session() refuses an unpublished story.
    w("  sort_order = excluded.sort_order,")
    w("  theme = excluded.theme,")
    w("  interview_picks_per_round = excluded.interview_picks_per_round,")
    w("  file_picks_per_round = excluded.file_picks_per_round;")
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
        w("   interview_group, interview_intro, interview_figure_url,")
        w("   interview_room_url, interview_summary, interview_decline,")
        w("   sort_order)")
        w(f"values ({q(fid)}::uuid, {q(STORYLINE_ID)}::uuid,")
        w(f"        {q(folder['title'])}, {q(folder['subject'])},")
        w(f"        {q(folder['kind'])}, {q(folder['cover_label'])},")
        w(f"        {'true' if folder['is_suspect'] else 'false'},")
        w(f"        {q(folder['interview_group'])}, {q(folder['interview_intro'])},")
        w(f"        {q(folder['interview_figure_url'])}, {q(folder['interview_room_url'])},")
        w(f"        {q(folder['interview_summary'])},")
        w(f"        {q(folder['interview_decline'])}, {n})")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, title = excluded.title,")
        w("  subject = excluded.subject, kind = excluded.kind,")
        w("  cover_label = excluded.cover_label, is_suspect = excluded.is_suspect,")
        w("  interview_group = excluded.interview_group,")
        w("  interview_intro = excluded.interview_intro,")
        w("  interview_figure_url = excluded.interview_figure_url,")
        w("  interview_room_url = excluded.interview_room_url,")
        w("  interview_summary = excluded.interview_summary,")
        w("  interview_decline = excluded.interview_decline,")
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
            w("insert into public.interview_questions")
            w("  (id, folder_id, sort_order, question, answer, hidden)")
            w(f"values ({q(qid)}::uuid, {q(fid)}::uuid, {qn},")
            w(f"        {q(qu['question'])},")
            w(f"        {q(qu['answer'])}, {str(qu['hidden']).lower()})")
            w("on conflict (id) do update set folder_id = excluded.folder_id,")
            w("  sort_order = excluded.sort_order, question = excluded.question,")
            w("  answer = excluded.answer, hidden = excluded.hidden;")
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
    # v28 counted interviews per arc instead of per group, and v30 moved the
    # asking to the request desk. Nothing reads storyline_interview_groups any
    # more. The names stay in the folder files as a label for the author.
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
    emit_evidence(w, folder_ids)

    # The answer ---------------------------------------------------------------
    w("-- 5. Who did it. Admin-only; settle_case() reads it. -------------------")
    w("insert into public.storyline_solutions")
    w("  (storyline_id, culprit_folder_id, closing_text)")
    w(f"values ({q(STORYLINE_ID)}::uuid, {q(folder_ids[CULPRIT])}::uuid,")
    w(f"        {q(CLOSING_TEXT)})")
    w("on conflict (storyline_id) do update set")
    w("  culprit_folder_id = excluded.culprit_folder_id,")
    w("  closing_text = excluded.closing_text;")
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
        w("   trigger_minutes, trigger_lock_id, opens_accusation,")
        w("   advances_interview_round, grants_interviews)")
        w(f"values ({q(bid)}::uuid, {q(STORYLINE_ID)}::uuid, {s['n']},")
        w(f"        {q(s['title'])},")
        w(f"        {q(s['narration'])},")
        w(f"        '{kind}', null, {lock_ref},")
        w(f"        {'true' if s['opens_accusation'] else 'false'},")
        w(f"        {'true' if s['turns_round'] else 'false'},")
        w(f"        {s['interviews'] if s['interviews'] is not None else 'null'})")
        w("on conflict (id) do update set")
        w("  storyline_id = excluded.storyline_id, sort_order = excluded.sort_order,")
        w("  title = excluded.title, narration = excluded.narration,")
        w("  trigger_kind = excluded.trigger_kind,")
        w("  trigger_lock_id = excluded.trigger_lock_id,")
        w("  opens_accusation = excluded.opens_accusation,")
        w("  advances_interview_round = excluded.advances_interview_round,")
        w("  grants_interviews = excluded.grants_interviews;")
        if s["status"] != "approved":
            warnings.append(f"slide {s['n']} ({s['title']}) is still a {s['status']}")
    w("")

    # A slide cut from the deck has to leave the database too, or it keeps
    # firing in a room that was seeded before the cut.
    ids_sql = ", ".join(f"{q(b)}::uuid" for b in beat_ids)
    w("-- Slides that have been cut from the deck.")
    w("delete from public.storyline_beats")
    w(f" where storyline_id = {q(STORYLINE_ID)}::uuid and id not in ({ids_sql});")
    w("")

    # Releases -------------------------------------------------------------------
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
    emit_requests(w, parse_requests(), folder_ids, lock_ids, device_ids,
                  {s["n"] for s in slides}, warnings)

    w("")
    w("commit;")
    w("")
    w("-- Check what landed:")
    w(f"--   select title, is_published, theme from public.storylines where id = {q(STORYLINE_ID)};")
    w(f"--   select sort_order, title, trigger_kind from public.storyline_beats where storyline_id = {q(STORYLINE_ID)} order by sort_order;")

    text = "\n".join(out) + "\n"
    opens.extend(("case-02-seed.sql", s) for s in OPEN.findall(text))
    OUT.write_text(text, encoding="utf-8")

    write_answer_key(slides, parse_requests())
    print(f"wrote {OUT.relative_to(ROOT)}")
    n_q = sum(len(f["questions"]) for _, f, _ in parsed)
    n_r = sum(len(x["replies"]) for _, f, _ in parsed for x in f["questions"])
    print(f"  {n_q} interview questions, {n_r} replies")
    print(f"  {len(parsed)} folders, {sum(len(p) for _, _, p in parsed)} pages, "
          f"{len(LOCKS)} locks, 2 devices, {len(slides)} slides, "
          f"{len(parse_requests())} requests, {len(EVIDENCE)} evidence")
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
