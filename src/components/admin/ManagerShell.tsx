"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StorylineEditor from "./StorylineEditor";
import SessionsPanel from "./SessionsPanel";
import FolderEditor from "./FolderEditor";
import EvidenceEditor from "./EvidenceEditor";
import FloorPlanEditor from "./FloorPlanEditor";
import LockEditor from "./LockEditor";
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
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#8a6a2e]/30 pb-4">
          <div>
            <p className="typewriter text-[10px] tracking-[0.32em] text-[#8a7b60]">
              CONTROL ROOM
            </p>
            <h1 className="typewriter mt-1 text-xl tracking-[0.14em] text-[#e8dcc4] sm:text-2xl">
              GAME MANAGER
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden font-mono text-[10px] text-[#6b5f4a] sm:inline">
              {email}
            </span>
            <Link
              href="/table"
              className="typewriter border border-[#8a6a2e] px-3 py-1.5 text-[10px] tracking-[0.18em] text-[#d8b268] hover:bg-[#8a6a2e]/20"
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
              className="typewriter border border-[#7d1f16] px-3 py-1.5 text-[10px] tracking-[0.18em] text-[#b4231a] hover:bg-[#7d1f16]/20"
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
              className={`typewriter border px-4 py-2 text-[11px] tracking-[0.2em] transition ${
                tab === t.id
                  ? "border-[#d8b268] bg-[#8a6a2e]/25 text-[#ffe9bd]"
                  : "border-[#4a3a2a] text-[#8a7b60] hover:border-[#8a6a2e] hover:text-[#d8b268]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <p className="typewriter mt-3 text-[10px] tracking-[0.16em] text-[#6b5f4a]">
          {active.hint.toUpperCase()}
        </p>

        {tab === "storylines" && <StorylineEditor />}
        {tab === "files" && <FolderEditor />}
        {tab === "evidence" && <EvidenceEditor />}
        {tab === "scenes" && <FloorPlanEditor />}
        {tab === "locks" && <LockEditor />}
        {tab === "sessions" && <SessionsPanel />}
      </div>
    </main>
  );
}
