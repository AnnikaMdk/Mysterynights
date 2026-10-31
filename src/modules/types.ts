/**
 * What a module tells the rest of the app about itself. See
 * docs/architecture/02-phase-0-1-plan.md, §2.
 *
 * A manifest is data only. proxy.ts reads the registry in the edge
 * runtime, so a module.ts imports nothing from React, from next/*, or from
 * anything that does.
 */

/** A screen the module owns, and whether it needs a case to make sense. */
export type ModuleRoute = {
  path: `/${string}`;
  needsCase: boolean;
};

export type ModuleManifest = {
  id: string;
  /** Semver. A published story will pin the version it was written for. */
  version: string;
  /** What the Control Room calls it. */
  name: string;
  /** One sentence, in the manager's words. */
  help: string;

  /** Screens behind the sign-in. The proxy builds its lists from these. */
  routes: readonly ModuleRoute[];

  /**
   * The module can be switched off for a case, on the SWITCHES tab. A module
   * without this is always on. `order` places it in the list.
   */
  switch?: { default: boolean; order: number };

  /** A tab of its own in the Control Room. `order` places it in the row. */
  managerTab?: { label: string; hint: string; order: number };

  dependsOn?: readonly string[];

  /** Declared now, read by nothing until phase 3. */
  emits?: readonly string[];
  accepts?: readonly string[];
  /** Declared now, read by nothing until phase 4. */
  scoring?: readonly { key: string; label: string }[];
  /** Declared now, read by nothing until the Story Builder. */
  settings?: Readonly<Record<string, unknown>>;
};
