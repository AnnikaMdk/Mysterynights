#!/usr/bin/env python3
"""Build the Case 03 seed from the case pack in docs/case-03/.

    python supabase/build-case-03-seed.py

Writes supabase/case-03-seed.sql: Platform 9. That's the
storyline, folders and pages, interviews (with their gates, schema-v76),
locks, the four devices, the slides and what they release, and the request
desk. Needs schema-v76.sql.

The markdown is the source of truth. Edit docs/case-03/ and run this again.
Every row has a fixed id and upserts, so running the SQL twice is safe. The
storyline is seeded UNPUBLISHED.

Interview questions can carry, under their heading:

    - Needs: <title> · flag act3 · asked <question>   (all must hold)
    - Priority: 2
    - Shows: Slide 15 · Slide 16
    - Gives: <title> · <title>
    - Keywords: word, word
"""

from pathlib import Path
import json
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs" / "case-03"
OUT = ROOT / "supabase" / "case-03-seed.sql"

STORYLINE_ID = "0c3a0001-0000-4000-8000-000000000001"
TITLE = "Platform 9"
BLURB = "Chennai Central, the night the money died. A man in Coupe C, a briefcase on his wrist, and a case nobody wants solved."
THEME = "bazaar"
LOCK_IMAGES = {"The briefcase": "/desk/station/briefcase.webp"}
MAP_IMAGE = "/case-03/railway-map.webp"
SORT_ORDER = 3
FAILURE_TEXT = "Nothing happens."
CULPRIT = "Rao, Prakash"
OPEN = re.compile(r"⟨OPEN[^⟩]*⟩", re.DOTALL)

# "flag actN" in a Needs line means the slide that opens act N has been shown.
ACT_SLIDES = {"act2": 11, "act3": 16, "act4": 20}


def uid(prefix: str, n: int) -> str:
    """A stable id per row, so re-running updates rather than duplicates."""
    return f"0c3a{prefix}-0000-4000-8000-{n:012d}"


def q(text) -> str:
    """Quote a literal the plain SQL way (the Supabase editor needs it)."""
    if text is None:
        return "null"
    return "'" + str(text).replace("'", "''") + "'"


def split_dots(s: str) -> list[str]:
    return [x.strip() for x in s.split("·") if x.strip()]


# ---------------------------------------------------------------------------
# Reading the pack
# ---------------------------------------------------------------------------

META = re.compile(
    r"^- \*\*(Title|Subject|Kind|Cover label|Suspect|Interview group|"
    r"Figure image|Room image|Photo):\*\*\s*(.+)$", re.MULTILINE)
PAGE = re.compile(r"^## Page (\d+)\s*—\s*(.+?)\s*$", re.MULTILINE)
QUESTION = re.compile(r"^### Q(\s*\(held\))?\s*—\s*(.+?)\s*$", re.MULTILINE)
GATE = re.compile(r"^- (Needs|Priority|Shows|Gives|Keywords):\s*(.+)$")


def parse_interview(text: str):
    intro_m = re.search(r"^Intro:\s*(.+)$", text, re.MULTILINE)
    declines_m = re.search(r"^Declines:\s*(.+)$", text, re.MULTILINE)
    questions = []
    marks = list(QUESTION.finditer(text))
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        answer, replies, gates = [], [], {}
        for line in text[m.end():end].strip().splitlines():
            g = GATE.match(line)
            if g:
                gates[g.group(1).lower()] = g.group(2).strip()
            elif line.startswith("- R: "):
                said, _, back = line[5:].partition(" → ")
                if not back:
                    sys.exit(f"Reply without ' → ': {line!r}")
                replies.append((said.strip(), back.strip()))
            elif not line.startswith("Declines:"):
                answer.append(line)
        questions.append({
            "question": m.group(2).strip(),
            "answer": "\n".join(answer).strip(),
            "replies": replies,
            "hidden": bool(m.group(1)),
            "gates": gates,
        })
    declines = [d.strip() for d in declines_m.group(1).split("/")] if declines_m else []
    return (intro_m.group(1).strip() if intro_m else None), questions, declines


def file_photo(room: str | None) -> str | None:
    """The file-page portrait made from an interview photograph, if there is one."""
    if not room or OPEN.search(room):
        return None
    name = Path(room).name
    here = Path(__file__).resolve().parent.parent / "public" / "case-03" / "file-photos" / name
    return f"/case-03/file-photos/{name}" if here.exists() else None


def parse_folder(path: Path):
    text = path.read_text(encoding="utf-8")
    text, _, interview = text.partition("\n## Interview")
    intro, questions, declines = parse_interview(interview) if interview else (None, [], [])
    meta = {k.lower().replace(" ", "_"): v.strip() for k, v in META.findall(text)}
    kind = meta.get("kind", "topic")
    figure = meta.get("figure_image")
    room = meta.get("room_image")
    folder = {
        "title": meta.get("title", path.stem),
        "subject": meta.get("subject"),
        # The app has two kinds of folder: a person, or anything else.
        "kind": "person" if kind == "person" else "topic",
        "cover_label": meta.get("cover_label"),
        "is_suspect": meta.get("suspect", "no").lower() == "yes",
        "interview_group": meta.get("interview_group"),
        "figure": None if (figure and OPEN.search(figure)) else figure,
        # A whole photograph of them where they are. The room shows it full,
        # in place of the drawn chamber and a cut-out.
        "room": None if (room and OPEN.search(room)) else room,
        # The photograph clipped to the file's first page: its own Photo line,
        # or else the portrait cut from the person's interview photograph
        # (public/case-03/file-photos/, one per person, framed on them).
        "photo": meta.get("photo") or file_photo(room),
        "intro": intro,
        "declines": declines,
        "questions": questions,
    }
    pages = []
    marks = list(PAGE.finditer(text))
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        body = re.sub(r"\n---\s*$", "", text[m.end():end].strip()).strip()
        pages.append({"order": int(m.group(1)), "heading": m.group(2).strip(), "content": body})
    return folder, pages


SLIDE = re.compile(r"^## Slide (\d+)\s*—\s*(.+?)\s*$", re.MULTILINE)
FIELD = re.compile(
    r"^- \*\*(Fires|Releases|Status|Turns the round|Interviews|Opens the accusation):\*\*\s*(.+)$",
    re.MULTILINE)


def parse_slides():
    text = (DOCS / "08-slide-story.md").read_text(encoding="utf-8")
    marks = list(SLIDE.finditer(text))
    slides = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        head, _, narration = text[m.end():end].partition("\n---\n")
        f = {k.lower(): v.strip() for k, v in FIELD.findall(head)}
        slides.append({
            "n": int(m.group(1)),
            "title": m.group(2).strip(),
            "fires": f.get("fires", "ready"),
            "releases": split_dots(f.get("releases", "")),
            "status": f.get("status", "draft"),
            "turns_round": f.get("turns the round", "no").lower().startswith("y"),
            "interviews": int(f["interviews"]) if "interviews" in f else None,
            "opens_accusation": f.get("opens the accusation", "no").lower().startswith("y"),
            "narration": narration.strip(),
        })
    return slides


REQUEST = re.compile(r"^## Request\s*—\s*(.+?)\s*$", re.MULTILINE)
RFIELD = re.compile(
    r"^- \*\*(Answer|Available from|After|Listed after|Releases|Interview|Counts as|Status):\*\*\s*(.+)$",
    re.MULTILINE)


def parse_requests():
    text = (DOCS / "07-requests.md").read_text(encoding="utf-8")
    marks = list(REQUEST.finditer(text))
    requests = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        head, _, response = text[m.end():end].partition("\n---\n")
        response = re.split(r"\n# ", "\n" + response, maxsplit=1)[0]
        f = {k.lower(): v.strip() for k, v in RFIELD.findall(head)}
        answer = f.get("answer", "denied").lower()
        if answer not in ("granted", "denied"):
            sys.exit(f"Request {m.group(1)!r}: answer must be granted or denied.")
        requests.append({
            "n": i + 1,
            "label": m.group(1).strip(),
            "granted": answer == "granted",
            "from_slide": f.get("available from"),
            "after": f.get("after"),
            "releases": split_dots(f.get("releases", "")),
            "interview": f.get("interview"),
            "counts_as": f.get("counts as"),
            "status": f.get("status", "draft"),
            "response": response.strip(),
        })
    return requests


EVIDENCE = re.compile(r"^## Evidence\s*—\s*(.+?)\s*$", re.MULTILINE)
EFIELD = re.compile(r"^- \*\*(File|Kind|Image):\*\*\s*(.+)$", re.MULTILINE)


def parse_evidence():
    path = DOCS / "04-evidence.md"
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8")
    marks = list(EVIDENCE.finditer(text))
    out = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        head, _, body = text[m.end():end].partition("\n---\n")
        f = {k.lower(): v.strip() for k, v in EFIELD.findall(head)}
        out.append({"title": m.group(1).strip(), "file": f.get("file"),
                    "kind": f.get("kind", "clue"), "image": f.get("image"),
                    "body": body.strip() or None})
    return out


def parse_locks():
    scope: dict = {}
    exec((DOCS / "locks.py").read_text(encoding="utf-8"), scope)
    return scope["LOCKS"]


DEVICE = re.compile(r"^## Device\s*—\s*(.+?)\s*$", re.MULTILINE)
SECTION = re.compile(r"^### (.+?)\s*$", re.MULTILINE)


def table_rows(block: str):
    rows = [l for l in block.splitlines() if l.startswith("|")]
    out = []
    for l in rows[2:]:
        out.append([c.strip() for c in l.strip().strip("|").split("|")])
    return out


def parse_devices():
    """05-devices.md: one '## Device — name' per device, '### ...' sections."""
    text = (DOCS / "05-devices.md").read_text(encoding="utf-8")
    marks = list(DEVICE.finditer(text))
    devices = []
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        body = text[m.end():end]
        kind = re.search(r"^- \*\*Kind:\*\*\s*(\w+)", body, re.MULTILINE).group(1)
        owner = re.search(r"^- \*\*Owner:\*\*\s*(.+)$", body, re.MULTILINE).group(1).strip()
        me = set(owner.lower().split())
        d = {"label": m.group(1).strip(), "kind": kind, "owner": owner,
             "threads": [], "calls": [], "notes": [], "emails": [], "files": []}
        secs = list(SECTION.finditer(body))
        for j, s in enumerate(secs):
            send = secs[j + 1].start() if j + 1 < len(secs) else len(body)
            name, block = s.group(1), body[s.end():send].strip()
            block = block.split("\n---")[0].strip()
            if name.startswith("Thread"):
                contact = name.split("—", 1)[1].strip()
                meta = None
                pm = re.match(r"(.+?)\s*\((.+)\)$", contact)
                if pm:
                    contact, meta = pm.group(1).strip(), pm.group(2).strip()
                msgs = []
                for line in block.splitlines():
                    mm = re.match(r"^- (.+?) · (.+?): (.+)$", line)
                    if mm:
                        when, who, said = mm.groups()
                        them = not (set(who.lower().split()) & me)
                        msgs.append((them, said.strip(), when.strip()))
                d["threads"].append((contact, meta, msgs))
            elif name == "Calls":
                for when, contact, direction, length in table_rows(block):
                    # The app knows 'in', 'out' and 'missed'.
                    way = direction.lower()
                    direction = ("missed" if way.startswith("in") and "not answered" in length.lower()
                                 else "in" if way.startswith("in") else "out")
                    d["calls"].append((contact, None, direction, length, when))
            elif name == "Notes":
                for line in block.splitlines():
                    nm = re.match(r"^- \*\*(.+?)\*\*\s*—\s*(.+)$", line)
                    if nm and "🔒" not in nm.group(2):
                        d["notes"].append((nm.group(1), nm.group(2).strip()))
            elif name.startswith("Mail — Inbox"):
                for when, sender, subject, mbody in table_rows(block):
                    d["emails"].append((sender, None, d["owner"], subject, mbody, when))
            elif name.startswith("Mail"):
                head = re.search(r"\*\*To:\*\*\s*(.+?)\s*·\s*\*\*Subject:\*\*\s*(.+?)\s*·", block)
                mbody = block.split("\n", 1)[1].strip() if "\n" in block else ""
                d["emails"].append((d["owner"], None, head.group(1) if head else None,
                                    head.group(2) if head else "Draft", mbody, "Draft"))
            elif name.startswith("Files"):
                fname = name.split("—", 1)[1].strip() if "—" in name else "Files"
                lines = [l for l in block.splitlines() if not OPEN.search(l)]
                if fname == "Files":
                    for line in lines:
                        fm = re.match(r"^(\S+)\s*—\s*(.+)$", line.strip())
                        if fm:
                            d["files"].append(("Documents", fm.group(1), "doc", fm.group(2)))
                else:
                    folder, _, leaf = fname.rpartition("/")
                    d["files"].append((folder.strip() or "Documents", leaf.strip() or fname,
                                       "doc", "\n".join(lines).strip()))
        devices.append(d)
    return devices


# ---------------------------------------------------------------------------
# Writing the seed
# ---------------------------------------------------------------------------

def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parsed = [(p, *parse_folder(p)) for p in sorted((DOCS / "files").glob("*.md"))]
    slides = parse_slides()
    locks = parse_locks()
    devices = parse_devices()
    requests = parse_requests()
    warnings: list[str] = []

    out: list[str] = []
    w = out.append
    w(f"-- Case 03 — {TITLE} (Modern India)")
    w("--")
    w("-- Generated by supabase/build-case-03-seed.py from docs/case-03/.")
    w("-- Edit the pack and run the script again; don't edit this file.")
    w("-- Run AFTER schema-v76.sql. Every row upserts on a fixed id: safe twice.")
    w("-- The storyline is seeded UNPUBLISHED.")
    w("")
    w("begin;")
    w("")

    w("-- 1. The storyline")
    w("insert into public.storylines (id, title, blurb, is_published, sort_order, theme, map_image_url)")
    w(f"values ({q(STORYLINE_ID)}::uuid, {q(TITLE)}, {q(BLURB)}, false, {SORT_ORDER}, {q(THEME)},")
    w(f"  {q(MAP_IMAGE)})")
    w("on conflict (id) do update set title = excluded.title, blurb = excluded.blurb,")
    w("  sort_order = excluded.sort_order, theme = excluded.theme,")
    w("  map_image_url = excluded.map_image_url;")
    w("")

    # Ids first, so a Needs line can name anything in the case.
    folder_ids = {f["title"]: uid("0002", n) for n, (_, f, _) in enumerate(parsed, start=1)}
    lock_ids = {lk["title"]: uid("0006", n) for n, lk in enumerate(locks, start=1)}
    device_ids = {d["label"]: uid("0008", n) for n, d in enumerate(devices, start=1)}
    beat_ids = {s["n"]: uid("0007", s["n"]) for s in slides}
    item_ids = {**folder_ids, **lock_ids, **device_ids}
    for title in item_ids:
        if sum(title in m for m in (folder_ids, lock_ids, device_ids)) > 1:
            sys.exit(f"Two things in the case are called {title!r}.")

    # 2. Folders and pages (interviews come after the locks and devices, so
    # their gates can point at any of them).
    w("-- 2. Folders and their pages")
    for n, (path, f, pages) in enumerate(parsed, start=1):
        fid = folder_ids[f["title"]]
        w(f"-- {f['title']}  (files/{path.name})")
        w("insert into public.folders (id, storyline_id, title, subject, kind, cover_label,")
        w("  is_suspect, interview_group, interview_intro, interview_figure_url,")
        w("  interview_room_url, interview_declines, sort_order)")
        w(f"values ({q(fid)}::uuid, {q(STORYLINE_ID)}::uuid, {q(f['title'])}, {q(f['subject'])},")
        w(f"  {q(f['kind'])}, {q(f['cover_label'])}, {'true' if f['is_suspect'] else 'false'},")
        w(f"  {q(f['interview_group'])}, {q(f['intro'])}, {q(f['figure'])}, {q(f['room'])},")
        w(f"  array[{', '.join(q(d) for d in f['declines'])}]::text[], {n})")
        w("on conflict (id) do update set storyline_id = excluded.storyline_id,")
        w("  title = excluded.title, subject = excluded.subject, kind = excluded.kind,")
        w("  cover_label = excluded.cover_label, is_suspect = excluded.is_suspect,")
        w("  interview_group = excluded.interview_group, interview_intro = excluded.interview_intro,")
        w("  interview_figure_url = excluded.interview_figure_url,")
        w("  interview_room_url = excluded.interview_room_url,")
        w("  interview_declines = excluded.interview_declines, sort_order = excluded.sort_order;")
        for p in pages:
            pid = uid("0003", n * 100 + p["order"])
            photo = f["photo"] if p["order"] == 1 and f["photo"] else None
            w("insert into public.folder_pages (id, folder_id, page_order, heading, content, image_url)")
            w(f"values ({q(pid)}::uuid, {q(fid)}::uuid, {p['order']}, {q(p['heading'])}, {q(p['content'])}, {q(photo) if photo else 'null'})")
            w("on conflict (id) do update set heading = excluded.heading, content = excluded.content,")
            w("  page_order = excluded.page_order, image_url = excluded.image_url;")
        w(f"delete from public.folder_pages where folder_id = {q(fid)}::uuid and page_order > {len(pages)};")
    w("")

    w("-- 3. Locks. Solutions never reach a player.")
    for n, lk in enumerate(locks, start=1):
        lid = lock_ids[lk["title"]]
        # The picture a lock shows on the desk. Without one, the desk draws
        # a padlock.
        img = LOCK_IMAGES.get(lk["title"])
        w("insert into public.locks (id, storyline_id, title, prompt, image_url, kind, code_length, solution,")
        w("  case_sensitive, success_text, failure_text, max_attempts, sort_order)")
        w(f"values ({q(lid)}::uuid, {q(STORYLINE_ID)}::uuid, {q(lk['title'])}, {q(lk['prompt'])}, {q(img) if img else 'null'},")
        w(f"  'text', {len(lk['solution'])}, {q(lk['solution'])}, false, {q(lk['success_text'])},")
        w(f"  {q(FAILURE_TEXT)}, {lk['max_attempts']}, {n})")
        w("on conflict (id) do update set title = excluded.title, prompt = excluded.prompt, image_url = excluded.image_url,")
        w("  kind = excluded.kind, code_length = excluded.code_length, solution = excluded.solution,")
        w("  case_sensitive = excluded.case_sensitive, success_text = excluded.success_text,")
        w("  failure_text = excluded.failure_text, max_attempts = excluded.max_attempts,")
        w("  sort_order = excluded.sort_order;")
    w("")

    w("-- 4. Devices. Each arrives after its own lock opens, so none has a password.")
    for n, d in enumerate(devices, start=1):
        did = device_ids[d["label"]]
        w("insert into public.devices (id, storyline_id, kind, label, owner_name, password,")
        w("  case_sensitive, max_attempts, sort_order)")
        w(f"values ({q(did)}::uuid, {q(STORYLINE_ID)}::uuid, {q(d['kind'])}, {q(d['label'])},")
        w(f"  {q(d['owner'])}, null, false, 5, {20 + n})")
        w("on conflict (id) do update set kind = excluded.kind, label = excluded.label,")
        w("  owner_name = excluded.owner_name, password = excluded.password,")
        w("  sort_order = excluded.sort_order;")
        for t in ("device_threads", "device_calls", "device_notes", "device_emails", "device_files"):
            w(f"delete from public.{t} where device_id = {q(did)}::uuid;")
        for tn, (contact, meta, msgs) in enumerate(d["threads"], start=1):
            tid = uid("0009", n * 100 + tn)
            w("insert into public.device_threads (id, device_id, contact_name, contact_meta, sort_order)")
            w(f"values ({q(tid)}::uuid, {q(did)}::uuid, {q(contact)}, {q(meta)}, {tn});")
            for mn, (them, body, when) in enumerate(msgs, start=1):
                w("insert into public.device_messages (thread_id, is_them, body, sent_label, sort_order)")
                w(f"values ({q(tid)}::uuid, {'true' if them else 'false'}, {q(body)}, {q(when)}, {mn});")
        for cn, (contact, meta, direction, length, when) in enumerate(d["calls"], start=1):
            w("insert into public.device_calls (device_id, contact_name, contact_meta, direction,")
            w("  duration_label, called_label, sort_order)")
            w(f"values ({q(did)}::uuid, {q(contact)}, {q(meta)}, {q(direction)}, {q(length)}, {q(when)}, {cn});")
        for nn, (title, body) in enumerate(d["notes"], start=1):
            w("insert into public.device_notes (device_id, title, body, sort_order)")
            w(f"values ({q(did)}::uuid, {q(title)}, {q(body)}, {nn});")
        for en, (sender, addr, to, subject, body, when) in enumerate(d["emails"], start=1):
            w("insert into public.device_emails (device_id, from_name, from_addr, to_addr, subject,")
            w("  body, sent_label, unread, sort_order)")
            w(f"values ({q(did)}::uuid, {q(sender)}, {q(addr)}, {q(to)}, {q(subject)}, {q(body)},")
            w(f"  {q(when)}, false, {en});")
        for fn, (folder, name, kind, body) in enumerate(d["files"], start=1):
            w("insert into public.device_files (device_id, folder, name, kind, body, sort_order)")
            w(f"values ({q(did)}::uuid, {q(folder)}, {q(name)}, {q(kind)}, {q(body)}, {fn});")
    w("")

    # 5. Interviews, with their gates.
    def needs_json(text: str, questions: list, who: str) -> dict:
        conds = []
        for part in split_dots(text):
            low = part.lower()
            if low.startswith("flag "):
                act = low.split(" ", 1)[1].strip()
                if act not in ACT_SLIDES:
                    sys.exit(f"{who}: unknown flag {part!r} (use act2, act3 or act4).")
                conds.append({"slide_shown": beat_ids[ACT_SLIDES[act]]})
            elif low.startswith("asked "):
                target = part[6:].strip()
                hit = [x for x in questions if x["question"] == target]
                if not hit:
                    sys.exit(f"{who}: 'asked {target}' names no question of this person.")
                conds.append({"asked": hit[0]["id"]})
            elif part in item_ids:
                conds.append({"item_released": item_ids[part]})
            else:
                sys.exit(f"{who}: Needs {part!r}, which nothing in the case is called.")
        return conds[0] if len(conds) == 1 else {"all": conds}

    w("-- 5. Interviews. Gated answers wait for what the room holds (schema-v76).")
    n_q = n_r = n_gated = 0
    for n, (path, f, _) in enumerate(parsed, start=1):
        fid = folder_ids[f["title"]]
        for qn, qu in enumerate(f["questions"], start=1):
            qu["id"] = uid("000d", n * 100 + qn)
        for qn, qu in enumerate(f["questions"], start=1):
            who = f"{f['title']}, {qu['question']!r}"
            g = qu["gates"]
            needs = needs_json(g["needs"], f["questions"], who) if "needs" in g else {}
            actions = []
            if "gives" in g:
                for t in split_dots(g["gives"]):
                    if t not in item_ids:
                        sys.exit(f"{who}: Gives {t!r}, which nothing in the case is called.")
                actions.append({"release": [item_ids[t] for t in split_dots(g["gives"])]})
            for s in split_dots(g.get("shows", "")):
                num = int(re.search(r"\d+", s).group())
                if num not in beat_ids:
                    sys.exit(f"{who}: Shows slide {num}, which is not in the deck.")
                actions.append({"show_slide": beat_ids[num]})
            keywords = [k.strip() for k in g.get("keywords", "").split(",") if k.strip()]
            priority = int(g.get("priority", 0))
            n_gated += bool(needs)
            w("insert into public.interview_questions (id, folder_id, sort_order, question, answer,")
            w("  hidden, needs, actions, priority, keywords)")
            w(f"values ({q(qu['id'])}::uuid, {q(fid)}::uuid, {qn}, {q(qu['question'])}, {q(qu['answer'])},")
            w(f"  {'true' if qu['hidden'] else 'false'}, {q(json.dumps(needs))}::jsonb,")
            w(f"  {q(json.dumps(actions))}::jsonb, {priority},")
            w(f"  array[{', '.join(q(k) for k in keywords)}]::text[])")
            w("on conflict (id) do update set question = excluded.question, answer = excluded.answer,")
            w("  sort_order = excluded.sort_order, hidden = excluded.hidden, needs = excluded.needs,")
            w("  actions = excluded.actions, priority = excluded.priority, keywords = excluded.keywords;")
            for rn, (said, back) in enumerate(qu["replies"], start=1):
                rid = uid("000e", (n * 100 + qn) * 10 + rn)
                w("insert into public.interview_replies (id, question_id, sort_order, reply, response)")
                w(f"values ({q(rid)}::uuid, {q(qu['id'])}::uuid, {rn}, {q(said)}, {q(back)})")
                w("on conflict (id) do update set reply = excluded.reply, response = excluded.response;")
                n_r += 1
            w(f"delete from public.interview_replies where question_id = {q(qu['id'])}::uuid"
              f" and sort_order > {len(qu['replies'])};")
            n_q += 1
        w(f"delete from public.interview_questions where folder_id = {q(fid)}::uuid"
          f" and sort_order > {len(f['questions'])};")
    w("")

    w("-- 5b. Evidence: clues and photos, each hung off its file")
    evidence = parse_evidence()
    ev_ids = [uid("000b", n) for n in range(1, len(evidence) + 1)]
    fids = ", ".join(f"{q(v)}::uuid" for v in folder_ids.values())
    keep = ", ".join(f"{q(e)}::uuid" for e in ev_ids) or "null"
    w(f"delete from public.evidence where folder_id in ({fids}) and id not in ({keep});")
    for n, e in enumerate(evidence, start=1):
        if e["file"] not in folder_ids:
            sys.exit(f"Evidence {e['title']!r} hangs off {e['file']!r}, which is no file.")
        if e["kind"] not in ("photo", "clue", "note"):
            sys.exit(f"Evidence {e['title']!r}: kind must be photo, clue or note.")
        w("insert into public.evidence (id, folder_id, title, body, image_url, kind, sort_order)")
        w(f"values ({q(ev_ids[n - 1])}::uuid, {q(folder_ids[e['file']])}::uuid, {q(e['title'])},")
        w(f"  {q(e['body'])}, {q(e['image'])}, {q(e['kind'])}, {n})")
        w("on conflict (id) do update set folder_id = excluded.folder_id, title = excluded.title,")
        w("  body = excluded.body, image_url = excluded.image_url, kind = excluded.kind,")
        w("  sort_order = excluded.sort_order;")
    w("")

    w("-- 6. Who did it")
    if CULPRIT not in folder_ids:
        sys.exit(f"The culprit {CULPRIT!r} is no folder.")
    ending_a = re.search(r"\*\*A: they named Rao and Menon\.\*\*\n\n((?:> .*\n?)+)",
                         (DOCS / "answer-key.md").read_text(encoding="utf-8"))
    closing = "\n".join(l[2:] for l in ending_a.group(1).strip().splitlines()) if ending_a else None
    w("insert into public.storyline_solutions (storyline_id, culprit_folder_id, closing_text)")
    w(f"values ({q(STORYLINE_ID)}::uuid, {q(folder_ids[CULPRIT])}::uuid, {q(closing)})")
    w("on conflict (storyline_id) do update set culprit_folder_id = excluded.culprit_folder_id,")
    w("  closing_text = excluded.closing_text;")
    warnings.append("the accusation takes one name: Menon, K. as the second name needs app work")
    w("")

    w("-- 7. The slides")
    for s in slides:
        fires, lock_ref = s["fires"], "null"
        if fires.startswith("lock:"):
            name = fires.split(":", 1)[1].strip()
            if name not in lock_ids:
                sys.exit(f"Slide {s['n']} fires on lock {name!r}, which no lock is called.")
            kind, lock_ref = "lock_solved", f"{q(lock_ids[name])}::uuid"
        elif fires == "interview":
            # A lock trigger with no lock never fires by itself; an answer's
            # Shows line puts it up (rule action show_slide).
            kind = "lock_solved"
        elif fires in ("start", "ready"):
            kind = fires
        else:
            sys.exit(f"Slide {s['n']}: unknown trigger {fires!r}.")
        w(f"-- Slide {s['n']}: {s['title']}  [{s['status']}]")
        w("insert into public.storyline_beats (id, storyline_id, sort_order, title, narration,")
        w("  trigger_kind, trigger_lock_id, opens_accusation, advances_interview_round, grants_interviews)")
        w(f"values ({q(beat_ids[s['n']])}::uuid, {q(STORYLINE_ID)}::uuid, {s['n']}, {q(s['title'])},")
        w(f"  {q(s['narration'])}, '{kind}', {lock_ref}, {'true' if s['opens_accusation'] else 'false'},")
        w(f"  {'true' if s['turns_round'] else 'false'},"
          f" {s['interviews'] if s['interviews'] is not None else 'null'})")
        w("on conflict (id) do update set sort_order = excluded.sort_order, title = excluded.title,")
        w("  narration = excluded.narration, trigger_kind = excluded.trigger_kind,")
        w("  trigger_lock_id = excluded.trigger_lock_id, opens_accusation = excluded.opens_accusation,")
        w("  advances_interview_round = excluded.advances_interview_round,")
        w("  grants_interviews = excluded.grants_interviews;")
        if s["status"] != "approved":
            warnings.append(f"slide {s['n']} ({s['title']}) is still a {s['status']}")
    ids_sql = ", ".join(f"{q(b)}::uuid" for b in beat_ids.values())
    w(f"delete from public.storyline_beats where storyline_id = {q(STORYLINE_ID)}::uuid"
      f" and id not in ({ids_sql});")
    w("")

    w("-- 8. What each slide releases")
    for t in ("beat_folder_releases", "beat_lock_releases", "beat_device_releases"):
        w(f"delete from public.{t} where beat_id in ({ids_sql});")
    for s in slides:
        bid = beat_ids[s["n"]]
        for r in s["releases"]:
            if r in folder_ids:
                w(f"insert into public.beat_folder_releases (beat_id, folder_id) values ({q(bid)}::uuid, {q(folder_ids[r])}::uuid);")
            elif r in lock_ids:
                w(f"insert into public.beat_lock_releases (beat_id, lock_id) values ({q(bid)}::uuid, {q(lock_ids[r])}::uuid);")
            elif r in device_ids:
                w(f"insert into public.beat_device_releases (beat_id, device_id) values ({q(bid)}::uuid, {q(device_ids[r])}::uuid);")
            else:
                sys.exit(f"Slide {s['n']} releases {r!r}, which nothing in the case is called.")
    w("")

    w("-- 9. The request desk")
    labels = [r["label"] for r in requests]
    dupes = {l for l in labels if labels.count(l) > 1}
    if dupes:
        sys.exit(f"Two requests share a label: {sorted(dupes)[0]!r}.")
    req_ids = {r["label"]: uid("000a", r["n"]) for r in requests}
    all_req = ", ".join(f"{q(i)}::uuid" for i in req_ids.values()) or "null"
    w(f"delete from public.storyline_requests where storyline_id = {q(STORYLINE_ID)}::uuid"
      f" and id not in ({all_req});")
    for r in requests:
        rid = req_ids[r["label"]]
        beat_ref = "null"
        if r["from_slide"]:
            num = int(re.search(r"\d+", r["from_slide"]).group())
            if num not in beat_ids:
                sys.exit(f"Request {r['label']!r} waits on slide {num}, which is not in the deck.")
            beat_ref = f"{q(beat_ids[num])}::uuid"
        after_ref = "null"
        if r["after"]:
            if r["after"] not in req_ids:
                sys.exit(f"Request {r['label']!r} comes after {r['after']!r}, which is no request.")
            after_ref = f"{q(req_ids[r['after']])}::uuid"
        person_ref = "null"
        if r["interview"]:
            if r["interview"] not in folder_ids:
                sys.exit(f"Request {r['label']!r} interviews {r['interview']!r}, who is no folder.")
            if not r["granted"]:
                sys.exit(f"Request {r['label']!r} is an interview, so it has to be granted.")
            person_ref = f"{q(folder_ids[r['interview']])}::uuid"
        if r["releases"] and not r["granted"]:
            sys.exit(f"Request {r['label']!r} is denied but releases something.")
        w("insert into public.storyline_requests (id, storyline_id, label, is_granted, response,")
        w("  available_from_beat_id, requires_request_id, interview_folder_id, counts_as, sort_order)")
        w(f"values ({q(rid)}::uuid, {q(STORYLINE_ID)}::uuid, {q(r['label'])},"
          f" {'true' if r['granted'] else 'false'}, {q(r['response'])},")
        w(f"  {beat_ref}, {after_ref}, {person_ref}, {q(r['counts_as'])}, {r['n'] * 10})")
        w("on conflict (id) do update set label = excluded.label, is_granted = excluded.is_granted,")
        w("  response = excluded.response, available_from_beat_id = excluded.available_from_beat_id,")
        w("  requires_request_id = excluded.requires_request_id,")
        w("  interview_folder_id = excluded.interview_folder_id, counts_as = excluded.counts_as,")
        w("  sort_order = excluded.sort_order;")
    if req_ids:
        for t in ("request_folder_releases", "request_lock_releases", "request_device_releases"):
            w(f"delete from public.{t} where request_id in ({all_req});")
    for r in requests:
        rid = req_ids[r["label"]]
        for name in r["releases"]:
            if name in folder_ids:
                w(f"insert into public.request_folder_releases (request_id, folder_id) values ({q(rid)}::uuid, {q(folder_ids[name])}::uuid);")
            elif name in lock_ids:
                w(f"insert into public.request_lock_releases (request_id, lock_id) values ({q(rid)}::uuid, {q(lock_ids[name])}::uuid);")
            elif name in device_ids:
                w(f"insert into public.request_device_releases (request_id, device_id) values ({q(rid)}::uuid, {q(device_ids[name])}::uuid);")
            else:
                sys.exit(f"Request {r['label']!r} releases {name!r}, which nothing is called.")
    w("")
    w("commit;")

    text = "\n".join(out) + "\n"
    OUT.write_text(text, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")
    print(f"  {len(parsed)} folders, {n_q} interview questions ({n_gated} gated), {n_r} replies")
    print(f"  {len(locks)} locks, {len(devices)} devices, {len(slides)} slides, {len(requests)} requests")
    opens = sorted({" ".join(o.split()) for o in OPEN.findall(text)})
    if warnings:
        print("\nwarnings:")
        for x in sorted(set(warnings)):
            print(f"  - {x}")
    print(f"\nstill open ({len(opens)}):")
    for o in opens:
        print(f"  - {o}")


if __name__ == "__main__":
    main()
