"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import FileBook from "@/components/FileBook";
import type { Folder, FolderPage } from "@/lib/types";
import BackLink from "@/components/BackLink";

export default function FolderViewerPage() {
  const { id } = useParams<{ id: string }>();
  const { settings } = useSettings();
  const { player, session, loading: sessionLoading } = useSession();

  const [folder, setFolder] = useState<Folder | null>(null);
  const [pages, setPages] = useState<FolderPage[]>([]);
  const [state, setState] = useState<"loading" | "denied" | "ready" | "missing">(
    "loading",
  );

  useEffect(() => {
    if (sessionLoading) return;
    if (!session || !player) return;

    let cancelled = false;

    (async () => {
      const [
        { data: groupGrant },
        { data: personalGrant },
        { data: folderRow },
        { data: pageRows },
      ] = await Promise.all([
          supabase
            .from("session_access")
            .select("folder_id")
            .eq("session_id", session.id)
            .eq("folder_id", id)
            .maybeSingle(),
          supabase
            .from("player_access")
            .select("folder_id")
            .eq("player_id", player.id)
            .eq("folder_id", id)
            .maybeSingle(),
          supabase.from("folders").select("*").eq("id", id).maybeSingle(),
          supabase
            .from("folder_pages")
            .select("*")
            .eq("folder_id", id)
            .order("page_order", { ascending: true }),
        ]);

      if (cancelled) return;

      // RLS hides ungranted folders outright, so "not found" and "not yours"
      // arrive the same way. The access row tells them apart.
      // Released to the whole case, or handed to this player alone.
      if (!groupGrant && !personalGrant) {
        setState("denied");
        return;
      }
      if (!folderRow) {
        setState("missing");
        return;
      }

      setFolder(folderRow as Folder);
      setPages((pageRows ?? []) as FolderPage[]);
      setState("ready");
    })();

    return () => {
      cancelled = true;
    };
  }, [id, player, session, sessionLoading]);

  return (
    <main className="desk relative min-h-screen overflow-hidden">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <Notebook />
      <StoryBeats />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3 pr-14 sm:pr-16">
          <BackLink
            source={{ table: "folders", value: id }}
            className="typewriter text-[13px] tracking-[0.12em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
            deskLabel="‹ BACK TO THE TABLE"
          />
          {folder && (
            <h1 className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-text-bright)] sm:text-base sm:tracking-[0.1em]">
              {folder.title}
            </h1>
          )}
        </header>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          {(state === "loading" || sessionLoading) && (
            <p className="typewriter text-xs tracking-[0.18em] text-[var(--th-mute)]">
              OPENING THE FOLDER…
            </p>
          )}

          {state === "missing" && (
            <p className="typewriter text-xs tracking-[0.12em] text-[var(--th-thread)]">
              NO SUCH FILE.
            </p>
          )}

          {state === "denied" && (
            <div className="paper grain animate-[riseIn_.5s_ease-out] max-w-sm rotate-[-1deg] p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,.8)]">
              <div className="relative z-10">
                <span className="stamp inline-block rotate-[-6deg] text-[12px]">
                  Access denied
                </span>
                <p className="dossier-body mt-5">
                  {
                    "This folder has not been released to you.\n\nIf you think that's a mistake, it isn't."
                  }
                </p>
              </div>
            </div>
          )}

          {state === "ready" && folder && <FileBook folder={folder} pages={pages} />}
        </div>
      </div>
    </main>
  );
}
