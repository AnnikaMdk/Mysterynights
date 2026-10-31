import type { ModuleManifest } from "../types";

/** The request desk. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "requests",
  version: "1.0.0",
  name: "The request desk",
  help: "Asking the Agency for files, searches and interviews.",
  routes: [
    { path: "/requests", needsCase: true },
  ],
  switch: { default: true, order: 40 },
} as const satisfies ModuleManifest;
