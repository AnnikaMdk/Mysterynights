import type { ModuleManifest } from "../types";

/** The pinboard. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "pinboard",
  version: "1.0.0",
  name: "The pinboard",
  help: "A shared board with pins and thread. Heavy on the live connection: try it with a full room first.",
  routes: [
    { path: "/pinboard", needsCase: true },
  ],
  switch: { default: false, order: 70 },
} as const satisfies ModuleManifest;
