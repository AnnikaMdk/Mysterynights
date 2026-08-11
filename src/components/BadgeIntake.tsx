"use client";

import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import { playSfx, SFX } from "@/lib/sfx";
import { useSettings } from "@/lib/settings";
import BadgeCard from "./BadgeCard";

/**
 * Hands a new operative their ID card the first time they sign in.
 *
 * Station, badge number and rank are minted at signup, so the card arrives
 * already filled in and the only thing asked of them is a name — it should
 * feel issued, not filled out.
 */
export default function BadgeIntake() {
  const { player, user, refreshPlayer, loading } = useSession();
  const { settings } = useSettings();

  if (loading || !player || player.onboarded) return null;

  async function sign(name: string) {
    if (!player) return "No profile to sign.";

    const { error } = await supabase
      .from("players")
      .update({ name, onboarded: true })
      .eq("id", player.id);

    if (error) return error.message;

    if (settings.sfx) playSfx(SFX.pageFlip, settings.volume);

    // Let the stamp land and the card leave before it unmounts.
    window.setTimeout(() => {
      refreshPlayer();
    }, 1000);

    return null;
  }

  return <BadgeCard player={player} email={user?.email} onSign={sign} />;
}
