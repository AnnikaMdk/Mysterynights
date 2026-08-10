"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { storePlayer } from "@/lib/playerSession";
import SettingsMenu from "@/components/SettingsMenu";
import { useSettings } from "@/lib/settings";
import type { Player } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const { settings } = useSettings();
  const [name, setName] = useState("");
  const [existing, setExisting] = useState<Player[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("players")
      .select("*")
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setExisting((data ?? []) as Player[]);
      });
  }, []);

  async function createProfile(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setBusy(true);
    setError(null);

    const { data, error } = await supabase
      .from("players")
      .insert({ name: trimmed })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Could not create the profile.");
      setBusy(false);
      return;
    }

    storePlayer(data as Player);
    router.push("/table");
  }

  function resume(player: Player) {
    storePlayer(player);
    router.push("/table");
  }

  return (
    <main className="desk relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      <div aria-hidden className="lamp-glow pointer-events-none absolute inset-0" />
      <div aria-hidden className="vignette pointer-events-none absolute inset-0" />
      {settings.grain && (
        <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      )}

      <SettingsMenu />

      <div className="relative z-10 w-full max-w-lg">
        {/* Tape holding the form to the desk */}
        <div
          aria-hidden
          className="tape mx-auto mb-[-14px] h-7 w-36 rotate-[-2deg] opacity-90"
        />

        <div className="paper grain rotate-[0.5deg] p-8 shadow-[0_24px_60px_rgba(0,0,0,.85)] sm:p-10">
          <div className="relative z-10">
            <p className="typewriter text-[10px] tracking-[0.3em] text-[#6b5836]">
              FORM 12-B · PERSONNEL INTAKE
            </p>
            <h1 className="typewriter mt-2 text-2xl tracking-[0.18em] text-[#2c231a]">
              WHO IS ASKING?
            </h1>
            <div className="mt-3 h-px w-full bg-[#6b5836]/45" />

            <form onSubmit={createProfile} className="mt-6">
              <label
                htmlFor="name"
                className="typewriter block text-[11px] tracking-[0.2em] text-[#6b5836]"
              >
                NAME OF OPERATIVE
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
                maxLength={40}
                placeholder="……………………………"
                className="typewriter mt-2 w-full border-0 border-b-2 border-dashed border-[#6b5836]/70 bg-transparent pb-1 text-xl text-[#2c231a] placeholder:text-[#6b5836]/45 focus:border-[#7d1f16] focus:outline-none"
              />

              <button
                type="submit"
                disabled={busy || !name.trim()}
                className="typewriter mt-8 w-full border-2 border-[#7d1f16] px-6 py-3 text-sm tracking-[0.3em] text-[#7d1f16] transition hover:bg-[#7d1f16] hover:text-[#e8dcc4] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#7d1f16]"
              >
                {busy ? "FILING…" : "FILE IT"}
              </button>
            </form>

            {error && (
              <p className="mt-4 font-mono text-[11px] text-[#7d1f16]">{error}</p>
            )}

            {existing.length > 0 && (
              <section className="mt-8 border-t border-[#6b5836]/40 pt-5">
                <p className="typewriter text-[10px] tracking-[0.2em] text-[#6b5836]">
                  ON FILE ALREADY — RESUME AS
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {existing.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => resume(p)}
                        className="typewriter border border-[#6b5836]/60 px-3 py-1 text-[11px] tracking-[0.14em] text-[#2c231a] transition hover:border-[#7d1f16] hover:text-[#7d1f16]"
                      >
                        {p.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <Link
              href="/"
              className="typewriter mt-8 inline-block text-[11px] tracking-[0.2em] text-[#6b5836] underline underline-offset-4 hover:text-[#7d1f16]"
            >
              ‹ BACK TO THE DOOR
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
