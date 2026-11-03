"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { label, Problem, select, useStory } from "./shared";
import SlidesSection from "./SlidesSection";
import RequestsSection from "./RequestsSection";
import RulesSection from "./RulesSection";
import { AccusationSection, CheckSection, LookSection, ScoringSection } from "./CaseSections";

/**
 * A case from start to finish, with no SQL and no seed file.
 *
 * Making a case, its preset, publishing it, and its files, locks, devices,
 * scenes and people stay on their own tabs, which already do them. This tab
 * is the rest: the slides, the requests, the case's own rules, a look of its
 * own, the points, the ending, and a check before a room plays it.
 *
 * There are no versions: a change here is the case, at once, for every room
 * playing it. Decided 3 November 2026.
 */
const SECTIONS = [
  { id: "slides", text: "SLIDES" },
  { id: "requests", text: "REQUESTS" },
  { id: "rules", text: "RULES" },
  { id: "look", text: "LOOK" },
  { id: "scoring", text: "POINTS" },
  { id: "accusation", text: "ENDING" },
  { id: "check", text: "CHECK AND TEST" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

export default function StoryBuilder() {
  const [stories, setStories] = useState<{ id: string; title: string }[]>([]);
  const [storyId, setStoryId] = useState("");
  const [section, setSection] = useState<SectionId>("slides");
  const story = useStory(storyId);

  useEffect(() => {
    void supabase.from("storylines").select("id, title").order("sort_order").then(({ data }) => {
      const rows = (data ?? []) as { id: string; title: string }[];
      setStories(rows);
      setStoryId((cur) => cur || rows[0]?.id || "");
    });
  }, []);

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-[14rem]">
          <p className={label}>CASE</p>
          <select className={select} value={storyId} onChange={(e) => setStoryId(e.target.value)}>
            {stories.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </div>
        <nav className="flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" onClick={() => setSection(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`btn btn-sm ${section === s.id ? "btn-primary" : "btn-ghost"}`}>
              {s.text}
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-5">
        <Problem text={story.error} />
        {storyId && story.loaded && (
          <>
            {section === "slides" && <SlidesSection storyId={storyId} slides={story.slides} items={story.items} reload={story.reload} />}
            {section === "requests" && (
              <RequestsSection storyId={storyId} requests={story.requests} slides={story.slides}
                items={story.items} people={story.people} reload={story.reload} />
            )}
            {section === "rules" && <RulesSection storyId={storyId} slides={story.slides} items={story.items} requests={story.requests} />}
            {section === "look" && <LookSection storyId={storyId} />}
            {section === "scoring" && <ScoringSection storyId={storyId} />}
            {section === "accusation" && <AccusationSection storyId={storyId} people={story.people} />}
            {section === "check" && <CheckSection storyId={storyId} />}
          </>
        )}
      </div>
    </div>
  );
}
