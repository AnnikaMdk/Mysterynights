import type { ModuleManifest } from "../types";

/** The interview rooms. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "interviews",
  version: "1.0.0",
  name: "The interview rooms",
  help: "Questioning the people in the case.",
  routes: [
    { path: "/interviews", needsCase: true },
  ],
  switch: { default: true, order: 30 },
  managerTab: {
    label: "INTERVIEWS",
    hint: "Put the suspects in a chair and write what they say",
    order: 30,
  },
} as const satisfies ModuleManifest;
