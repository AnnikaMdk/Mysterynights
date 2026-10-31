import type { ModuleManifest } from "../types";

/** The scenes. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "scenes",
  version: "1.0.0",
  name: "The scenes",
  help: "Floor plans players search for hidden things.",
  routes: [
    { path: "/floorplan", needsCase: true },
  ],
  managerTab: {
    label: "SCENES",
    hint: "Floor plans players search for hidden things",
    order: 40,
  },
} as const satisfies ModuleManifest;
