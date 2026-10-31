"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useSettings } from "@/lib/settings";
import { useSession } from "@/components/SessionProvider";
import SettingsMenu from "@/components/SettingsMenu";
import Notebook from "@/components/Notebook";
import StoryBeats from "@/components/StoryBeats";
import PhoneDevice from "@/components/devices/PhoneDevice";
import LaptopDevice from "@/components/devices/LaptopDevice";
import type { DevicePayload } from "@/lib/types";
import BackLink from "@/components/BackLink";

/**
 * One seized device, operated.
 *
 * Everything on it comes from open_device(), which decides both whether this
 * case has been given the device and what a locked laptop is allowed to show
 * (nothing). This page never checks either itself; an error from the function
 * is the denial.
 */
export default function DevicePage() {
  const { id } = useParams<{ id: string }>();
  const { settings } = useSettings();
  const { player, session, loading: sessionLoading } = useSession();

  const [device, setDevice] = useState<DevicePayload | null>(null);
  const [state, setState] = useState<"loading" | "denied" | "ready">("loading");
  /** What the last wrong guess at a locked note said. */
  const [noteError, setNoteError] = useState<string | null>(null);
  /**
   * Why the device would not open, in the server's own words.
   *
   * The screen used to say the same sentence for every failure, which reads
   * as "not released to your case" even when the server said something else
   * entirely. During a game that is the difference between a one-minute fix
   * and twenty minutes of guessing.
   */
  const [denied, setDenied] = useState<string | null>(null);

  const open = useCallback(async (): Promise<void> => {
    const { data, error } = await supabase.rpc("open_device", { p_device_id: id });
    if (error || !data) {
      setDenied(error?.message ?? "The device sent nothing back.");
      setState("denied");
      return;
    }
    setDevice(data as DevicePayload);
    setState("ready");
  }, [id]);

  useEffect(() => {
    if (sessionLoading || !session || !player) return;
    // Deferred off the synchronous phase of the effect; see interviews/page.
    let active = true;
    void Promise.resolve().then(() => (active ? open() : undefined));
    return () => {
      active = false;
    };
  }, [sessionLoading, session, player, open]);

  /**
   * One note on the phone has a password of its own. Its body is not in the
   * payload until the guess is right, so a correct one means re-opening the
   * device rather than revealing something already sitting on the page.
   */
  async function unlockNote(noteId: string, guess: string) {
    const { data, error: rpcError } = await supabase.rpc("unlock_note", {
      p_note_id: noteId,
      p_guess: guess,
    });
    if (rpcError) {
      setNoteError(rpcError.message);
      return;
    }
    const row = (Array.isArray(data) ? data[0] : data) as
      | { correct: boolean; message: string }
      | null;
    setNoteError(row?.correct ? null : (row?.message ?? "Nothing happens."));
    if (row?.correct) await open();
  }

  /** The server checks the guess; on a yes, read the device again. */
  async function onUnlock(guess: string) {
    const { data, error } = await supabase.rpc("unlock_device", {
      p_device_id: id,
      p_guess: guess,
    });
    if (error) return { correct: false, message: error.message };
    const row = (Array.isArray(data) ? data[0] : data) as
      | { correct: boolean; attempts_left: number; message: string }
      | undefined;
    if (!row) return { correct: false, message: "No answer from the device." };
    if (row.correct) await open();
    else setDevice((d) => (d ? { ...d, attempts_left: row.attempts_left } : d));
    return { correct: row.correct, message: row.message };
  }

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

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3 pr-14 sm:pr-16">
          <BackLink
            source={{ table: "devices_public", value: id }}
            className="typewriter text-[13px] tracking-[0.12em] text-[var(--th-mute-warm)] transition hover:text-[var(--th-brass-lit)]"
            deskLabel="‹ BACK TO THE TABLE"
          />
          {device && (
            <h1 className="typewriter text-[13px] tracking-[0.1em] text-[var(--th-text-bright)] sm:text-base sm:tracking-[0.1em]">
              {device.label}
            </h1>
          )}
        </header>

        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          {(state === "loading" || sessionLoading) && (
            <p className="typewriter text-xs tracking-[0.18em] text-[var(--th-mute)]">
              POWERING ON…
            </p>
          )}

          {state === "denied" && (
            <div className="paper grain animate-[riseIn_.5s_ease-out] max-w-sm rotate-[-1deg] p-8 text-center shadow-[0_20px_50px_rgba(0,0,0,.8)]">
              <div className="relative z-10">
                <span className="stamp inline-block rotate-[-6deg] text-[12px]">
                  Access denied
                </span>
                <p className="dossier-body mt-5">
                  {denied ?? "This device hasn't been released to your case."}
                </p>
              </div>
            </div>
          )}

          {state === "ready" && device && device.kind === "phone" && (
            <PhoneDevice
              ownerName={device.owner_name}
              threads={device.threads ?? []}
              calls={device.calls ?? []}
              notes={device.notes ?? []}
              onUnlockNote={unlockNote}
              noteError={noteError}
              locked={device.locked}
              lockHint={device.lock_hint}
              lateHint={device.late_hint ?? null}
              attemptsLeft={device.attempts_left}
              onUnlock={onUnlock}
            />
          )}

          {state === "ready" && device && device.kind === "laptop" && (
            <LaptopDevice
              label={device.label}
              ownerName={device.owner_name}
              lockHint={device.lock_hint}
              lateHint={device.late_hint ?? null}
              locked={device.locked}
              attemptsLeft={device.attempts_left}
              emails={device.emails ?? []}
              files={device.files ?? []}
              onUnlock={onUnlock}
            />
          )}
        </div>
      </div>
    </main>
  );
}
