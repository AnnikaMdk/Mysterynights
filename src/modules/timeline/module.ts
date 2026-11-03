import type { ModuleManifest } from "../types";

/**
 * The timeline: moments from the case, shuffled, put in the order they
 * happened (schema-v74). The first module built on the engine alone.
 * Data only: see src/modules/types.ts.
 */
export const manifest = {
  id: "timeline",
  version: "1.0.0",
  name: "The timeline",
  help: "Moments from the case, shuffled, for a team to put in the order they happened.",
  routes: [
    { path: "/timeline", needsCase: true },
  ],
  switch: { default: true, order: 80 },
  managerTab: {
    label: "TIMELINES",
    hint: "Moments for a team to put in order",
    order: 80,
  },
  emits: ["timeline.completed", "timeline.failed"],
  scoring: [{ key: "timeline", label: "A timeline put in order" }],
} as const satisfies ModuleManifest;
