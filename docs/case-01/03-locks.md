# The four locks

Control Room → Locks. Every field the editor asks for is set out below
verbatim; copy them across as they stand.

All three text locks should be **case-insensitive**, so that nobody loses a
solve to a capital letter.

---

## Lock 1 — The flyleaf

| Field | Value |
| --- | --- |
| Title | The flyleaf |
| Kind | `text` |
| Case sensitive | no |
| Max attempts | 8 |
| Sort order | 1 |

**Prompt**

> The winding book lies open on the bench at the night's page. But it is the
> *front* of the book that stops you — the flyleaf, where a man writes nothing
> of consequence.
>
> There are eight letters on it, in Fenner's pencil:
>
> ```
> TLYPKPHU
> ```
>
> And one line beneath them, in the same pencil:
>
> *every letter runs seven hours fast.*

*[image: the flyleaf of a heavy ledger, eight pencilled capitals, nothing
else.]*

**Solution:** `MERIDIAN`

**Success text**

> The noon line. The great circle through the poles. The word every clock in
> this house exists to keep faith with — and the one word a man who writes in
> blocks of five capitals would never write down for nothing.
>
> He was not telling you where he was. He was handing you a key. Keep it; you
> will want it before the night is out.

**Failure text**

> Eight letters, and every one of them has moved the same distance in the same
> direction. Set them back seven hours and read them again.

**Hint text**

> A becomes H. B becomes I. C becomes J. Now walk the whole alphabet round, and
> then walk his eight letters back along it.

---

## Lock 2 — The acrostic

Live once **Marchmont, Isolde** is granted; page 3 of that folder is the
ciphertext.

| Field | Value |
| --- | --- |
| Title | The acrostic |
| Kind | `text` |
| Case sensitive | no |
| Max attempts | 10 |
| Sort order | 2 |

**Prompt**

> Folded in the deceased's outside coat pocket — the one nobody emptied — is a
> page torn from a penny weekly, three weeks old. It is an acrostic, worked
> through in his own hand. The first light is inked in and ringed about twice:
>
> **I.** *The noon line; a great circle through the poles (8)* — **MERIDIAN**
>
> Beneath the grid, in his blocks of five:
>
> ```
> NIYQQ LTUQJ FCUBH QUEC
> ```
>
> And under that, underscored twice:
>
> *the key is a word and not a number, and thou hast it already.*
>
> **Answer with the last two words of the message.**

*[image: a page from a Victorian ladies' periodical, a puzzle diagram, one
answer ringed in ink.]*

**Solution:** `FOURTH DIAL`

> Full plaintext, for you: **BEHIND THE FOURTH DIAL**. Asking for the last two
> words keeps the answer short and stops a good solve dying over a missing
> space. If your group would rather type the whole line, set the solution to
> `BEHIND THE FOURTH DIAL` and say so in the prompt.

**Success text**

> Behind the fourth dial.
>
> The fourth dial of *what?* You are standing in a house with two hundred and
> fourteen clock faces in it, and one man who walked the Long Gallery counting
> the cases off with his hand, the way you would count stairs in the dark.
>
> Go and look at the house.

**Failure text**

> The shift is not the same for every letter this time. The keyword does the
> work: its first letter moves his first letter, its second moves his second,
> and when the keyword runs out you begin it again.

**Hint text**

> Write the keyword under the message, over and over:
>
> ```
> N I Y Q Q L T U Q J F C U B H Q U E C
> M E R I D I A N M E R I D I A N M E R
> ```
>
> Now take the lower letter away from the upper one. N less M is B. That is
> your first letter, and the sentence follows it.

---

## Lock 3 — The last leaf

Live once the gallery search succeeds and **Behind the fourth dial** is granted.

| Field | Value |
| --- | --- |
| Title | The last leaf |
| Kind | `text` |
| Case sensitive | no |
| Max attempts | 10 |
| Sort order | 3 |

**Prompt**

> The last written leaf of the pocket-book from behind the dial. One line, and
> nothing else on the page:
>
> ```
> ELH NSLC LDTH CTIV
> ```
>
> The same method as the acrostic. A different word doing the work — and this
> time nobody hands it to you.
>
> He wrote it down once, in this book, in the one place he had been told never
> to write it.

*[image: a marbled pocket-book open at a nearly empty leaf, four groups of
capitals across the middle.]*

**Solution:** `THE HOUR HAND LIES`

**Success text**

> *The hour hand lies.*
>
> He left a photograph in the same cavity, and you have been holding it for ten
> minutes without looking at it properly.
>
> Look at it now, and believe him: the hands in that picture are not telling
> you the time.

**Failure text**

> The method has not changed. Only the word has. Turn to the front of the book
> — it is the first thing he wrote in it and the only thing on the page.

**Hint text**

> The keyword is on the flyleaf: **LEDGER**. Write it under the letters and
> take it away, exactly as you did with MERIDIAN.

---

## Lock 4 — The strongbox

| Field | Value |
| --- | --- |
| Title | The strongbox |
| Kind | `keypad` (a `dial` reads more Victorian if your build has it) |
| Code length | 4 |
| Max attempts | 6 |
| Sort order | 4 |

**Prompt**

> The strongbox in the steward's room stands on four figures. There is a
> posting slit cut in the top of it, so that a man may put a thing in and no man
> may take a thing out, and there is a corner of an envelope showing in the
> slit that you can see and cannot reach.
>
> The Keeper before Fenner set those figures as a joke, and told half the
> servants' hall the joke, and never once told anybody the number:
>
> *"The number's on the wall in the hall, if you can read a clock."*
>
> The little brass dial on the hall wall has read a quarter past three for
> twenty years. Everyone who heard the joke tried three-one-four. Everyone who
> heard the joke was wrong.
>
> Fenner photographed that dial **in the looking-glass**, and wrote on the back
> of the plate: *the strongbox. what it truly says.*

*[image: the mirrored dial — numerals reversed, lettering backwards at the edge
of the frame.]*

**Solution:** `0846`

> A dial seen in a glass shows you twelve hours *less* the time.
> 12:00 − 3:14 = **8:46**.

**Success text**

> The door comes open on the posting slit, and there is one envelope lying in
> the bottom of the box where it fell, addressed in Nicholas Fenner's hand to
> nobody at all.
>
> Inside: fourteen months of Tuesdays, deciphered and set out in plain English,
> one line to each. A sum at the foot of the column, forty-nine pounds and some
> shillings, underscored twice. And on the top of the pile, one half-sheet:
>
> > *T.G. pays himself out of the Tuesday takings. Every week. Two years.
> > Between the tally and the box, which is the one arrow with one man standing
> > on it.*
> >
> > *He taught me this alphabet himself, in the passage outside the plate
> > cupboard, because he thought it a pretty thing to teach a young man who
> > writes everything down.*
> >
> > *He has worked out that I keep a book.*
> >
> > *He has not worked out that I keep the word somewhere else.*
> >
> > *If you are reading this and it was not I who put it into your hand — then
> > ask him what a signals man does when the message stops being his.*

**Failure text**

> Six guesses will not carry you through a four-figure box. Look at the
> photograph again, and ask what is wrong with the picture before you ask what
> hour it shows.

**Hint text**

> If you saw a clock in a looking-glass, what time would it truly be? Take what
> you can see away from twelve o'clock.

---

## Verifying these

All four were checked before this pack shipped. To re-check the two Vigenère
locks:

```bash
python -c "import string;A=string.ascii_uppercase;f=lambda t,k:''.join(A[(A.index(c)-A.index(k[i%len(k)]))%26] for i,c in enumerate(''.join(t.split())));print(f('NIYQQ LTUQJ FCUBH QUEC','MERIDIAN'));print(f('ELH NSLC LDTH CTIV','LEDGER'))"
```

Expected: `BEHINDTHEFOURTHDIAL` and `THEHOURHANDLIES`.
