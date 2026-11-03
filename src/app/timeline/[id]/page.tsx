"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import { useFeatureGate } from "@/lib/caseSettings";
import TimelinePlay from "@/components/timeline/TimelinePlay";

/** One timeline, from the desk (schema-v74, src/modules/timeline). */
export default function TimelinePage() {
  const { id } = useParams<{ id: string }>();
  const { session } = useSession();
  useFeatureGate("timeline");

  return (
    <main className="min-h-screen bg-[var(--th-night)] px-4 py-8 text-[var(--th-text)]">
      <div className="mx-auto max-w-xl">
        <Link href="/table" className="font-mono text-[13px] tracking-wider text-[var(--th-text-dim)] hover:text-[var(--th-text)]">
          ‹ YOUR DESK
        </Link>
      </div>
      <div className="mt-6">
        {session && <TimelinePlay timelineId={id} sessionId={session.id} />}
      </div>
    </main>
  );
}
