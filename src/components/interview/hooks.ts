import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { InterviewQuestion } from "@/lib/types";

// What every interview room shares, whatever it looks like: answers that type
// themselves out, and an answer card that behaves as a dialog.

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotion() {
  return window.matchMedia(REDUCED_MOTION).matches;
}

/**
 * Reveals a string a character at a time, the way it would be said.
 *
 * Returns the whole thing at once for anyone who has asked for reduced
 * motion, and `skip()` finishes it immediately — nobody should have to sit
 * through an animation to re-read an answer they have already heard.
 *
 * The duration is capped rather than fixed per character: a two-line answer
 * and a two-hundred-word one both need to land in about the same time, or
 * the long ones become a chore.
 */
export function useTyped(text: string, key: string) {
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    // The server has no media query to ask, and answering "reduced" there
    // means the first paint carries the whole answer either way — which is
    // the safe direction to be wrong in.
    () => true,
  );

  /**
   * The key travels with the count so that a new question starts from zero
   * without anything having to reset it. Clearing a separate counter would
   * mean a setState in the effect body, which React now warns about, and the
   * warning is right — it is a second render before the first has painted.
   */
  const [progress, setProgress] = useState({ key: "", count: 0 });
  const count = progress.key === key ? progress.count : 0;

  useEffect(() => {
    if (reduced || !text) return;

    // ~55 characters a second, but never longer than about three seconds:
    // a two-line answer and a two-hundred-word one should land in roughly
    // the same time, or the long ones become a chore to sit through.
    const step = Math.max(1, Math.ceil(text.length / 165));

    const id = setInterval(() => {
      setProgress((p) => {
        const at = p.key === key ? p.count : 0;
        if (at >= text.length) {
          clearInterval(id);
          return p;
        }
        return { key, count: Math.min(text.length, at + step) };
      });
    }, 18);

    return () => clearInterval(id);
  }, [text, key, reduced]);

  const done = reduced || count >= text.length;

  return {
    shown: done ? text : text.slice(0, count),
    done,
    skip: () => setProgress({ key, count: text.length }),
  };
}

/** Focus goes into the answer card, stays there, and comes back after it. */
export function useAnswerCard(open: InterviewQuestion | null, onClose: () => void) {
  // Modal accessibility refs: track last focused element to restore focus on close
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevOpenIdRef = useRef<string | null>(null);

  // Focus management on open/close
  useEffect(() => {
    const currentOpenId = open ? open.id : null;
    if (currentOpenId && !prevOpenIdRef.current) {
      // Modal just opened: save activeElement and move focus inside modal
      // Only fall back to the active element if the click handler did not
      // already name the trigger — a card opened some other way still has
      // somewhere sensible to put focus back.
      lastTriggerRef.current =
        lastTriggerRef.current ?? (document.activeElement as HTMLElement | null);
      requestAnimationFrame(() => {
        closeBtnRef.current?.focus();
      });
    } else if (!currentOpenId && prevOpenIdRef.current) {
      // Modal just closed: restore focus to previous trigger
      requestAnimationFrame(() => {
        lastTriggerRef.current?.focus();
        lastTriggerRef.current = null;
      });
    }
    prevOpenIdRef.current = currentOpenId;
  }, [open]);

  // Modal key handling: Escape to dismiss, Tab trapped within dialog
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusable = dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return { lastTriggerRef, dialogRef, closeBtnRef };
}
