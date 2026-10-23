# Locks — Case 02

Every answer in one place. The builder (`supabase/build-case-02-seed.py`)
carries the same values; change them there too.

Anything marked ⟨OPEN⟩ is not yet written. A lock with an ⟨OPEN⟩ answer cannot
be solved, so none of them can be played until those are filled in.

---

## Lock 1 — The trace

| Field | Value |
| --- | --- |
| Kind | `text` |
| Max attempts | 999 *(first round: effectively unlimited)* |
| Released by | Slide 6 |
| Opens | Slides 7–10 |

**Solution:** `203.0.113.47` *(documentation range — resolves to nobody real)*

**Success text:** 11 Halloran Ridge Road. The Hollywood Hills, off Mulholland.

---

## Lock 2 — Console C-06

A stack puzzle, under the surface. Released by the first granted request —
the one that asks what Cole was suspended for. It does not arrive with a
slide, because a slide handing it over named the suspension before the laptop
had a chance to point at it.

| Field | Value |
| --- | --- |
| Kind | `text` |
| Max attempts | 5 |

**Prompt**

> **Console C-06 · E. Cole · window journal · recovered**
>
> Each OPEN gives the new window a handle. CLOSE shuts the window on top.
>
> ```
> 21:02  OPEN   w01  mail
> 21:04  OPEN   w02  trace_7
> 21:06  OPEN   w03  notes
> 21:08  CLOSE
> 21:09  OPEN   w04  chat
> 21:11  OPEN   w05  feeds
> 21:13  CLOSE
> 21:14  CLOSE
> 21:15  CLOSE
> 21:17  OPEN   w06  docs
> 21:19  OPEN   w07  trace_7
> 21:22  OPEN   w08  chat
> 21:24  CLOSE
> 21:26  CLOSE
> 21:27  OPEN   w09  term
> 21:29  OPEN   w10  notes
> 21:31  CLOSE
> 21:33  CLOSE
> 21:38  OPEN   w11  trace_7
> 21:41  OPEN   w12  chat
> 21:43  OPEN   w13  notes
> 21:44  CLOSE
> 21:45  CLOSE
> 21:47  SCREEN LOCKED
> ```
>
> Which window was on the screen when it locked?

**Solution:** `w11`

**Success text**

> ```
> w11 · trace_7 · restored
>
>   route resolved
>   origin  203.0.113.47
>
> w06 · docs · restored   [beneath w11]
>
>   succession.txt · last edited 21:18
>
>   Not Morgan. Not Reed. Not Carter. Not me.
>
>   H. has been raising his successor for years and never once
>   put him on a list. Home Security. A desk nobody wants.
>
>   BLAKE, Adrian
>   Service no. HS-40117
>   Every posting signed by H. personally.
>   Reports to nobody on paper. Reports to H. off it.
>
>   The chair was never ours.
>
>   Leaving it alone.
> ```

**How it solves:** push on OPEN, pop on CLOSE. The pile at the lock is
`w01 mail · w06 docs · w11 trace_7`, w11 on top. `trace_7` is opened three
times, and the last thing opened (w13) was closed two minutes later, so neither
a guess nor a glance at the bottom of the file gets it.

**What it tells them, unsaid:**
1. The IP from lock 1 was on Cole's screen the night he went down.
2. Cole's medical record puts him out from about **21:30**. So somebody else
   reopened the trace at **21:38**.
3. Everything Cole knew about Blake was one window down, and never looked at.

---

## Locks 3–7 — The medical records

Five small locks, each released with that person's personnel file from the
request desk. Each is one person's
medical file, opened by a verification question whose answer is somewhere else
in the case. The success text is the record.

| Lock | The system asks | Answer | Where the answer is |
| --- | --- | --- | --- |
| Medical — Carter | Destination of most recent foreign travel | `Veskara` | The travel-clearance fax, page 2 of *Three days of the President*; Morgan says what it is |
| Medical — Reed | Date of most recent deployment (MM/DD/YYYY) | `12/10/2026` | The tasking order, page 2 of Reed's file |
| Medical — Cole | Assigned workstation | `C-06` | The console journal |
| Medical — Morgan | Time of last call with the President (HH:MM) | `19:38` | Hale's call log, on the phone |
| Medical — Blake | Service number | `HS-40117` | Cole's notes, window w06, under lock 2 |

**What each record holds** — full text in the builder.

- **Carter** — travel shots for Veskara, 23 November; cleared for
  travel 1–8 December.
- **Reed** — long-range marksman certification, current. The herring.
- **Cole** — found unresponsive Wed 9 Dec 23:10, onset about 21:30; tox
  positive for a sedative he was never prescribed. Suspended Thu 10 Dec.
- **Morgan** — emergency contact: A. Blake.
- **Blake** — record opened 2003, age 19, no next of kin. Attending physician
  Samuel Price, MD, private — the same card is in Hale's wallet, and Hale's
  card paid Price Medical Group on Tuesday.
