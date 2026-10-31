import type { ModuleManifest } from "../types";

/** The map. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "map",
  version: "1.0.0",
  name: "The map",
  help: "Places to go. When it is off, everything is on the desk and places are ignored.",
  routes: [
    { path: "/map", needsCase: true },
    { path: "/place", needsCase: true },
  ],
  switch: { default: true, order: 10 },
  managerTab: {
    label: "MAP",
    hint: "The places on the case map, and what is in each one",
    order: 70,
  },
} as const satisfies ModuleManifest;
