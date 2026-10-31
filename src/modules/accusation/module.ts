import type { ModuleManifest } from "../types";

/** The accusation. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "accusation",
  version: "1.0.0",
  name: "The accusation",
  help: "Naming who did it, and the verdict.",
  routes: [
    { path: "/accusation", needsCase: true },
  ],
} as const satisfies ModuleManifest;
