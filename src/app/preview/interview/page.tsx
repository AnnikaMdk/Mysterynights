"use client";

import { useState } from "react";
import InterviewGrid from "@/components/interview/InterviewGrid";
import InterviewRoom from "@/components/interview/InterviewRoom";
import type { Folder, InterviewQuestion, InterviewReply } from "@/lib/types";

/**
 * A working interview room, on made-up people.
 *
 * This exists so the room can be looked at before schema-v16 has been run and
 * before a single question has been written — no sign-in, no case, no
 * database. It sits under /preview deliberately: everything under /interviews
 * is behind the proxy's auth and needs-a-case checks, and /interviews/preview
 * would also collide with the [id] route.
 *
 * It reads nothing and writes nothing. Delete this directory once the control
 * room can author interviews and there is real content to look at.
 */

const PEOPLE: Folder[] = [
  {
    id: "p1",
    storyline_id: null,
    title: "Morgan, Victoria",
    subject: "Head of Operations",
    kind: "person",
    cover_label: "ANALYST",
    is_suspect: true,
    // The two files already in public/interview. A bundled path is a
    // perfectly good value for these columns — they are not required to be
    // Storage URLs.
    interview_room_url: "/interview/morgan-room.png",
    interview_figure_url: "/interview/morgan-figure.png",
    interview_intro:
      "She was already sitting down when you came in. The file in front of her is her own.",
    interview_group: null,
    interview_summary: null,
    sort_order: 0,
    created_at: "",
  },
  {
    id: "p2",
    storyline_id: null,
    title: "Daniel Reed",
    subject: "CIA field operative, Lalaland",
    kind: "person",
    cover_label: "FIELD",
    is_suspect: true,
    // Deliberately imageless: this is what a person looks like before you
    // have made their pictures, and it has to look intentional.
    interview_room_url: null,
    interview_figure_url: null,
    interview_intro: "He asked how long this would take before he sat down.",
    interview_group: null,
    interview_summary: null,
    sort_order: 1,
    created_at: "",
  },
  {
    id: "p3",
    storyline_id: null,
    title: "Arjun Rao",
    subject: "Leader, Workers' Union",
    kind: "person",
    cover_label: "UNION",
    is_suspect: true,
    interview_room_url: null,
    interview_figure_url: null,
    interview_intro: "He has been here four hours and has not asked for a lawyer.",
    interview_group: null,
    interview_summary: null,
    sort_order: 2,
    created_at: "",
  },
  {
    id: "p4",
    storyline_id: null,
    title: "Maya Chen",
    subject: "Leader, Democratic Alliance",
    kind: "person",
    cover_label: "ALLIANCE",
    is_suspect: true,
    interview_room_url: null,
    interview_figure_url: null,
    interview_intro: null,
    interview_group: null,
    interview_summary: null,
    sort_order: 3,
    created_at: "",
  },
];

const QUESTIONS: Record<string, InterviewQuestion[]> = {
  p1: [
    {
      id: "q1",
      folder_id: "p1",
      sort_order: 0,
      question: "You compiled the original intelligence report. Walk me through it.",
      answer:
        "I compiled what came in. Signals from the Lalaland desk, two human sources, the Union's own bulletins. It went up the chain the same afternoon. I did not draw the conclusion — I assembled the material that the conclusion was drawn from. There is a difference and I would like it on the record.",
      tell: "She answers the question you asked, then answers one you did not.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q2",
      folder_id: "p1",
      sort_order: 1,
      question: "The Union manifesto. Who authored it?",
      answer:
        "The Workers' Union authored it. That is what it says on it. I received it as an attachment from the field and I logged it as received. If you are asking whether I read the metadata, no — nobody reads the metadata.",
      tell: "First time she has looked at the mirror rather than at you.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q3",
      folder_id: "p1",
      sort_order: 2,
      question: "Your report mentions violent escalation. Timestamped 09:07.",
      answer:
        "Then it was written at 09:07. I do not have the file in front of me. Reports get amended — a draft goes in, the picture firms up, the language firms up with it. The timestamp you are reading is the last save, not the first keystroke.",
      tell: "She has stopped using your rank.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q4",
      folder_id: "p1",
      sort_order: 3,
      question: "Who else had write access to that document?",
      answer:
        "Anyone on the desk. It is not a sealed system, it is a shared drive with a login. You are asking me to name someone and I am telling you the honest answer is eleven people, and I do not know which of them was at a terminal that night.",
      tell: "Answers quickly. Has not asked why you want to know.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q5",
      folder_id: "p1",
      sort_order: 4,
      question: "Do you know Daniel Reed?",
      answer: "Everyone on the Lalaland desk knows Daniel Reed.",
      tell: "The shortest answer she has given. Both hands now under the table.",
      figure_url: null,
      created_at: "",
    },
  ],
  p2: [
    {
      id: "q6",
      folder_id: "p2",
      sort_order: 0,
      question: "What was your assignment in Lalaland?",
      answer:
        "Monitoring political instability. That is the whole of it. I watched, I wrote it down, I sent it home. If you want somebody who made decisions you want somebody four pay grades above me.",
      tell: "Rehearsed. The phrasing does not change when the question does.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q7",
      folder_id: "p2",
      sort_order: 1,
      question: "There is a login against your name at 02:03. A deletion at 02:03:24.",
      answer:
        "Then I deleted something at two in the morning. I delete things most nights — drafts, duplicates, cables that came in twice. You are holding a log, not a confession.",
      tell: "Twenty-four seconds between logging in and deleting. He does not say what it was.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q8",
      folder_id: "p2",
      sort_order: 2,
      question: "The President's security file was altered before he died.",
      answer: "Was it.",
      tell: "Not a question. He did not ask by whom.",
      figure_url: null,
      created_at: "",
    },
  ],
  p3: [
    {
      id: "q9",
      folder_id: "p3",
      sort_order: 0,
      question: "The Union was planning something for that week.",
      answer:
        "We were planning a demonstration. Two hundred thousand people in the square, and not one of them armed. I have said this eleven times and I will say it again — we wanted him gone at an election. Killing him made him a martyr and made us the story. It was the worst thing that could have happened to us.",
      tell: "Angry, and the anger has not changed shape in four hours.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q10",
      folder_id: "p3",
      sort_order: 1,
      question: "Someone funded that demonstration. Anonymously.",
      answer:
        "Someone funds everything. Money arrived, we did not ask, and I will not pretend that was principled — it was a Tuesday and we needed buses. If you can tell me whose it was, I would genuinely like to know. I have been wondering since you sat down.",
      tell: "Leans in on the question rather than away from it.",
      figure_url: null,
      created_at: "",
    },
  ],
  p4: [
    {
      id: "q11",
      folder_id: "p4",
      sort_order: 0,
      question: "You were the President's closest ally.",
      answer:
        "I was his colleague. People keep upgrading that to friendship because it makes a better sentence. We agreed about the country and disagreed about the speed, and in the last month we disagreed about the speed rather a lot.",
      tell: "Corrects the premise before answering. Every time.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "q12",
      folder_id: "p4",
      sort_order: 1,
      question: "Disagreed about what, exactly?",
      answer:
        "He had begun moving away from Washington. Not dramatically — a vote here, a contract that went to the wrong bidder. I told him it would be noticed. He said being noticed was the point.",
      tell: "Says Washington rather than the Americans. Watches you when she says it.",
      figure_url: null,
      created_at: "",
    },
  ],
};

const REPLIES: Record<string, InterviewReply[]> = {
  q1: [
    {
      id: "r1a", question_id: "q1", sort_order: 0,
      reply: "Nobody is accusing you of anything.",
      response:
        "No. Not yet. But you have pulled the analyst rather than the desk chief, and I have been doing this long enough to know what that means. I would rather we both stopped pretending this is routine.",
      tell: "Relaxes very slightly, then catches herself doing it.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "r1b", question_id: "q1", sort_order: 1,
      reply: "Then who did draw the conclusion?",
      response:
        "It came back down to me already drawn. That is not unusual — assessment sits above collection and I am collection. What was unusual is that it came back within the hour, and it was longer than what I sent up.",
      tell: "Answers immediately. She has been waiting for this question.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "r1c", question_id: "q1", sort_order: 2,
      reply: "You are being very careful with your words.",
      response:
        "I am being accurate. There is a difference, and in my job the difference is the entire job. If I had been less careful eleven days ago you would not be sitting here.",
      tell: "First flash of temper. It goes as quickly as it came.",
      figure_url: null,
      created_at: "",
    },
  ],
  q5: [
    {
      id: "r5a", question_id: "q5", sort_order: 0,
      reply: "That is not what I asked.",
      response:
        "It is what I am answering. I know him the way you know the person three desks over. We have never worked a file together, we have never been in a room alone, and I could not tell you where he lives.",
      tell: "The denial is longer than the question needed.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "r5b", question_id: "q5", sort_order: 1,
      reply: "When did you last speak to him?",
      response:
        "I would have to check. Some time that week. It will be in the building log — everything is in the building log, which I assume is why you already have it.",
      tell: "Looks at the mirror rather than at you as she says it.",
      figure_url: null,
      created_at: "",
    },
    {
      id: "r5c", question_id: "q5", sort_order: 2,
      reply: "I have all night, Sarah.",
      response:
        "So do I. I have nowhere to be, no lawyer coming, and nothing I am keeping from you. What I do have is a report with my name on it that somebody else finished, and I would like that on the record before we go any further.",
      tell: "Sits back. It is the first time she has looked comfortable.",
      figure_url: null,
      created_at: "",
    },
  ],
};

export default function InterviewPreviewPage() {
  const [personId, setPersonId] = useState<string | null>(null);
  const [open, setOpen] = useState<InterviewQuestion | null>(null);
  const [chosen, setChosen] = useState<InterviewReply | null>(null);
  const [heard, setHeard] = useState<Set<string>>(new Set());
  const [asked, setAsked] = useState<Set<string>>(new Set(["q1"]));

  const person = PEOPLE.find((p) => p.id === personId) ?? null;

  if (!person) {
    return (
      <InterviewGrid
        people={PEOPLE}
        busy={false}
        error={null}
        onOpen={(id) => setPersonId(id)}
        onBack={() => setPersonId(null)}
      />
    );
  }

  return (
    <InterviewRoom
      person={person}
      questions={QUESTIONS[person.id] ?? []}
      asked={asked}
      open={open}
      replies={open ? (REPLIES[open.id] ?? []) : []}
      chosen={chosen}
      heard={heard}
      onReply={(r) => {
        setChosen(r);
        setHeard((prev) => new Set(prev).add(r.id));
      }}
      onType={async () => {}}
      askResult={null}
      onAsk={(q) => {
        setOpen(q);
        setChosen(null);
        setAsked((prev) => new Set(prev).add(q.id));
      }}
      onClose={() => {
        setOpen(null);
        setChosen(null);
      }}
      onBack={() => {
        setOpen(null);
        setChosen(null);
        setPersonId(null);
      }}
      busy={false}
      error={null}
    />
  );
}
