"use client";

import Link from "next/link";
import { MODULES } from "@/modules/registry";

export type OtherThing = { item_id: string; module_id: string; title: string };

/**
 * Things on the desk from a module the four desks do not draw: a timeline,
 * and whatever module comes after it. Each links to its module's own screen,
 * the first route in its manifest. The desks draw files, scenes, locks and
 * devices themselves; this is the rest, so a new module needs no desk of its
 * own to be played.
 */
export default function OtherThings({ things }: { things: OtherThing[] }) {
  const shown = things
    .map((t) => {
      const m = MODULES.find((x) => x.id === t.module_id);
      const route = m?.routes[0]?.path;
      return route ? { ...t, href: `${route}/${t.item_id}` } : null;
    })
    .filter((t): t is OtherThing & { href: string } => t !== null);

  if (!shown.length) return null;
  return (
    <nav
      aria-label="More on your desk"
      className="fixed bottom-4 left-4 z-40 flex max-w-[calc(100vw-2rem)] flex-wrap gap-2"
    >
      {shown.map((t) => (
        <Link
          key={t.item_id}
          href={t.href}
          className="rounded border border-[var(--th-accent)] bg-[var(--th-night)]/90 px-3 py-2 font-mono text-[13px] tracking-wider text-[var(--th-accent)] hover:bg-[var(--th-accent)] hover:text-[var(--th-night)]"
        >
          {t.title}
        </Link>
      ))}
    </nav>
  );
}
