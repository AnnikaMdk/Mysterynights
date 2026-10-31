# Case 02 — working story bible

**Title:** Falling Star · **Theme:** `cyber_cia` · **Status:** in the telling.
Game master's copy.

Settled facts are stated flatly. Things the author has not decided are marked
**OPEN**. Things *proposed* rather than authored sit in their own section at the
foot, so nothing gets mistaken for a decision that was never made.

---

## The one-paragraph version

The President of the Agency is a man nobody has met. No name on a file, no
face, no address. He runs it by cryptic message and by joining calls. He has
just hand-picked a new investigation team, with authority over every other
department. The players are on it. He greets them by video call. The next day
he misses a meeting of the heads, and the Agency does not know whether he is
alive — only that something is wrong.

The team finds him through his own traffic: in the log of his messages, one
line carries an IP address that should not be there. It leads to a house, and
the house is empty. One round has been fired through the west glass from a long
way off, into a chair with nobody in it. **The players are the first to know
that somebody tried to kill him, and missed a man who was never there.**

**Hale is alive.** He had left for his cabin at Lone Pine on purpose, two
hundred miles north, with the heating on and three things on a table: a test,
to see whether anyone in the Agency could find him in three days. The shot was
not part of his plan.

Four people stood to inherit the chair. The chair was never going to any of
them: the succession is **Adrian Blake's** to decide, and until this week none
of the four knew such a person existed.

**Daniel Carter, Director of International Affairs, arranged it.** He
invented a raid to get a strike-team weapon out of Reed's armory, drugged
Ethan Cole and read the address off his screen, put the weapon in a hired man's
hands, and killed that man afterwards. He took the one thing on Cole's screen
he wanted, and so never learned the one thing that made it pointless.

---

## The cast

| | | |
| --- | --- | --- |
| **Richard Hale** | President of the Agency | The victim |
| **Victoria "Vicky" Morgan** | Head of Operations | Openly behind Blake |
| **Marcus Reed** | Director of Tactical Operations | The strike teams. **The loud wrong answer** |
| **Daniel Carter** | Director of International Affairs | **The killer** |
| **Ethan Cole** | Director of Cyber Operations | Knew where Hale was, and what Blake was. Drugged |
| **Adrian Blake** | Head of Home Security — a small post | Hale's right-hand man. The succession is his |

The investigation team outranks every department, and every person on it,
players included, was chosen by Hale personally.

### Richard Hale
Runs the Agency in cipher and by call. Raised Blake for years to succeed him.

### Victoria "Vicky" Morgan
Knows Blake and he knows her. In interview she declares her support for him
openly, and when asked why, will not explain it properly:

> "I believe in that kid."

### Marcus Reed
Commands the strike teams. **The day of the shot he received a raid
assignment.** The round fired into Hale's chair came from a unique,
military-grade weapon held only by those teams. Every arrow points at him. He
did not do it.

The raid was Carter's. Reed **received** the assignment; the file shows
International Affairs **sent** it, on a tip "from a source abroad".

**What he is hiding: the count.** The weapon went out on that raid and never
came back. Reed made the armory count balance rather than report it — to
protect his team, and his own chance at the chair. So in interview he lies
about the one fact that looks worst for him, and he lies for a reason that is
not murder.

### Daniel Carter
Recently travelled to a nation the case never calls hostile. It is named
flatly, as an ordinary country, in Hale's emails; only Morgan, under
questioning, says what it is.

What he did, in order:
1. **Made the raid.** An intelligence tip, passed through International Affairs
   as coming "from a source abroad" — from the trip. It became the raid
   assignment Reed received on the day of the shot, and it brought the weapon
   out of the armory with Reed's name on the sign-out.
2. Saw that Cole did not want the chair, and tried to coax the address out of
   him. Cole gave him nothing.
3. **Drugged Cole.** With Cole out, he read **the IP off Cole's console** —
   Cole had already traced it.
4. Hired a gunman, and **gave him the weapon**.
5. The gunman took Hale from long range.
6. **Killed the gunman.**

He did not know about Blake because he took only what was on the screen. Cole
had worked out both things; Carter walked away with one.

### Ethan Cole
A very good hacker. Worked out both where Hale lived and what Blake was to him,
and gave up on the chair when he learned it. Resisted Carter's coaxing.

Then a **recent medical test showed him high**, and he was **suspended for a
while**. That file is how the drugging comes out. **OPEN:** does Cole know he
was drugged, or does he believe he did it to himself?

### Adrian Blake
Head of Home Security: an ordinary title and a small desk, chosen for him. Everyone knows *of* him;
nobody knows *what he is*. He has been watching the other four for Hale.

In interview he looks like a man who expected this. He is confident, and says
the killer will be found. **He avoids saying much about Hale**, and that is
noticeable. Whether it makes him a suspect is the players' call — so **he is on
the accusation form.**

### Who knew about Blake

| | Knew? | How | Thought the chair was in play? |
| --- | --- | --- | --- |
| Morgan | **Yes** | Close to both of them | No |
| Cole | **Yes** | Hacked his way to it | No — stood down |
| Reed | **No** | | Yes |
| Carter | **No** | Took the IP off Cole's screen, and nothing else | Yes |

---

## Act zero — the call

Hale greets the new investigation team by video call. The players see him the
way everybody sees him: which is to say they don't. They get ready.

The next day there is a meeting of all the heads. **Hale does not answer.**

That trips an **emergency protocol that runs inside Hale's own home** — a
movement sensor. The house has **reported nothing since about 3 a.m.**

**Nothing is announced.** The Agency does not declare him dead; it is
suspicious, and it runs an investigation. The investigation is the players.

**The protocol reports the reading, not the address.** It is Hale's own
system, reporting inward to the Agency the way his messages do. It says
something is wrong and nothing about where. That is what keeps act one alive.

**Keep the reading ambiguous.** Silence since 3 a.m. could be a man asleep, a
house nobody is in, a sensor that has failed, or a man who has gone to ground.
If it could tell a living body from a cooling one — or an empty room from an
occupied one — the Agency would *know*, and the suspicion would be gone. So it
reports movement and nothing else. See *Proposed*, item 1.

---

## Act one — find him

Players are given **the President's last three days of traffic** — not only
messages: fax, transaction logs, login records, whatever the Agency holds.
Long, dull, uniform. Somewhere in the middle, hidden in plain sight, is **an IP
address** that should not be there.

**The IP is a `text` lock.** Its answer is the IP; its success text is the
address. The answer stays on the server like every other solution, and the
house lands on the desk the moment they type it. Use a documentation range
(`192.0.2.x`, `198.51.100.x`, `203.0.113.x`) so nobody runs a real stranger's
address through a lookup site.

**It is not Hale's slip. It is somebody else's trace.**

The file the players are handed is the copy that was on **C-06**, seized when
Cole was suspended on Thursday. Cole had been running a resolver against the
President's traffic — hunting Blake, and going through Hale to get at him — and
his tracer wrote the answer into that one line. No relay writes that field.

So act one reads as a careless President, and act three turns it over: somebody
was already hunting him, and the address existed in exactly one place on
earth — Cole's screen. Which is where Carter read it.

Menon is where that lands. Nothing else says it.

---

## Act two — the house

The house is empty. One round **fired from long range** through the west glass
and into an empty chair. No body, and no blood. **A wallet, a phone and a
laptop** left on the table beside it.

### The phone
Five or six personal chats, ordinary. One is to **Adrian Blake, under his full
name**, and says *Happy Birthday*. Calls: **OPEN.**

### The laptop — locked
**The password is Blake's birthday**, which is the date on that message.

### The laptop — email
Work traffic, and messages to Agency stations abroad about the possibility of
war between two countries. Dispatch orders. **The country Carter visited is
named here, flatly.**

### The laptop — the photo album
A photograph of three or four people. One is **Blake, younger**. The file is
saved under **his initials**.

### The wallet
**OPEN.**

---

## The four secrets

Four of them are hiding something. Three of the secrets end in themselves.

| | What they are hiding | Why |
| --- | --- | --- |
| **Reed** | The rifle that never came back, and the count he squared | Covering his team |
| **Cole** | That he hacked his own President's traffic | He was investigating Blake |
| **Morgan** | That she has been helping Blake for a year | Hale told her to |
| **Carter** | That he has been talking to somebody inside Veskara | The only one that does not end in itself |

## Act three — the five, and Blake

**Round one is two of the four heads.** They are pulled out of their work and
cannot be kept long, so the team questions two and the rest come later. Two
teams at two tables will have heard two different cases by the end of the
round.

**The other two heads** appear on the interview page only when the game manager
grants them. The deck does not announce them.

**Round two comes after the heads: four names, and the team talks to three.**
The interview page shows who is available; no slide lists them.
Not heads, not suspects in the ordinary sense.

- **Dr. Naomi Ward**, forensics — the wound, the range, the weapon
- **Dr. Ravi Menon**, chief scientist, IT — the console, the session logs, the
  traffic. *(Menon runs the Agency's own machines; Cole runs operations against
  everyone else's.)*
- **Sgt. Hector Ruiz**, quartermaster of the strike-team armory — what went
  out on the raid, and what came back. The man whose count Reed altered
- **Adrian Blake**, Head of Home Security — and **Blake has to be interviewed**
  before the case can be closed.

Interviews come **after** the house, so the players carry a fact nobody else at
the Agency has: that a shot was fired into an empty chair, and that nobody
knows where the President is.

> **OPEN — needs a decision.** This section was written when Hale died in the
> house, and the cover story existed so that one head could give himself away
> by knowing better. With Hale alive the cover story has nothing to cover, but
> **the tell still works, and works better**: Carter believes the shot landed.
> He is the only person in the building who thinks the President is dead, and
> he has to talk for an hour without showing it. Decide whether the Agency
> still announces anything at all, or whether the silence does the same job.

Interviews, and the files that release with them: Reed's raid assignment, the
forensic report on the weapon, Cole's medical test and suspension.

---

## The chain against Carter

**The weapon: settled.** The raid tasking that took it out of the armory
originated on Carter's desk, sourced to his trip.

**OPEN — the drugging.** The case proves Cole was drugged and that his console
was read while he was out. Nothing yet puts Carter at that desk. See *Proposed*, items 2–3.

---

## Proposed, not yet authored

Offered to be accepted, cut or overwritten. None of this is settled.

1. **Make the readout evidence.** Hand the players the sensor's night as a
   file. One presence in the house all night, and **never a second.** Nobody
   came in. So whoever did this was never inside — the first thing that points
   at a long-range shot, before any forensic report does, and the first thing
   that clears anyone who could have walked through Hale's door.
2. **Cole's console was used while Cole was out.** The medical file dates the
   test and so fixes the hours he was unconscious. His workstation's own session
   log shows the trace open and the screen active inside those hours — somebody
   was looking at it, and it was not him. Put Carter near it (a door log, a
   badge swipe, a call to Cole just before) and the coaxing becomes the
   drugging.
3. **The gunman.** A second body, found or reported, who was a contract hire
   with a line back to that country. Decide whether the players ever see it. If
   they do, it is the strongest card in the case; if they don't, it is the
   epilogue.
4. **What Cole is hiding.** That he broke into his own President's traffic to
   learn what he knows. If he believes he took the drug himself, he is hiding
   that too — and the reveal that he was drugged is something *he* learns in the
   same moment the players do.
5. **Hale on the call.** Make his appearance on screen an in-world convention —
   a symbol and a filtered voice — rather than a borrowed one, so it reads as
   the Agency's rather than as a reference.

## Still open

- The title.
- What the accusation asks: a name, or a name **and** the next President.
