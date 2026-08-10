"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

export default function ManagerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }

    router.replace("/manager");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0a09] px-6">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#221b14_0%,#0d0b09_55%,#040303_100%)]"
      />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />

      <div className="paper grain relative z-10 w-full max-w-sm rotate-[-0.6deg] p-8 shadow-[0_26px_70px_rgba(0,0,0,.9)]">
        <div className="relative z-10">
          <p className="typewriter text-[10px] tracking-[0.3em] text-[#6b5836]">
            STAFF ENTRANCE
          </p>
          <h1 className="typewriter mt-2 text-xl tracking-[0.16em] text-[#2c231a]">
            GAME MANAGER
          </h1>
          <div className="mt-3 h-px w-full bg-[#6b5836]/45" />

          <form onSubmit={signIn} className="mt-6 grid gap-4">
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full border-0 border-b border-[#6b5836]/70 bg-transparent pb-1 font-mono text-sm text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full border-0 border-b border-[#6b5836]/70 bg-transparent pb-1 font-mono text-sm text-[#2c231a] focus:border-[#7d1f16] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="typewriter mt-2 border-2 border-[#7d1f16] px-6 py-2.5 text-[12px] tracking-[0.28em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:opacity-40"
            >
              {busy ? "CHECKING…" : "SIGN IN"}
            </button>
          </form>

          {error && (
            <p className="mt-4 font-mono text-[11px] text-[#7d1f16]">{error}</p>
          )}

          <p className="typewriter mt-6 text-[9px] leading-relaxed tracking-[0.12em] text-[#6b5836]">
            CREATE THIS ACCOUNT IN SUPABASE → AUTHENTICATION → USERS.
          </p>

          <Link
            href="/"
            className="typewriter mt-4 inline-block text-[10px] tracking-[0.2em] text-[#6b5836] underline underline-offset-4 hover:text-[#7d1f16]"
          >
            ‹ BACK
          </Link>
        </div>
      </div>
    </main>
  );
}
