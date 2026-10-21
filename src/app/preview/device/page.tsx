"use client";

import { useState } from "react";
import PhoneDevice from "@/components/devices/PhoneDevice";
import LaptopDevice from "@/components/devices/LaptopDevice";
import type {
  DeviceCall,
  DeviceEmail,
  DeviceFile,
  DeviceNote,
  DeviceThread,
} from "@/lib/types";

/**
 * The handset and the laptop, with nothing behind them.
 *
 * The real devices read from open_device(), so before a case has been written
 * there is nothing to open. This page exists to look at the objects while the
 * content is still being authored in the Control Room.
 *
 * The content below is the actual case, because a device demonstrates nothing
 * on lorem: the whole point of these two objects is that the phone carries the
 * date that opens the laptop, and you cannot see whether that reads properly
 * until the messages are real. Richard Hale's handset, found with him.
 *
 * The password IS checked in the browser here, and that is the one thing about
 * this page that is a lie. On a real device unlock_device() checks it and the
 * emails do not exist in the page until the server says so. Do not copy this
 * handler anywhere.
 *
 * Delete alongside the other previews once there is a real device to open.
 */

/** Adrian Blake's date of birth, as the phone gives it. */
const PREVIEW_PASSWORD = "131184";

const THREADS: DeviceThread[] = [
  {
    id: "t1",
    contact_name: "Adrian Blake",
    contact_meta: "+1 703 555 0119",
    sort_order: 0,
    messages: [
      { id: "m1", is_them: false, body: "Happy birthday, Adrian.", sent_label: "00:02" },
      { id: "m2", is_them: true, body: "You remembered.", sent_label: "00:04" },
      {
        id: "m3",
        is_them: false,
        body: "12.11.84. I have remembered every year since I started counting.",
        sent_label: "00:05",
      },
      { id: "m4", is_them: true, body: "Go to bed, sir.", sent_label: "00:06" },
      {
        id: "m5",
        is_them: false,
        body: "Soon. There is a thing I need to put in writing first, and it concerns you.",
        sent_label: "00:11",
      },
    ],
  },
  {
    id: "t2",
    contact_name: "Victoria Morgan",
    contact_meta: "Head of Operations",
    sort_order: 1,
    messages: [
      { id: "m6", is_them: true, body: "Carter is back. He came in through Dulles on his own passport.", sent_label: "Tue 19:40" },
      { id: "m7", is_them: false, body: "On his own passport. From there.", sent_label: "Tue 19:52" },
      { id: "m8", is_them: true, body: "That is what I said when I saw it.", sent_label: "Tue 19:53" },
      { id: "m9", is_them: false, body: "Say nothing to the others yet. Not to any of the three.", sent_label: "Tue 20:04" },
    ],
  },
  {
    id: "t3",
    contact_name: "Marcus Reed",
    contact_meta: "Director of Tactical Operations",
    sort_order: 2,
    messages: [
      { id: "m10", is_them: true, body: "Armoury audit is done. Everything signed back in.", sent_label: "Mon 08:15" },
      { id: "m11", is_them: false, body: "Everything?", sent_label: "Mon 09:31" },
      { id: "m12", is_them: true, body: "Everything that was signed out.", sent_label: "Mon 09:33" },
    ],
  },
  {
    id: "t4",
    contact_name: "Daniel Carter",
    contact_meta: "Director of International Affairs",
    sort_order: 3,
    messages: [
      { id: "m13", is_them: true, body: "Landed. Nothing to report that will not keep until Thursday.", sent_label: "Tue 17:22" },
      { id: "m14", is_them: false, body: "Where did you land from, Daniel?", sent_label: "Tue 21:10" },
    ],
  },
  {
    id: "t5",
    contact_name: "Ethan Cole",
    contact_meta: "Director of Cyber Operations",
    sort_order: 4,
    messages: [
      { id: "m15", is_them: true, body: "I know. I worked it out about a year ago and I have said nothing.", sent_label: "Sun 23:47" },
      { id: "m16", is_them: false, body: "Worked what out.", sent_label: "Sun 23:58" },
      { id: "m17", is_them: true, body: "Who it goes to. I am not standing for it. I never was.", sent_label: "Mon 00:02" },
    ],
  },
  {
    id: "t6",
    contact_name: "Ethan — personal",
    contact_meta: "+1 571 555 0142",
    sort_order: 5,
    messages: [
      { id: "m18", is_them: true, body: "You should have told them there was a fifth name.", sent_label: "01:44" },
      { id: "m19", is_them: true, body: "Now they will find out the hard way.", sent_label: "01:45" },
    ],
  },
];

const NOTES: DeviceNote[] = [
  { id: "n1", title: "never the day itself", body: "never the day itself\n\ngate      190372\nstore 4   230917\nsafe      260558\nAB        131184\nbike      0184\ncar       7742", edited_label: "14 Nov" },
  { id: "n2", title: "Thursday", body: "Thursday\n\ngate motor, 8-10\ncall Jean back\nflowers — Friday, before 11\ncancel the car", edited_label: "Thu" },
  { id: "n3", title: "lake house", body: "lake house\n\ngutters\nboat out before the frost\nsomeone about the road", edited_label: "Nov" },
  { id: "n4", title: "milk, coffee, batteries (AA)", body: "milk, coffee, batteries (AA)\nbin bags\nthe good bread if they have it", edited_label: "Sun" },
];

const CALLS: DeviceCall[] = [
  { id: "c1", contact_name: "Adrian Blake", contact_meta: "+1 703 555 0119", direction: "out", duration_label: "11 min 2 sec", called_label: "00:14" },
  { id: "c2", contact_name: "Ethan — personal", contact_meta: "+1 571 555 0142", direction: "missed", duration_label: null, called_label: "01:46" },
  { id: "c3", contact_name: "Ethan — personal", contact_meta: "+1 571 555 0142", direction: "missed", duration_label: null, called_label: "01:51" },
  { id: "c4", contact_name: "Victoria Morgan", contact_meta: "Head of Operations", direction: "in", duration_label: "3 min 40 sec", called_label: "Tue 19:38" },
  { id: "c5", contact_name: "Marcus Reed", contact_meta: "Tactical Operations", direction: "in", duration_label: "48 sec", called_label: "Mon 09:30" },
  { id: "c6", contact_name: "Duty Desk", contact_meta: "Extension 1", direction: "out", duration_label: "1 min 12 sec", called_label: "Mon 07:02" },
];

const EMAILS: DeviceEmail[] = [
  {
    id: "e1",
    from_name: "Richard Hale",
    from_addr: "hale.r@cia.gov",
    to_addr: "legal-private@cia.gov",
    subject: "Succession — instrument of appointment",
    body:
      "Hold the attached until it is needed and do not circulate it.\n\nThe appointment is made. It has been made, in writing, since 2019.\n\nR.H.",
    sent_label: "23:41",
    unread: true,
  },
  {
    id: "e2",
    from_name: "Daniel Carter",
    from_addr: "carter.d@cia.gov",
    to_addr: "hale.r@cia.gov",
    subject: "RE: Travel — week of the 9th",
    body:
      "Routine liaison, nothing on the record required.\n\nI will brief you Thursday. It is not a country we have an embassy in at present, which is precisely why the channel is worth keeping open.\n\nD.C.",
    sent_label: "Tue 17:30",
    unread: true,
  },
  {
    id: "e3",
    from_name: "Victoria Morgan",
    from_addr: "morgan.v@cia.gov",
    to_addr: "hale.r@cia.gov",
    subject: "Border posture — eastern desk",
    body:
      "Two divisions have moved to the line in the last eleven days. Our assessment is that it is a posture and not an intention, but the assessment is eleven days old.\n\nIf Carter has been in the room with them, we should be told what was said. I am asking as Operations, not as a friend.\n\nV.",
    sent_label: "Tue 09:12",
    unread: false,
  },
  {
    id: "e4",
    from_name: "Tactical Operations",
    from_addr: "no-reply@tacops.cia.gov",
    to_addr: "hale.r@cia.gov",
    subject: "Armoury reconciliation — Q4",
    body:
      "Quarterly reconciliation complete.\n\nAll service weapons accounted for. Restricted-issue sidearms (Tier III) remain limited to tactical teams under Director Reed's signature. No Tier III item is issued outside a sanctioned operation.\n\nNo action required.",
    sent_label: "Mon 08:02",
    unread: false,
  },
  {
    id: "e5",
    from_name: "Facilities",
    from_addr: "no-reply@facilities.cia.gov",
    to_addr: "all-directors@cia.gov",
    subject: "Residence detail — reduced cover Thursday",
    body:
      "The residence detail will run at reduced cover between 22:00 Thursday and 04:00 Friday owing to the training rotation.\n\nDirectorate-level staff have been notified. No visitors are logged for that window.",
    sent_label: "Mon 16:20",
    unread: false,
  },
];

const FILES: DeviceFile[] = [
  {
    id: "f1",
    folder: "Photographs",
    name: "AB-1998-langley.jpg",
    kind: "image",
    body: null,
    // Placeholder art. The real photograph — four people, one of them a much
    // younger Adrian Blake — is uploaded per case in the Control Room.
    image_url: "/approach/50-ops.webp",
    size_label: "1.4 MB",
  },
  {
    id: "f2",
    folder: "Photographs",
    name: "AB-graduation.jpg",
    kind: "image",
    body: null,
    image_url: "/approach/10-facade.webp",
    size_label: "980 KB",
  },
  {
    id: "f3",
    folder: "Photographs",
    name: "about-these.txt",
    kind: "doc",
    body:
      "Four of us, and the boy on the end carrying the case.\n\nHe was fourteen and he had already worked out what the rest\nof them were doing. I have kept every photograph of him and\nfiled none of them under his name.\n\nThe initials are enough. Anyone who needs to know who he is\nalready knows.",
    image_url: null,
    size_label: "1 KB",
  },
];

export default function DevicePreviewPage() {
  const [locked, setLocked] = useState(true);
  const [attemptsLeft, setAttemptsLeft] = useState(5);

  /* Preview only. See the note at the top of this file. */
  async function onUnlock(guess: string) {
    const correct = guess.trim() === PREVIEW_PASSWORD;
    if (correct) {
      setLocked(false);
      return { correct: true, message: "Signed in." };
    }
    setAttemptsLeft((n) => Math.max(n - 1, 0));
    return { correct: false, message: "That is not the password." };
  }

  return (
    <main className="min-h-screen bg-[var(--th-night)] px-5 py-10 text-[var(--th-text)] sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12">
        <header className="flex flex-col gap-2">
          <p className="font-mono text-[12px] tracking-[0.18em] text-[var(--th-accent)]">
            PREVIEW · DEVICES
          </p>
          <h1 className="font-mono text-2xl font-bold tracking-[0.12em] text-[var(--th-text-bright)]">
            Recovered from the residence
          </h1>
          <p className="max-w-[62ch] text-sm leading-relaxed text-[var(--th-text-dim)]">
            Richard Hale&rsquo;s handset and laptop. The phone opens on contact; the laptop
            wants six digits. Read the top conversation on the phone and the laptop opens —
            that chain is what these two objects exist to carry.
          </p>
          <p className="max-w-[62ch] text-xs leading-relaxed text-[var(--th-text-faint)]">
            On this page only, the password is checked in the browser. On a real device the
            server checks it and the emails are not in the page until it says yes. The two
            photographs are placeholder art; real ones are uploaded per case.
          </p>
        </header>

        <section className="flex flex-col gap-5">
          <h2 className="font-mono text-[13px] tracking-[0.18em] text-[var(--th-text-dim)]">
            HANDSET · R. HALE
          </h2>
          <div className="flex flex-wrap items-start gap-8">
            {/* Both states side by side: a locked handset sends no threads,
                no calls and no notes, so the passcode screen is the only
                thing there is to draw. */}
            <PhoneDevice
              ownerName="Richard Hale"
              threads={[]}
              calls={[]}
              notes={[]}
              locked
              lockHint="Four digits."
              attemptsLeft={5}
              onUnlock={async (guess) =>
                guess === "0361"
                  ? { correct: true, message: "The phone opens." }
                  : { correct: false, message: "Wrong passcode." }
              }
            />
            <PhoneDevice
              ownerName="Richard Hale"
              threads={THREADS}
              calls={CALLS}
              notes={NOTES}
            />
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-[13px] tracking-[0.18em] text-[var(--th-text-dim)]">
              LAPTOP · R. HALE
            </h2>
            {!locked && (
              <button
                type="button"
                onClick={() => {
                  setLocked(true);
                  setAttemptsLeft(5);
                }}
                className="border border-[var(--th-line)] px-3 py-1.5 font-mono text-[12px] tracking-[0.12em] text-[var(--th-text-dim)] transition hover:border-[var(--th-accent)] hover:text-[var(--th-accent)]"
              >
                LOCK IT AGAIN
              </button>
            )}
          </div>
          <LaptopDevice
            label="Richard Hale — residence laptop"
            ownerName="Richard Hale"
            lockHint="Six digits."
            locked={locked}
            attemptsLeft={attemptsLeft}
            emails={locked ? [] : EMAILS}
            files={locked ? [] : FILES}
            onUnlock={onUnlock}
          />
        </section>
      </div>
    </main>
  );
}
