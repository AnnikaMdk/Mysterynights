"use client";

import { supabase } from "./supabase/client";

export const BUCKET = "dossier";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export type UploadResult = { url: string } | { error: string };

/**
 * Upload an image to the `dossier` bucket and hand back a public URL.
 *
 * `prefix` decides where it lands, and Storage policies enforce it:
 *   - "evidence" / "pages"   → admin only
 *   - "players/<user-id>"    → that player only
 */
export async function uploadImage(
  file: File,
  prefix: string,
): Promise<UploadResult> {
  if (!ALLOWED.includes(file.type)) {
    return { error: "That needs to be a JPG, PNG, WEBP, GIF or AVIF." };
  }
  if (file.size > MAX_BYTES) {
    return { error: "That image is over 8 MB. Try a smaller one." };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${prefix}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: false });

  if (error) return { error: error.message };

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl };
}

/** Where a given player is allowed to write. */
export const playerPrefix = (userId: string) => `players/${userId}`;
