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
  const [error, setError] = useState<string | null>(params.get("error"));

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#070605] px-5 py-12">
      {settings.fog ? (
        <FogBackground />
      ) : (
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,#241b14_0%,#0d0b09_55%,#040303_100%)]"
        />
      )}
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />

      <div className="paper grain animate-[riseIn_.7s_ease-out] relative z-10 w-full max-w-sm rotate-[-0.5deg] p-7 shadow-[0_26px_70px_rgba(0,0,0,.9)] sm:p-9">
        <div className="relative z-10">
          <p className="typewriter text-[10px] tracking-[0.3em] text-[#6b5836]">
            PERSONNEL INTAKE
          </p>
          <h1 className="typewriter mt-2 text-2xl leading-tight tracking-[0.14em] text-[#2c231a]">
            {mode === "signin" ? "SIGN IN" : "REGISTER"}
          </h1>
          <div className="mt-3 h-px w-full bg-[#6b5836]/45" />

          <form onSubmit={withEmail} className="mt-6 grid gap-4">
            <div>
              <label
                htmlFor="email"
                className="typewriter block text-[10px] tracking-[0.2em] text-[#6b5836]"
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
                className="mt-1 w-full border-0 border-b border-[#6b5836]/70 bg-transparent pb-1 font-mono text-base text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="typewriter block text-[10px] tracking-[0.2em] text-[#6b5836]"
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
                className="mt-1 w-full border-0 border-b border-[#6b5836]/70 bg-transparent pb-1 font-mono text-base text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="typewriter mt-1 border-2 border-[#7d1f16] px-6 py-3 text-[12px] tracking-[0.26em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:opacity-40"
            >
              {busy ? "…" : mode === "signin" ? "SIGN IN" : "CREATE ACCOUNT"}
            </button>
          </form>

          {error && (
            <p className="mt-4 font-mono text-[11px] leading-relaxed text-[#7d1f16]">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-4 font-mono text-[11px] leading-relaxed text-[#4a6b2f]">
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
            className="typewriter mt-6 text-[11px] tracking-[0.14em] text-[#6b5836] underline underline-offset-4 hover:text-[#7d1f16]"
          >
            {mode === "signin"
              ? "NO FILE ON RECORD? REGISTER"
              : "ALREADY ON FILE? SIGN IN"}
          </button>

          <Link
            href="/"
            className="typewriter mt-5 block text-[10px] tracking-[0.2em] text-[#6b5836] hover:text-[#7d1f16]"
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
        <main className="grid min-h-screen place-items-center bg-[#070605]">
          <p className="typewriter text-xs tracking-[0.3em] text-[#6b5f4a]">
            OPENING THE DOOR…
          </p>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
