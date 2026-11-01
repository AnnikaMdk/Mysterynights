import { useEffect } from "react";

/**
 * Whether the screen just navigated to has finished loading.
 *
 * Screens load their own data after they open, and show a waiting line
 * until it arrives. A transition that wants to reveal the screen only once
 * it is ready (modern India's train, src/components/train) asks here.
 *
 * A screen opts in with one line, passing the same flag it already uses for
 * its waiting line:
 *
 *   useScreenLoading(busy);
 *
 * A screen that never calls it counts as ready at once.
 */

let pending = 0;
const listeners = new Set<() => void>();

function changed() {
  for (const fn of listeners) fn();
}

/** Marks this screen as still loading for as long as `loading` is true. */
export function useScreenLoading(loading: boolean) {
  useEffect(() => {
    if (!loading) return;
    pending += 1;
    changed();
    return () => {
      pending -= 1;
      changed();
    };
  }, [loading]);
}

export function isScreenLoading() {
  return pending > 0;
}

/** Calls `fn` whenever the loading state changes. Returns the unsubscribe. */
export function onScreenLoading(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
