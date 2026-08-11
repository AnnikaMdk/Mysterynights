"use client";

import { supabase } from "@/lib/supabase/client";
import { useSession } from "@/components/SessionProvider";
import { playSfx, SFX } from "@/lib/sfx";
import { useSettings } from "@/lib/settings";
import { playerPrefix, uploadImage } from "@/lib/storage";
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

  /** Storage only lets a player write under players/<their-uid>/. */
  async function takePhoto(file: File) {
    if (!player || !user) return { error: "Not signed in." };

    const uploaded = await uploadImage(file, playerPrefix(user.id));
    if ("error" in uploaded) return uploaded;

    const { error } = await supabase
      .from("players")
      .update({ avatar_url: uploaded.url })
      .eq("id", player.id);

    if (error) return { error: error.message };

    // Keep the provider in step, so the photo is already there on the profile
    // screen and on anything showing their face later.
    refreshPlayer();
    return uploaded;
  }

  return (
    <BadgeCard
      player={player}
      email={user?.email}
      onSign={sign}
      onPhoto={takePhoto}
    />
  );
}
