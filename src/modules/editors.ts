/**
 * The Control Room editor for each module with a tab. Kept apart from
 * registry.ts because these are React components and the registry has to
 * stay data only.
 *
 * The type lists every module that declares a managerTab, so a tab without
 * an editor here is a compile error.
 */
import type { ComponentType } from "react";
import type { TabModule } from "./registry";
import { FolderEditor } from "./files/manager";
import { EvidenceEditor } from "./evidence/manager";
import { InterviewEditor } from "./interviews/manager";
import { FloorPlanEditor } from "./scenes/manager";
import { LockEditor } from "./locks/manager";
import { DeviceEditor } from "./devices/manager";
import { PlacesEditor } from "./map/manager";
import { TimelineEditor } from "./timeline/manager";

export const MODULE_EDITORS: Record<TabModule["id"], ComponentType> = {
  files: FolderEditor,
  evidence: EvidenceEditor,
  interviews: InterviewEditor,
  scenes: FloorPlanEditor,
  locks: LockEditor,
  devices: DeviceEditor,
  map: PlacesEditor,
  timeline: TimelineEditor,
};
