"use client";

import MapScreen from "@/components/desk/MapScreen";
import { useFeatureGate } from "@/lib/caseSettings";

export default function MapPage() {
  // Back to the desk if this case does not have map.
  useFeatureGate("map");
  return <MapScreen />;
}
