"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StorylineEditor from "./StorylineEditor";
import SessionsPanel from "./SessionsPanel";
import FolderEditor from "./FolderEditor";
import EvidenceEditor from "./EvidenceEditor";
import InterviewEditor from "./InterviewEditor";
import FloorPlanEditor from "./FloorPlanEditor";
import LockEditor from "./LockEditor";
import DeviceEditor from "./DeviceEditor";
import PlacesEditor from "./PlacesEditor";
import FeaturesEditor from "./FeaturesEditor";
import { useSession } from "@/components/SessionProvider";

const TABS = [
  {
    id: "storylines",
    label: "STORYLINES",
    hint: "The cases players choose between",
  },
  { id: "files", label: "FILES", hint: "Build the folders and their pages" },
  { id: "evidence", label: "EVIDENCE", hint: "Write clues players can pin" },
  {
    id: "interviews",
    label: "INTERVIEWS",
    hint: "Put the suspects in a chair and write what they say",
  },
  {
    id: "scenes",
    label: "SCENES",
    hint: "Floor plans players search for hidden things",
  },
  {
    id: "locks",
    label: "LOCKS",
    hint: "Ciphers and keypads players have to crack",
  },
  {
    id: "devices",
    label: "DEVICES",
    hint: "Phones and laptops, and what is on them",
  },
  {
    id: "map",
    label: "MAP",
    hint: "The places on the case map, and what is in each one",
  },
  {
    id: "switches",
    label: "SWITCHES",
    hint: "Turn each tool on or off for a case",
  },
  {
    id: "sessions",
    label: "CASES IN PLAY",
    hint: "Who is playing what, and what they have been given",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ManagerShell({ email }: { email: string }) {
  const [tab, setTab] = useState<TabId>("storylines");
  const { signOut } = useSession();
  const router = useRouter();

  const active = TABS.find((t) => t.id === tab)!;

  return (
    <main className="relative min-h-screen bg-[#0d0b09] px-4 py-8 sm:px-5 sm:py-10">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#241c14_0%,#0c0a08_60%,#050403_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--th-brass)]/30 pb-4">
          <div>
            <p className="typewriter text-[10px] tracking-[0.32em] text-[var(--th-mute-warm)]">
              CONTROL ROOM
            </p>
            <h1 className="typewriter mt-1 text-xl tracking-[0.14em] text-[var(--th-text-bright)] sm:text-2xl">
              GAME MANAGER
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden font-mono text-[10px] text-[var(--th-mute)] sm:inline">
              {email}
            </span>
            <Link
              href="/table"
              className="btn btn-ghost btn-sm"
            >
              THE TABLE
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push("/");
                router.refresh();
              }}
              className="btn btn-ghost btn-sm"
            >
              SIGN OUT
            </button>
          </div>
        </header>

        <nav className="mt-5 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={`btn ${tab === t.id ? "btn-primary" : "btn-ghost"}`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <p className="typewriter mt-3 text-[10px] tracking-[0.16em] text-[var(--th-mute)]">
          {active.hint.toUpperCase()}
        </p>

        {tab === "storylines" && <StorylineEditor />}
        {tab === "files" && <FolderEditor />}
        {tab === "evidence" && <EvidenceEditor />}
        {tab === "interviews" && <InterviewEditor />}
        {tab === "scenes" && <FloorPlanEditor />}
        {tab === "locks" && <LockEditor />}
        {tab === "devices" && <DeviceEditor />}
        {tab === "map" && <PlacesEditor />}
        {tab === "switches" && <FeaturesEditor />}
        {tab === "sessions" && <SessionsPanel />}
      </div>
    </main>
  );
}
