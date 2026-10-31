import type { ModuleManifest } from "../types";

/** The locks. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "locks",
  version: "1.0.0",
  name: "The locks",
  help: "Ciphers and keypads players have to crack.",
  routes: [
    { path: "/lock", needsCase: true },
  ],
  managerTab: {
    label: "LOCKS",
    hint: "Ciphers and keypads players have to crack",
    order: 50,
  },
} as const satisfies ModuleManifest;
