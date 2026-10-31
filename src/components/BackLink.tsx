"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useBackTo } from "@/lib/backTo";

/** Only somewhere in the game is a fair place to send them back to. */
function safeFrom(value: string | null): string | null {
  if (!value) return null;
  return value === "/table" || value === "/map" || /^\/place\/[0-9a-f-]+$/i.test(value)
    ? value
    : null;
}

/**
 * The "back" link at the top of a file, scene, lock or device: to the place
 * on the map it is in, or to the desk. See useBackTo.
 *
 * Opened out of the bag, the link says ?from= — and then back is wherever
 * they opened it, not the place it was picked up from.
 */
export default function BackLink({
  source,
  className,
  deskLabel,
}: {
  source: Parameters<typeof useBackTo>[0];
  className?: string;
  /** What the link says when the way back is the desk. */
  deskLabel: string;
}) {
  const back = useBackTo(source);
  // Read once on the client. useSearchParams would need a Suspense boundary
  // on every page this sits on, for a value that never changes while it is up.
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    const value = safeFrom(new URLSearchParams(window.location.search).get("from"));
    if (value) void Promise.resolve().then(() => setFrom(value));
  }, []);

  if (from) {
    return (
      <Link href={from} className={className}>
        {from === "/table" ? deskLabel : "‹ BACK"}
      </Link>
    );
  }
  return (
    <Link href={back.href} className={className}>
      {back.place ? `‹ BACK TO ${back.place.toUpperCase()}` : deskLabel}
    </Link>
  );
}
