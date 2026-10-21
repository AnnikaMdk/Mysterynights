# The cuttings — arc 6, first clue

Hale hands over a stack of six newspaper cuttings. Five of them report things
that really happened, and a player with a phone can confirm every one in under
a minute. The sixth is a forgery, and the forgery is the clue: it is the only
one that reports something nobody ever wrote about, and the place it says it
happened is the Yard's own dock.

**What they have to notice:** five of these survive a search. One doesn't.

**Two tells, so nobody is stuck on a hunch:**

1. Search the event. Five are famous. The sixth returns nothing, anywhere.
2. Check the day against the date. Every real cutting's day of the week is
   correct for its date. The forgery says **Thursday, June 14, 2019** — and
   June 14, 2019 was a **Friday**.

**Put invented mastheads on all six.** Nothing should carry the name of a real
paper. What a player searches is the *event*, not the paper, so the names are
free — and a real masthead over invented copy is the one thing that could read
as a hoax rather than a prop.

Hale's pencil is on every one, in the margin. The notes are his filing, not
hints — they are there so the forgery looks as handled as the rest.

## Where they live

All six are built, in one self-contained file: `public/case-02/cuttings.html`.
The photographs are embedded, so it can be moved or mailed on its own.

**They are shown on screen, not printed.** The case serves them at
`/cuttings`, which is a header and a way back wrapped around that same file
(`src/app/cuttings/page.tsx`). The link appears on the desk — THE CUTTINGS —
only once the case has released the cuttings lock, so nothing hints at them
beforehand. A script in the file scales each A4 sheet to whatever screen is
reading it, so a sheet fits a phone as well as a laptop.

- **It still prints**, unchanged, if a night ever wants paper: A4, scale
  100%, margins **none**, and **background graphics on** — without that last
  one the dark rail on page one and the panels on the others come out as empty
  white boxes. One cutting per sheet, six sheets.
- **Six different designs**, because six different papers thirty years apart
  would not share a template: a modern broadsheet, a trade weekly, a county
  paper with a condensed nameplate, a science review with one accent colour, a
  capital-city broadsheet, and a small American harbour daily.
- **Every page is filled** — second stories, letters, weather, tides, small
  ads, a police log, a sports brief. The forgery gets as much of it as the
  others.
- **Photographs supplied by the author**, converted to grayscale and embedded.
  Page four (the Meridian Review, 1992) has none yet; it carries a pull-quote
  in that column instead. A plain sea or beach photograph would fill it.
- Hale's pencil sits in a clear band at the foot of every sheet, below the
  furniture, so it cannot land on a rule. To write the notes by hand instead,
  delete the `<div class="pencil">` line from each page.

## Three rules for the page itself

The whole puzzle rests on one line of each page — the dateline — and on the
six pages looking like one stack. So:

1. **The six have to be identical in build.** Same masthead weight, same
   columns, same picture count, same footer. The forgery must not be the
   plain one, or the busy one, or the one without a photo. Any difference in
   the furniture is a seventh tell nobody earned, and it beats the real
   puzzle to the answer.
2. **Filler must be uncheckable, and it must fit its year.** Columns,
   letters, weather, small ads. Nothing that states a fact a player could go
   and test, because a real cutting whose side column does not survive a
   search makes every cutting suspect and the forgery stops standing out. And
   nothing from the wrong decade: the 2021 page can talk about a pandemic;
   the 1992 and 1997 pages cannot.
3. **Photographs are decoration, so keep them equally irrelevant.** A city
   street on every page is fine. What is not fine is five apt photographs and
   one stock one. If a picture is hard to source for any page, drop pictures
   from all six.

The template's own placeholders — *INGOUDE COMPANY*, *Page 02*, *VOL-01* —
can stay as long as they stay on all six. One more thing worth doing: the
headline currently sits in the sidebar while the story runs under *FACTS,
CONTEXT, AND INSIGHT*. Put the headline directly over its own story. A player
who has to work out which text belongs to which heading is doing the wrong
puzzle.

---

## Cutting 1 — Suez

> **THE EVENING COMPASS** · Tuesday, March 23, 2021
>
> ### SHIP WEDGED ACROSS SUEZ CANAL, TRAFFIC HALTED BOTH WAYS
>
> SUEZ — A 400-metre container vessel ran aground across the Suez Canal early
> this morning, turning broadside and blocking the waterway in both
> directions. Tugs worked through the afternoon without shifting her. Dozens
> of ships are already waiting at either end, and the canal authority would
> not say when traffic might move again.

*Pencil, margin:* `six days`

**A search confirms:** the *Ever Given* grounded in the Suez Canal on 23 March
2021 and was refloated on 29 March, six days later. 23 March 2021 was a
Tuesday.

## Cutting 2 — The Azores

> **HARBOUR & TRADE WEEKLY** · Wednesday, February 16, 2022
>
> ### CREW LIFTED OFF BURNING CAR CARRIER
>
> MID-ATLANTIC — All twenty-two crew were taken off by helicopter after fire
> broke out aboard a car carrier south-west of the Azores. The ship was
> carrying several thousand new cars from Germany to the United States. She
> was left burning and under tow, with salvage crews unable to board.

*Pencil, margin:* `sank under tow. insurers paid.`

**A search confirms:** the *Felicity Ace* caught fire near the Azores on
16 February 2022 with 22 crew rescued, and sank on 1 March while under tow.
16 February 2022 was a Wednesday.

## Cutting 3 — Cornwall

> **THE WESTERN TIDE** · Thursday, February 13, 1997
>
> ### CONTAINERS LOST OFF LAND'S END
>
> CORNWALL — A container ship bound for New York lost sixty-two containers in
> heavy weather off Land's End. One of them held almost five million plastic
> toy pieces. Beachcombers have been warned to expect debris along the south
> coast for some weeks.

*Pencil, margin:* `still arriving. 28 years.`

**A search confirms:** the *Tokio Express* lost 62 containers off Land's End
on 13 February 1997, one holding roughly 4.8 million Lego pieces, which are
still washing up in Cornwall. 13 February 1997 was a Thursday.

## Cutting 4 — The North Pacific

> **THE MERIDIAN REVIEW** · Friday, January 10, 1992
>
> ### TWENTY-EIGHT THOUSAND BATH TOYS OVERBOARD
>
> NORTH PACIFIC — A storm has put some twenty-eight thousand plastic bath toys
> into the sea between Hong Kong and Washington State. Oceanographers say they
> intend to follow them. The toys, they point out, float indefinitely and do
> not sink when they strand.

*Pencil, margin:* `they were still finding them 20 yrs on`

**A search confirms:** the "Friendly Floatees" spill of about 28,800 bath toys
in the North Pacific in January 1992, tracked for decades afterwards.
10 January 1992 was a Friday.

## Cutting 5 — Panama

> **THE ISTHMUS RECORD** · Sunday, June 26, 2016
>
> ### NEW LOCKS OPEN AFTER NINE YEARS
>
> PANAMA — The canal's new locks opened to traffic this morning, nine years
> after work began and two years behind schedule. The first ship through was a
> chartered container vessel under a Chinese operator. The locks take ships
> nearly three times the cargo of the old ones.

*Pencil, margin:* `everything bigger now`

**A search confirms:** the expanded Panama Canal opened on 26 June 2016, first
transited by the *Cosco Shipping Panama*. 26 June 2016 was a Sunday.

## Cutting 6 — San Pedro · **THE FORGERY**

> **THE HARBOR LEDGER** · Thursday, June 14, 2019
>
> ### CONTAINER HELD OVERNIGHT AT TERMINAL ISLAND, RELEASED WITHOUT COMMENT
>
> SAN PEDRO — Customs officers held a single container at **Berth 162** on
> Terminal Island on Wednesday evening after what one officer described as a
> discrepancy in the manifest. The paperwork listed agricultural machinery.
> The container was opened, inspected and released the same night. No seizure
> was recorded and no arrest was made. A spokesman declined to say what had
> been inside.

*Pencil, margin, and this one is circled:* `162`

**Nothing confirms it.** There is no record of this, in any archive, under any
wording. And June 14, 2019 was a Friday, not a Thursday.

---

## Filler, by cutting

Two blocks for each page: a sidebar and a second story. None of it states
anything a player could look up and fail to find, and none of it belongs to
the wrong decade. Headings are the template's.

**Cutting 1 · 2021 — Suez**

> **URBAN INSIGHTS** — Another year of working from kitchen tables has left
> the planning department with a question it did not have in 2019: what a city
> centre is for, if nobody has to be in it. The committee meets Thursday and
> will not answer it.
>
> **LETTERS** — Sir: your correspondent last week wants the market moved to
> the car park. I have sold fish on that corner for thirty-one years. The car
> park has a wind that would take your coat off. — *M. Lassiter*

**Cutting 2 · 2022 — The Azores**

> **FREIGHT WATCH** — Rates out of the east are still two and a half times
> what they were two winters ago, and every broker on this page will tell you
> a different month for when that ends. None of them will put it in writing.
>
> **NOTICES** — The harbour office will close at noon on the last Friday of
> the month for staff training. Collections may be made the following morning
> from the side counter.

**Cutting 3 · 1997 — Cornwall**

> **ALONG THE COAST** — The coastguard reminds walkers that anything washed up
> above the tideline is not a free gift, however much of it there is, and that
> the cliff path at Sennen remains closed where it slipped in the autumn.
>
> **LETTERS** — Sir: my grandson has filled a bucket with these things and
> wants to know who to write to. I have told him nobody. He is writing anyway.
> — *E. Treloar, Penzance*

**Cutting 4 · 1992 — The North Pacific**

> **THE LONG VIEW** — Drift research is the slowest science there is. You put
> a thing in the water, you write down where and when, and then you wait for a
> stranger on a beach to tell you where it got to. Nobody funds patience.
>
> **SHIPPING** — Gales, severe at times, in the northern sea areas. Visibility
> moderate, falling poor in rain. Later, slowly improving.

**Cutting 5 · 2016 — Panama**

> **ON THE TRADE** — Bigger locks mean bigger ships, and bigger ships mean
> ports that cannot take them. Half the harbours on this coast are now dredging
> for a vessel that will call twice a year, if that, and the bill lands locally
> either way.
>
> **NOTICES** — The pilots' association annual meeting has moved to the second
> hall. Members are asked to bring their own copies of the schedule, as none
> will be printed this year.

**Cutting 6 · 2019 — San Pedro (the forgery)**

> **AROUND THE HARBOR** — Resurfacing on the approach road begins Monday and
> is expected to take three weeks. One lane will stay open in each direction.
> The commission has again deferred a decision on overnight parking.
>
> **NOTICES** — The port commission meets the first Tuesday of the month at
> seven. Agendas are posted at the office and on the board outside the hall.

## The lock

- **Title:** The cuttings
- **Prompt:** Five of these happened. One did not. Where?
- **Answer:** `Berth 162` — also accept `162`, `berth162`, `terminal island
  berth 162`
- **Tries:** 3
- **Hint, after the second wrong try:** One of them is the only thing nobody
  wrote about twice.

## What it opens onto

**162 is not a place. It is a person.**

Every head of the Agency carries a personnel code on the first page of their
own file, and the files have been on the team's desk since arc five:

| | |
| --- | --- |
| 118 | Morgan, Victoria |
| 149 | Carter, Daniel |
| **162** | **Reed, Marcus** |
| 173 | Cole, Ethan |
| 205 | Blake, Adrian |

The berth is only where the number is hidden. A team that reads 162 as an
address gets a dock with nothing on it; a team that goes back to the files
gets Marcus Reed, and Reed is the way into the armory.

The slide that fires on this lock does one thing: it says the number is not an
address. It does not open a file and it does not say whose code it is — the
files are already theirs, and matching a three-digit number against five of
them is a minute's work they should do themselves.

> The forgery was planted to be found. Who planted it is open.
