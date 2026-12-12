# Image prompts — Platform 9

Prompts to paste into an image generator. Each picture's file name and
where it goes are under its prompt.

---

## The people (interview figures)

They match Falling Star's figures (`public/interview/morgan-figure.png`):

- a photograph, not a drawing;
- the person **from the waist up**, standing, facing the camera, **on the
  left** of a wide frame;
- the background cut out to transparent afterwards.

**Add this to the end of every person prompt:**

> Cinematic photograph, India, November 2016. Waist-up portrait, the person
> standing on the left third of a wide 16:10 frame, facing the camera, plain
> empty background on the right. Soft, moody light from one side, like a
> night-time police station. Natural skin, real fabric, sharp eyes, shallow
> depth of field. Muted colours, a little warm. Serious, unsmiling.

**Negative prompt:**

> cartoon, illustration, anime, 3D render, painting, smiling, posing, text,
> watermark, logo, extra fingers, blurry face, Western clothing details,
> busy background

**After generating:** remove the background, save as PNG, and put it in
`public/interview/case-03/`. Then add the line to the person's file, for
example `- **Figure image:** /interview/case-03/rao-figure.png`.

### Inspector Prakash Rao — `rao-figure.png`
> A heavy-set South Indian police inspector, 48 years old, thick grey-black
> moustache, short greying hair, a kind fatherly face with tired eyes. Khaki
> Railway Police uniform with a shoulder badge, a black belt, a damp khaki
> rain-cape over one shoulder. He holds a steel tumbler of tea. Looks like a
> man everyone trusts.

### Meenakshi Pillai — `meenakshi-figure.png`
> A Tamil woman, 36, school teacher. Simple cotton saree in muted green, hair
> in a plain plait, small gold earrings, a thin gold chain. Red-rimmed eyes,
> holding a steel tumbler of coffee she hasn't touched. Grief held in, very
> still.

### Deepak Nair — `deepak-figure.png`
> A Malayali man, 41, Indian Railways ticket examiner. Black blazer buttoned
> up over a white shirt, a railway badge on the blazer, a clipboard of
> reservation charts under one arm, a pen in his shirt pocket. Thin
> moustache, nervous, sweating slightly, glancing to one side.

### Venkat Iyer — `venkat-figure.png`
> A plump Tamil Brahmin gold trader, 54, bald on top, sandalwood paste on his
> forehead, gold-rimmed glasses, a cream silk shirt and a thick gold chain,
> gold rings on several fingers. A wide, too-friendly smile that doesn't reach
> his eyes. Behind him, soft-focus glass jewellery counters.

### Farhan — `farhan-figure.png`
> A wiry Indian railway porter, 47, in the red porter's shirt, soaking wet
> from rain, a brass licence badge on his upper arm, a folded cloth on his
> shoulder for carrying loads. Weathered face, short beard, wary eyes.

### Dr. Lakshmi Narayan — `lakshmi-figure.png`
> A South Indian woman doctor, 50, police surgeon. White coat over a dark
> cotton saree, reading glasses pushed up into short grey hair, a file in her
> hand. Brisk, tired, no-nonsense. Cold white hospital light.

### Iqbal — `iqbal-figure.png`
> A young Indian man, 28, CCTV control-room operator. Plain checked shirt,
> lanyard ID card, sitting forward in a dark room lit blue by many monitor
> screens. A little scared, eager to help.

### Babu — `babu-figure.png`
> An old Tamil tea seller, 63, thin, white stubble, a checked lungi and a
> sleeveless vest, a towel over one shoulder. He pours tea from a steel jug
> held high into a glass. Behind him, out of focus, a railway platform and a
> big round station clock.

### Rekha Pillai — `rekha-figure.png`
> A Malayali woman, 41, librarian, in a plain cotton salwar kameez with a
> cardigan. Short practical hair, sharp suspicious eyes, standing behind a
> door that is open only on its chain. Cold grey Bengaluru daylight.

### Sunita Kulkarni — `sunita-figure.png`
> A Maharashtrian woman, 45, bank branch manager. Neat silk saree, a staff ID
> card on a lanyard, glasses, hair in a tight bun. Composed but very tense,
> one hand pressing the edge of a desk. Behind her, glass cabin walls and a
> blurred crowd queuing.

### Ramulu — `ramulu-figure.png`
> An old Telugu night watchman, 60, thin, white moustache, a faded khaki
> watchman's shirt and a lungi, a wooden stick in one hand. Under a single
> bare bulb at a godown gate at night. Pretending to be sleepy, eyes alert.

### Anjali D'Souza — `anjali-figure.png`
> A Goan-Catholic woman journalist, 33, short hair, a kurta over jeans, a
> cloth sling bag, a notebook full of numbers in one hand. Sharp, quick,
> confident. Behind her, out of focus, an old Irani café with bentwood chairs
> and marble tables.

### Joint Director K. Menon — `menon-figure.png`
> A tall, slim Malayali senior government officer, 52, silver hair combed
> back, rimless glasses, a well-cut grey suit with no tie, an expensive
> watch. Calm, polite, looking at his watch. Behind him, a blurred five-star
> hotel lobby.

**On their file, too.** Each person's photograph is also clipped to the first
page of their file, as a portrait cut from the interview picture. The cuts
are in `public/case-03/file-photos/`, one per person, with the same name. The
seed builder finds them by that name. A file that is not a person's own (a
service record, say) can show one with a line like
`- **Photo:** /case-03/file-photos/rao.webp`.

---

## The map

### `railway-map.png` — 1600 × 1200
> A clean, simple map of southern and western India in muted colours, close
> up on the peninsula: Mumbai, Hyderabad/Secunderabad, Bengaluru and Chennai.
> State borders in thin grey lines, the sea in pale blue, land in pale sand.
> A thin dark railway line runs Chennai → Bengaluru → Secunderabad → Mumbai.
> No labels, no text, no icons. Flat, like a printed atlas page.

A generator often draws the coastline wrong. A free map is safer:
OpenStreetMap or Natural Earth, cropped, with the credit on the credits
screen. Put the station names on it yourself.

---

## Evidence photographs

**Add to the end of each:**

> Police evidence photograph, India, 2016. Flat overhead light, a little
> grainy, a ruler or numbered tag beside the object where it makes sense. No
> text except what is described.

**`locker-photo.jpg` — the Locker 114 photograph.**

> A candid photo taken from across a busy narrow street in Sowcarpet,
> Chennai: a gold shop with glass counters. A plump trader in a cream silk
> shirt hands a cloth bag to a heavy-set police inspector in khaki uniform.
> Slightly blurry, as if taken in secret through traffic.

**`gymkhana-photos.jpg` — Anjali's photos.**

> A dim club card room with green baize tables. A silver-haired man in a grey
> suit and a plump man in a cream silk shirt sit at the same table. The
> plump man slides an envelope under the table. Grainy, long-lens, secret.

**`spanner.jpg` — the weapon.**

> A heavy rusty iron fish-plate spanner, the railway kind, lying on a steel
> evidence tray, wet, with an exhibit tag "4".

**`rain-cape.jpg` — the cape in the godown.**

> A folded khaki police rain-cape hanging on a nail on a tin wall, the
> collar turned out to show a stencil. Damp, one bare bulb.

**`waybill.jpg` — the parcel waybill.**

> A damp, creased Indian Railways parcel waybill on a wooden table, carbon
> copy paper, blue stamp marks. The writing is too blurred to read.

**`briefcase.jpg` — the briefcase.**

> A steel briefcase with three brass number dials, a handcuff still locked
> to its handle, on the lower berth of an old Indian train First AC coupe.
> Rain on the window.

---

## Three things to make by hand, not generate

Generators can't write clearly. These carry writing the players have to
read, so type or draw them yourself:

1. **The timetable page,** with the circled stations and the pencil cipher.
2. **Arun's notebook page,** with the number pairs.
3. **The kit number in the rain-cape collar:** "GRP MAS OUTPOST · KIT MAS-07".
