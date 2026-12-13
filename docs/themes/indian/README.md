# Indian themes

Two looks for Indian stories, ready for future cases. Either can be picked for a case in the Control Room.

| Id | Look | Ground | Accent | Fonts |
|---|---|---|---|---|
| `pichwai` | Old, mythological India | Ivory paper with sage (light) | Leaf green, peacock teal | Tiro Devanagari Hindi, Noto Serif |
| `bazaar` | Modern India: a railway station at night in the monsoon | Wet dark platform, deep plum (dark) | Sodium-orange streetlight | Yatra One (hand-painted signs), Mukta, Courier Prime |

All the fonts can show Hindi.

## The screens

Since December 2026 both looks have their own desk, interview list, interview
room and request desk. They are drawn as things from that world, not boxes.

| Screen | Old India | Modern India |
|---|---|---|
| Desk | A painted lotus-pond cloth under a temple arch. Files are palm-leaf manuscripts, locks are brass temple locks. | A railway officer's desk: folders, photographs, padlocks and a briefcase |
| Interview list | People in scalloped niches. A lit lamp means they are ready to talk. | Photographs pinned to a station wall |
| Interview room | The person's picture under a garland, with the questions on a scroll | The person's picture, with a statement sheet over it |
| Request desk | A red cloth account book (bahi-khata). Answers are on handmade paper with a seal. | A booking window with a register and tickets |

To see them without signing in, run `npm run dev` and open `/sample/temple`
or `/sample/station`. The text and people there are stand-ins.

## Old India

### The leaf transition

Between screens, a deep band of leaves blows across from the left and covers the page, then clears to show the next one. It takes 1.6 seconds.

- The leaves are four Indian species: peepal, mango, ashoka and neem. Each has an uneven outline, fine veins, a paler underside, and watercolour mottling on a paper grain. Some leaves age at the tip.
- Each leaf has a depth. Near leaves are big and fast. Far leaves are smaller, slower and paler.
- The breeze gusts. Each leaf speeds up and slows down, sways, turns, and flips over.
- At its thickest, the band covers about 88% of the screen, on a phone, a laptop and a large monitor.

The front door is a filmed walk to a temple at dusk, played by the scroll. You start under a banyan and pass through a stone gateway. You walk straight up a cobbled path between two lotus ponds with floating diyas, past a peacock. You stop before the temple's bell gate, with the sea behind it, where the front door comes up. Peepal leaves drift down the whole way. It is 210 frames, in `public/themes/pichwai/opening/`.

### The drawings

These are fine line drawings with a light wash of colour, like an engraving tinted by hand.

- **Cards, dialogs, files and notes:** a hairline frame just inside the edge, with a lotus bud in each corner.
- **Story slides:** a cusped arch over the title, with a lotus at its point and a rose-ringed parakeet on one side.
- **The desk and the Control Room:** a faint lotus pond in the lower left and a chhatri with a parakeet in the lower right.

`docs/themes/indian/motifs.mjs` draws them. Run it again after changing a drawing, and paste what it prints between the MOTIFS markers in `indian.css`.

## Modern India

### The look

- **The ground** is the platform at night: wet stone tiles under the roof lights, with pools of lamp light, and the yellow safety line along the foot of the screen.
- **Headings** are in hand-painted shop-sign lettering, with a sodium-orange drop shadow.
- **Cards, files, dialogs and slides** are tickets: white card stock with a terracotta band along the top and our own seal repeated faintly behind the print. Each one slides out of the slot when it appears. Stamps are in the purple of a numbering stamp.
- **The front door** is Rahasya Nagar's opening, played by the scroll. You stand by the line at night in the rain. A signal goes red, then green. A headlamp comes down the line, and a WAM-4 with six blue ICF coaches rushes past. Then you walk along the line and up onto the platform. There the name comes up, with the way in. It is 208 frames rendered from 3D models, in `public/themes/bazaar/rahasya/opening/`. Reduced motion shows the last frame, still.
- **Rain** falls the whole time, faint, over everything. It never restarts when the screen changes. It follows the field kit's fog switch.

### The train between screens

**Switched off on 3 November 2026**, because it ran on every page. Modern
India now arrives out of the fog, with its rain. To bring the train back, set
`PLAY_TRAIN` to true in `src/components/FogTransition.tsx`. The rest of this
part and the next describe it as it was made.

A local of seven coaches rushes past, in about 1.5 seconds.

1. **Departure:** the screen dims.
2. **Approach:** the cab's rounded nose comes in, with its windscreen, destination board and headlights. Its light falls on the wet platform.
3. **Full pass:** the coaches go by: barred, lit windows, open doors, panels and bogies. They carry a mixed crowd of men and women, old and young, in sarees, salwar and dupattas, shirts and caps. Some hold the rail or look at a phone.
4. **Clearance:** the rear cab leaves, and its red lamps linger a moment.
5. **Reveal:** the dark lifts onto the new screen.

Going back with the browser runs the train the other way. Reduced motion gets a plain dark fade.

### Waiting on board

If the new screen hasn't finished loading by the time the train has gone, you wait inside a coach instead. Your photograph of a coach shows faintly, gently rocking, with the coach's display reading "NEXT SCREEN · ARRIVING". When the screen is ready, the coach fades away onto it. After ten seconds a message says the screen is slow, with a button to try again.

Screens tell the train they're still loading with one line, `useScreenLoading(loading)`, in `src/lib/screenReady.ts`. So far the desk, the case list, an interview, the accusation and the pinboard do it. A screen without that line counts as ready straight away.

## Where it lives

- `src/app/themes/indian.css` (Old India) and `src/app/themes/bazaar.css` (Modern India): the colours, and how each look paints buttons, paper, cards, forms, modals, slides, the desk, the pinboard and the Control Room.
- `src/app/themes/temple.css` and `temple-rooms.css`, `station.css` and `station-rooms.css`: the desks, and the interview and request screens.
- `src/components/desk/TempleDesk.tsx` with `desk/temple/`, and `StationDesk.tsx` with `desk/station/`.
- `src/components/interview/temple/` and `interview/station/`; `src/components/requests/TempleCounter.tsx` and `StationCounter.tsx`.
- `docs/themes/indian/cloth.mjs`: draws Old India's cloth, border, garland and bundles into `public/themes/pichwai/`. Run it with `node docs/themes/indian/cloth.mjs`.
- `src/components/leaves/`: Old India's leaves.
- `src/components/train/`: Modern India's train painting (`paint.js`), the pass and the wait on board (`TrainPass.tsx`), and the rain (`MonsoonRain.tsx`).
- `public/themes/bazaar/coach-interior.webp`: the coach photograph.
- `src/components/rahasya/`: the front door's opening.
- `src/components/IndianLanding.tsx`: the front door for both looks. It uses the same words and buttons as 1947.
- `supabase/schema-v64.sql`: lets the database accept the two theme names.
- `/preview/theme`: every surface in each look, with the leaves to replay, and the train and a slow screen to run. You must be signed in as the manager.
- `docs/themes/indian/monsoon-sample.html`: the sample Modern India was designed from, kept for reference.
- `reference/`: the pictures you sent.

## Credits for the 3D models

Rahasya Nagar's landing is filmed from these models. The models themselves are kept in `assets-src/bazaar/`, which is not committed and not served. Only pictures and video made from them go on the site.

1. "WAM-4 | Indian Electric Engine Locomotive" by Prabhu Ram, CC-BY-4.0. https://sketchfab.com/3d-models/wam-4-indian-electric-engine-locomotive-37aa5b915f9a4e44825da1c8a498a850
2. "Indian Train – Interior & Exterior" by nayan pachori, Sketchfab Standard licence. https://sketchfab.com/3d-models/indian-train-interior-exterior-851bcf9b30bc4727acb888ba37fef8fb
3. "PSX-Stylized Indian Railway station Game-Ready" by projektsansstudios, CC-BY-4.0. Its name board is repainted to read Rahasya Nagar.
4. "Railway Light Signals" by KolorowyAnanas, CC-BY-4.0. Repainted black and white.
5. "Rain drops circles" by VRA, CC-BY-4.0. Its ripple map is used on the wet ground.

The Modern India desk's locks are pictures rendered from these, kept in `assets-src/`:

6. "Game-ready PBR padlock" by NollieInward, CC-BY-4.0. Shown shut and with the shackle up. https://sketchfab.com/3d-models/game-ready-pbr-padlock-ffa837e22c384798956385c1deefaa15
7. "Briefcase / suitcase (low poly, game ready)" by TampaJoey, CC-BY-4.0. The closed one, repainted steel grey. https://sketchfab.com/3d-models/briefcase-suitcase-low-poly-game-ready-9490e77925934d199235030b1a4d32c9

Also in `assets-src/` and kept for Old India: "Temple Ruins Asset Pack" by Bl4ckGh0st, CC-BY-4.0. https://sketchfab.com/3d-models/temple-ruins-asset-pack-d1e25cdbe51e467a87baf94ead0afa63. Not to be used: "Chest with padlock (Animated)" by Alazur is CC-BY-NC, non-commercial only.

Also in `assets-src/bazaar/` but not used yet: "Indian railway station" by PRISMA MOVIES (CC-BY-4.0), "Indian Railway Station Stand Alone Shop" by Tonmoy Dey (CC-BY-4.0), and "Indian Railways Station Name Board" by imran.creates (Sketchfab Standard).

Old India's opening is filmed from these, kept in `assets-src/pichwai/`:

1. "Hindu temple" by Amagi_Arts, CC-BY-4.0.
2. "Temple arch-3DView" by Er.B.Nijithkumar, CC-BY-4.0. Painted sandstone.
3. "Sea Waves In The Ball" by UJJWAL CHAUHAN, CC-BY-4.0. Only its water is used, as the sea behind the temple. https://sketchfab.com/3d-models/sea-waves-in-the-ball-a0415e54f5864c1a92e6a1e5db9c3c37
4. "Chinese Banyan (Ficus Microcarpa)" by Valery.Li, CC-BY-4.0.
5. "LOTUS" by Amagi_Arts, CC-BY-4.0.
6. "Diya in Blender" by meenuchan, CC-BY-4.0.
7. "Indian Peacock – Fanned Tail Bird" by Pigcraft, CC-BY-4.0.
8. "Stone Path Kotor" by wimwouters, CC-BY-4.0. Laid level and trimmed to a 3.5 m path.
9. "Qwantani Dusk 2 (Pure Sky)" from Poly Haven, CC0. No credit needed.

Also there but not used: "Pond with waterfalls" by reramil, "Georgeville Beach, NS" by geoScotia, "Low Poly Tree Scene Free" by Nicholas-3D, "River Tree Scene" by Jagobo and "River Environnement" by Johndoh, all CC-BY-4.0.

CC-BY needs this credit to be visible to players somewhere, for example on a credits screen.

## Checked

- Every text colour has at least 4.5:1 contrast on the ground it sits on. In Modern India, tickets have their own text colours, because the platform is dark and a ticket is white.
- 1947 and the CIA terminal look exactly as before.
- The types and lint are clean on every changed file. `npm run db:golden` matches.
- In the app's preview: the landing, buttons, desk tiles, tickets and forms, and the wait on board, with a slow screen and with a screen that loads in time.
- The train draws correctly in the app, checked frame by frame. I couldn't watch it at full speed, because the browser pane was paused while the app window wasn't in front.

## Still to do

1. **A credits screen.** It doesn't exist yet, and CC-BY needs one before players see these looks.
2. **The coach photograph.** Check you have the right to use it before a case goes out with Modern India. The 3D models are credited below; CC-BY needs that credit shown to players.
3. **The badge words.** The badge still uses the 1947 wording, "BUREAU OF RECORDS" and so on, in both Indian looks. These need your words.
4. **The theme's name** is still "MODERN INDIA · BAZAAR" in the Control Room. It isn't a bazaar any more; tell me what to call it.
5. **More screens could report loading.** The map, the requests and the files open without waiting for the train yet.
6. **Not checked on a live case:** the whole night in either look, with real data.

## New screen text, yours to reword

1. अगला स्टेशन · NEXT STATION
2. NEXT SCREEN · ARRIVING
3. This screen is taking a long time to load.
4. TRY AGAIN
