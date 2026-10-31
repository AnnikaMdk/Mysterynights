"use client";

import Link from "next/link";
import { useCaseSettings } from "@/lib/caseSettings";

/** The way to the pinboard, shown only on a case that has been given it. */
export default function PinboardLink({ className, label }: { className: string; label: string }) {
  const { on } = useCaseSettings();
  if (!on("pinboard")) return null;
  return (
    <Link href="/pinboard" className={className}>
      {label}
    </Link>
  );
}
