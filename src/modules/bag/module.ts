import type { ModuleManifest } from "../types";

/** The bag. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "bag",
  version: "1.0.0",
  name: "The bag",
  help: "Carry a few things out of a place and open them anywhere, even after the place closes.",
  routes: [],
  switch: { default: false, order: 60 },
} as const satisfies ModuleManifest;
