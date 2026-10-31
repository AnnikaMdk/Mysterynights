"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import FloorPlanScene from "@/components/FloorPlanScene";
import type { FloorPlan, FloorPlanHotspotPublic } from "@/lib/types";
import BackLink from "@/components/BackLink";

export default function FloorPlanPage() {
  const { id } = useParams<{ id: string }>();
  const { settings } = useSettings();
  const { player, session, loading: sessionLoading } = useSession();

  const [plan, setPlan] = useState<FloorPlan | null>(null);
  const [hotspots, setHotspots] = useState<FloorPlanHotspotPublic[]>([]);
  const [alreadyFound, setAlreadyFound] = useState(false);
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
        { data: planRow },
        { data: hotspotRows },
        { data: attemptRows },
      ] = await Promise.all([
        supabase
          .from("session_floor_plan_access")
          .select("floor_plan_id")
          .eq("session_id", session.id)
          .eq("floor_plan_id", id)
          .maybeSingle(),
        supabase
          .from("player_floor_plan_access")
          .select("floor_plan_id")
          .eq("player_id", player.id)
          .eq("floor_plan_id", id)
          .maybeSingle(),
        supabase.from("floor_plans").select("*").eq("id", id).maybeSingle(),
        supabase
          .from("floor_plan_hotspots_public")
          .select("*")
          .eq("floor_plan_id", id)
          .order("sort_order"),
        supabase
          .from("player_hotspot_attempts")
          .select("id")
          .eq("player_id", player.id)
          .eq("floor_plan_id", id)
          .eq("was_correct", true)
          .limit(1),
      ]);

      if (cancelled) return;

      // Released to the whole case, or handed to this player alone.
      if (!groupGrant && !personalGrant) {
        setState("denied");
        return;
      }
      if (!planRow) {
        setState("missing");
        return;
      }

      setPlan(planRow as FloorPlan);
      setHotspots((hotspotRows ?? []) as FloorPlanHotspotPublic[]);
      setAlreadyFound((attemptRows ?? []).length > 0);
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

      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3 pr-14 sm:pr-16">
          <BackLink
            source={{ table: "floor_plans", value: id }}
            className="typewriter text-[13px] tracking-[0.12em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
            deskLabel="‹ BACK TO THE TABLE"
          />
          {plan && (
            <h1 className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-text-bright)] sm:text-base sm:tracking-[0.1em]">
              {plan.title}
            </h1>
          )}
        </header>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          {(state === "loading" || sessionLoading) && (
            <p className="typewriter text-xs tracking-[0.18em] text-[var(--th-mute)]">
              UNROLLING THE PLAN…
            </p>
          )}

          {state === "missing" && (
            <p className="typewriter text-xs tracking-[0.12em] text-[var(--th-thread)]">
              NO SUCH SCENE.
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
                    "This scene has not been released to you.\n\nIf you think that's a mistake, it isn't."
                  }
                </p>
              </div>
            </div>
          )}

          {state === "ready" && plan && (
            <FloorPlanScene
              plan={plan}
              hotspots={hotspots}
              alreadyFound={alreadyFound}
            />
          )}
        </div>
      </div>
    </main>
  );
}
