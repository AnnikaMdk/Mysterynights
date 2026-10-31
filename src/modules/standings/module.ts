import type { ModuleManifest } from "../types";

/** The standings. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "standings",
  version: "1.0.0",
  name: "The standings",
  help: "Every team's score, updated while the hall plays.",
  routes: [
    { path: "/scoreboard", needsCase: false },
  ],
  switch: { default: true, order: 50 },
} as const satisfies ModuleManifest;
