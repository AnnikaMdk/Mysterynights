# Audio

All the sound files are in `public/audio/`.

## Background music

The music is two files in `public/audio/`. Put them there and the music turns on for anyone who enables it in the
Field Kit menu:

| File            | Plays on                                  |
| --------------- | ----------------------------------------- |
| `theme.mp3`     | start screen, sign-in, case selection     |
| `ambience.mp3`  | the desk, dossiers, and the pinboard      |

Both loop, and the player crossfades between them when you move between
screens. A missing file is skipped rather than erroring — with music enabled
you'll see a small `NO TRACK AT …` note in the corner so you can tell
"nothing added yet" apart from "broken".

Music is **off by default** and only ever starts after the first click, since
browsers block audio before any interaction.

## One-shot effects

| File             | Plays on                                        |
| ---------------- | ----------------------------------------------- |
| `pageflip.mp3`   | turning a page in a dossier; finding a hotspot  |
| `page-tear.mp3`  | tearing a leaf out of your notepad              |

These are registered in [`src/lib/sfx.ts`](../src/lib/sfx.ts) and fire on a
click, which is already the gesture browsers demand, so they never need
unlocking. Unlike the music they are **on by default** — they only ever sound
in response to something you just did. Each play uses a clone of a cached
element, so repeats overlap rather than cutting each other short.

Keep them short and dry. A one-shot with a long tail steps on the next one.

## Licensing

This app is deployed publicly, so use tracks you have the right to publish.
Free sources that are safe for this:

- Pixabay Music — no attribution required
- Free Music Archive — filter by licence
- Kevin MacLeod / incompetech.com — CC-BY, needs a credit line

Long, loopable, low-key ambient beds work far better here than anything with
a strong melody — people are reading dossiers over the top of it.
