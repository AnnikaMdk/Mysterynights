import type { ModuleManifest } from "../types";

/** The slides. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "slides",
  version: "1.0.0",
  name: "The slides",
  help: "The story, told a slide at a time as the night goes on.",
  routes: [],
} as const satisfies ModuleManifest;
