import type { ModuleManifest } from "../types";

/** The files. Data only: see src/modules/types.ts. */
export const manifest = {
  id: "files",
  version: "1.0.0",
  name: "The files",
  help: "Folders and their pages, opened from the desk.",
  routes: [
    { path: "/folder", needsCase: true },
  ],
  managerTab: {
    label: "FILES",
    hint: "Build the folders and their pages",
    order: 10,
  },
} as const satisfies ModuleManifest;
