"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StorylineEditor from "./StorylineEditor";
import SessionsPanel from "./SessionsPanel";
import FeaturesEditor from "./FeaturesEditor";
import StoryBuilder from "./builder/StoryBuilder";
import { useSession } from "@/components/SessionProvider";
import { MODULES, type TabModule } from "@/modules/registry";
import { MODULE_EDITORS } from "@/modules/editors";

type ModuleTabId = TabModule["id"];
type TabId = "storylines" | ModuleTabId | "builder" | "switches" | "sessions";

// The tools' tabs come from src/modules, in their declared order, between
// the case list and the switches.
const TABS: readonly { id: TabId; label: string; hint: string }[] = [
  {
    id: "storylines",
    label: "STORYLINES",
    hint: "The cases players choose between",
  },
  ...MODULES.filter((m): m is TabModule => "managerTab" in m)
    .sort((a, b) => a.managerTab.order - b.managerTab.order)
    .map((m) => ({ id: m.id, label: m.managerTab.label, hint: m.managerTab.hint })),
  {
    id: "builder",
    label: "BUILDER",
    hint: "Slides, requests, rules, the look, the points and the ending",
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
];

const isModuleTab = (id: TabId): id is ModuleTabId => id in MODULE_EDITORS;


export default function ManagerShell({ email }: { email: string }) {
  const [tab, setTab] = useState<TabId>("storylines");
  const { signOut } = useSession();
  const router = useRouter();

  const active = TABS.find((t) => t.id === tab)!;
  const Editor = isModuleTab(tab) ? MODULE_EDITORS[tab] : null;

  return (
    <main className="relative min-h-screen bg-[var(--th-room)] px-4 py-8 sm:px-5 sm:py-10">
      <div
        aria-hidden
        className="control-room-wash pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,var(--th-room-wash-a)_0%,var(--th-room-wash-b)_60%,var(--th-room-wash-c)_100%)]"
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
        {Editor && <Editor />}
        {tab === "builder" && <StoryBuilder />}
        {tab === "switches" && <FeaturesEditor />}
        {tab === "sessions" && <SessionsPanel />}
      </div>
    </main>
  );
}
