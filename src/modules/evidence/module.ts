import type { ModuleManifest } from "../types";

/** The evidence drawer. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "evidence",
  version: "1.0.0",
  name: "The evidence drawer",
  help: "The clues released to the players, on their desk.",
  routes: [],
  switch: { default: true, order: 20 },
  managerTab: {
    label: "EVIDENCE",
    hint: "Write clues players can pin",
    order: 20,
  },
} as const satisfies ModuleManifest;
