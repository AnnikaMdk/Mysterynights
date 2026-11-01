"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import FogBackground from "@/components/FogBackground";
import { useSettings } from "@/lib/settings";

type Mode = "signin" | "signup";

/**
 * Where auth should come back to.
 *
 * window.location.origin is right in almost every case — localhost in dev,
 * the deployed domain in production, and preview URLs sort themselves out.
 * NEXT_PUBLIC_SITE_URL overrides it when you need every link to point at the
 * canonical domain no matter which host served the page.
 *
 * Whatever this resolves to must also be listed under
 * Supabase → Authentication → URL Configuration → Redirect URLs, or Supabase
 * discards it and falls back to the project's Site URL.
 */
function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  return configured || window.location.origin;
}

/**
 * What the sign-in page says when it has been sent here by a failed
 * confirmation link. The slugs are set by src/app/auth/callback/route.ts.
 *
 * Every one of these ends by telling somebody what to do next, because all of
 * them happen to a person standing in a room waiting to play, and "PKCE code
 * verifier not found in storage" tells them nothing they can act on.
 */
const LINK_ERRORS: Record<string, string> = {
  wrong_browser:
    "That link was opened somewhere other than the browser you signed up in — a phone, or your mail app's own viewer. Your account was still created, so just sign in below with the same email and password.",
  link_expired:
    "That confirmation link has expired. Sign in below; if it still refuses, sign up again to get a fresh one.",
  link_used:
    "That confirmation link has already been used. Sign in below with the email and password you chose.",
  missing_code:
    "That link arrived without its confirmation code. Sign in below, or sign up again for a new one.",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { settings } = useSettings();

  const nextPath = params.get("next") ?? "/table";
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(() => {
    const raw = params.get("error");
    if (!raw) return null;
    return LINK_ERRORS[raw] ?? raw;
  });

  async function withEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${siteOrigin()}/auth/callback` },
      });

      if (error) {
        setError(error.message);
        setBusy(false);
        return;
      }

      // With email confirmation on, there's no session yet.
      if (!data.session) {
        setNotice("Check your inbox. There's a confirmation link waiting.");
        setBusy(false);
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
        setBusy(false);
        return;
      }
    }

    router.replace(nextPath);
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--th-night)] px-5 py-12">
      {settings.fog ? (
        <FogBackground />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,var(--th-entry-wash-a)_0%,var(--th-room)_55%,var(--th-entry-wash-c)_100%)]"
        />
      )}
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />

      <div className="paper grain animate-[riseIn_.7s_ease-out] relative z-10 w-full max-w-sm rotate-[-0.5deg] p-7 shadow-[0_26px_70px_rgba(0,0,0,.9)] sm:p-9">
        <div className="relative z-10">
          <p className="typewriter text-[12px] tracking-[0.18em] text-[var(--th-label)]">
            PERSONNEL INTAKE
          </p>
          <h1 className="typewriter mt-2 text-2xl leading-tight tracking-[0.1em] text-[var(--th-ink)]">
            {mode === "signin" ? "SIGN IN" : "REGISTER"}
          </h1>
          <div className="mt-3 h-px w-full bg-[var(--th-label)]/45" />

          <form onSubmit={withEmail} className="mt-6 grid gap-4">
            <div>
              <label
                htmlFor="email"
                className="typewriter block text-[12px] tracking-[0.12em] text-[var(--th-label)]"
              >
                EMAIL
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 font-mono text-base text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="typewriter block text-[12px] tracking-[0.12em] text-[var(--th-label)]"
              >
                PASSWORD
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full border-0 border-b border-[var(--th-label)]/70 bg-transparent pb-1 font-mono text-base text-[var(--th-ink)] focus:border-[var(--th-mark)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn btn-primary mt-1 w-full"
            >
              {busy ? "…" : mode === "signin" ? "SIGN IN" : "CREATE ACCOUNT"}
            </button>
          </form>

          {error && (
            <p className="mt-4 font-mono text-[13px] leading-relaxed text-[var(--th-danger)]">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-4 font-mono text-[13px] leading-relaxed text-[var(--th-ink-ok)]">
              {notice}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === "signin" ? "signup" : "signin"));
              setError(null);
              setNotice(null);
            }}
            className="typewriter mt-6 text-[13px] tracking-[0.1em] text-[var(--th-label)] underline underline-offset-4 hover:text-[var(--th-mark)]"
          >
            {mode === "signin"
              ? "NO FILE ON RECORD? REGISTER"
              : "ALREADY ON FILE? SIGN IN"}
          </button>

          <Link
            href="/"
            className="typewriter mt-5 block text-[12px] tracking-[0.12em] text-[var(--th-label)] hover:text-[var(--th-mark)]"
          >
            ‹ BACK TO THE DOOR
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-[var(--th-night)]">
          <p className="typewriter text-xs tracking-[0.18em] text-[var(--th-mute)]">
            OPENING THE DOOR…
          </p>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
