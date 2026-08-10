"use client";

import { createBrowserClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  // This throws while prerendering, which fails the build rather than shipping
  // a broken app. On Vercel that surfaces as a bare 404 on the domain, so spell
  // out both fixes here — the build log is the only place you'll see this.
  throw new Error(
    [
      "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      "",
      "  Locally:  copy .env.example to .env.local and fill both in.",
      "  On Vercel: Project → Settings → Environment Variables, add both,",
      "             then redeploy — adding them does not rebuild on its own.",
    ].join("\n"),
  );
}

/** Single shared browser client — reused so Realtime opens one socket. */
export const supabase = createBrowserClient(url, key);
