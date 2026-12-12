"use client";

import { useState } from "react";
import StationInterviews from "@/components/interview/station/StationInterviews";
import StationRoom from "@/components/interview/station/StationRoom";
import StationCounter from "@/components/requests/StationCounter";
import TempleInterviews from "@/components/interview/temple/TempleInterviews";
import TempleRoom from "@/components/interview/temple/TempleRoom";
import TempleCounter from "@/components/requests/TempleCounter";
import StationDesk from "@/components/desk/StationDesk";
import TempleDesk from "@/components/desk/TempleDesk";
import type { DeskProps } from "@/components/desk/types";
import type { Folder, InterviewQuestion, InterviewReply, RequestMenuRow } from "@/lib/types";

/**
 * The Indian themes' desk, interview list, interview room and request desk,
 * on sample text with Platform 9's pictures. It reads nothing and writes nothing.
 * Nothing here is from the story: the lines are stand-ins.
 */

const person = (id: string, title: string, subject: string, suspect = false): Folder => ({
  id,
  storyline_id: null,
  title,
  subject,
  kind: "person",
  cover_label: null,
  is_suspect: suspect,
  interview_room_url: id === "none" ? null : `/interview/case-03/${id}.webp`,
  interview_figure_url: null,
  interview_intro: "Sample line. This is where the opening note about the person goes, before anyone speaks.",
  interview_group: null,
  interview_summary: null,
  sort_order: 0,
  created_at: "",
});

const PEOPLE = [
  person("rekha", "Sample person 1", "Sample description"),
  person("rao", "Sample person 2", "Sample description", true),
  person("sunita", "Sample person 3", "Sample description"),
  person("menon", "Sample person 4", "Sample description", true),
  person("farhan", "Sample person 5", "Sample description"),
  person("lakshmi", "Sample person 6", "Sample description"),
  person("iqbal", "Sample person 7", "Sample description"),
  person("none", "No picture yet", "Sample description"),
];

const STATES = ["open", "open", "closed", "available", "available", "unavailable", "available", "available"] as const;

const question = (n: number, text: string, answer: string): InterviewQuestion =>
  ({ id: `q${n}`, folder_id: "rekha", question: text, answer, sort_order: n, created_at: "" }) as InterviewQuestion;

const QUESTIONS = [
  question(1, "Sample question, already asked?", "Sample answer."),
  question(
    2,
    "A longer sample question, to see how two lines of writing sit on the sheet?",
    "Sample answer. It runs to a few sentences, so the typing can be seen. It stops when it has been said.",
  ),
  question(3, "A third sample question?", "Sample answer."),
];

const REPLIES = [1, 2].map(
  (n) =>
    ({ id: `r${n}`, question_id: "q2", reply: `Sample reply ${n}.`, response: "Sample response to that.", sort_order: n, created_at: "" }) as unknown as InterviewReply,
);

const MENU: RequestMenuRow[] = Array.from({ length: 22 }, (_, i) => ({
  request_id: `m${i}`,
  label: i % 4 === 1 ? `Sample request ${i + 1}, long enough to run on to a second line on a phone` : `Sample request ${i + 1}`,
  answered: i > 18,
  granted: i > 18 ? i !== 20 : null,
  response: i > 18 ? "Sample reply from the desk. It can be a sentence or two." : null,
  asked_at: null,
}));

const DESK = [
  ...["person", "person", "case", "case", "person", "case"].map((kind, i) => ({
    kind: "folder",
    data: { ...PEOPLE[0], id: `f-sample${i}`, kind, title: i === 2 ? "A sample file with a longer name" : `Sample file ${i + 1}` },
  })),
  ...[1, 2].map((n) => ({ kind: "floorplan", data: { id: `p-sample${n}`, title: `Sample scene ${n}` } })),
  ...[1, 2].map((n) => ({
    kind: "lock",
    data: { id: `l-sample${n}`, title: `Sample lock ${n}`, kind: "digits", code_length: 4, image_url: null },
  })),
  { kind: "device", data: { id: "d-sample", label: "Sample telephone", owner_name: null, kind: "phone", is_locked: true } },
] as unknown as DeskProps["items"];

export default function Sample({ look }: { look: "bazaar" | "pichwai" }) {
  const old = look === "pichwai";
  const [Desk, Interviews, Room, Counter] = old
    ? [TempleDesk, TempleInterviews, TempleRoom, TempleCounter]
    : [StationDesk, StationInterviews, StationRoom, StationCounter];
  const [screen, setScreen] = useState("list");
  const [open, setOpen] = useState<InterviewQuestion | null>(null);
  const [chosen, setChosen] = useState<InterviewReply | null>(null);
  const [asked, setAsked] = useState(new Set(["q1"]));
  const [typed, setTyped] = useState<string | null>(null);
  const [menu, setMenu] = useState(MENU);
  const [choice, setChoice] = useState("");
  const [just, setJust] = useState<string | null>(null);

  const who = PEOPLE.find((p) => p.id === screen);

  return (
    <div data-theme={look}>
      <nav className="fixed bottom-3 left-1/2 z-[60] flex -translate-x-1/2 gap-4 rounded bg-black/80 px-4 py-2 text-[13px] text-white">
        {[["table", "Desk"], ["list", "Interviews"], ["desk", "Requests"]].map(([id, name]) => (
          <button key={id} type="button" onClick={() => setScreen(id)} className={screen === id ? "font-bold underline" : ""}>
            {name}
          </button>
        ))}
      </nav>
      {screen === "table" ? (
        <Desk
          player={{ name: "Sample" } as DeskProps["player"]}
          session={null}
          items={DESK}
          solvedLocks={new Set(["l-sample2"])}
          openedDevices={new Set()}
          justArrived={new Set()}
          stage={"open" as DeskProps["stage"]}
          filed={false}
          waitingOn={null as never}
          live
          busy={false}
          error={null}
          isAdmin={false}
          grain={false}
          place={null}
          hasMap
          showInterviews
          showRequests
          showEvidence
          showStandings
          briefingUnread={0}
        />
      ) : screen === "desk" ? (
        <Counter
          menu={menu}
          choice={choice}
          onChoose={setChoice}
          onSubmit={() => {
            setMenu((rows) =>
              rows.map((m) =>
                m.request_id === choice ? { ...m, answered: true, granted: true, response: "Sample reply from the desk." } : m,
              ),
            );
            setJust(choice);
            setChoice("");
          }}
          justAnswered={just}
          loaded
          busy={false}
          error={null}
        />
      ) : who ? (
        <Room
          person={who}
          questions={who.id === "rekha" ? QUESTIONS : []}
          asked={asked}
          open={open}
          replies={open?.id === "q2" ? REPLIES : []}
          chosen={chosen}
          heard={new Set()}
          onReply={setChosen}
          onAsk={(q) => {
            setOpen(q);
            setChosen(null);
            setAsked((s) => new Set(s).add(q.id));
          }}
          onType={async (t) => setTyped(t)}
          askResult={
            typed
              ? {
                  asked: typed,
                  result: {
                    matched: true,
                    question: "Sample question it was taken as?",
                    answer: "Sample answer to what you typed.",
                    tell: "Sample note on how they looked.",
                    replies: [{ id: "s1", reply: "Sample follow-up question?" }],
                  } as never,
                }
              : null
          }
          onClose={() => setOpen(null)}
          onBack={() => setScreen("list")}
          busy={false}
          error={null}
        />
      ) : (
        <Interviews
          people={PEOPLE}
          roster={Object.fromEntries(PEOPLE.map((p, i) => [p.id, { state: STATES[i] }])) as never}
          picksLeft={2}
          busy={false}
          error={null}
          onOpen={setScreen}
          onAskAtDesk={() => setScreen("desk")}
          onBack={() => setScreen("table")}
        />
      )}
    </div>
  );
}
