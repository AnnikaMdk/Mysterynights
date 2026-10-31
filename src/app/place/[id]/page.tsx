"use client";

import { useParams } from "next/navigation";
import DeskScreen from "@/components/desk/DeskScreen";
import { useFeatureGate } from "@/lib/caseSettings";

/** One place on the map: what has been released there, and nothing else. */
export default function PlacePage() {
  // Back to the desk if this case does not have map.
  useFeatureGate("map");
  const { id } = useParams<{ id: string }>();
  return <DeskScreen placeId={id ?? null} />;
}
