import type { ModuleManifest } from "../types";

/** The devices. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "devices",
  version: "1.0.0",
  name: "The devices",
  help: "Phones and laptops, and what is on them.",
  routes: [
    { path: "/device", needsCase: true },
  ],
  managerTab: {
    label: "DEVICES",
    hint: "Phones and laptops, and what is on them",
    order: 60,
  },
} as const satisfies ModuleManifest;
