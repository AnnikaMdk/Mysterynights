/**
 * Every module, in one list. Adding a tool is a folder in src/modules and
 * one line here.
 *
 * The checks at the bottom run when this file is first imported, so a
 * clash between two modules breaks the build and the dev server at once,
 * not a player's screen on the night.
 *
 * Data only: proxy.ts imports this in the edge runtime.
 */
import type { ModuleManifest, ModuleRoute } from "./types";
import { manifest as files } from "./files/module";
import { manifest as evidence } from "./evidence/module";
import { manifest as interviews } from "./interviews/module";
import { manifest as scenes } from "./scenes/module";
import { manifest as locks } from "./locks/module";
import { manifest as devices } from "./devices/module";
import { manifest as map } from "./map/module";
import { manifest as requests } from "./requests/module";
import { manifest as standings } from "./standings/module";
import { manifest as bag } from "./bag/module";
import { manifest as pinboard } from "./pinboard/module";
import { manifest as slides } from "./slides/module";
import { manifest as accusation } from "./accusation/module";
import { manifest as timeline } from "./timeline/module";

export const MODULES = [
  files,
  evidence,
  interviews,
  scenes,
  locks,
  devices,
  map,
  requests,
  standings,
  bag,
  pinboard,
  slides,
  accusation,
  timeline,
] as const satisfies readonly ModuleManifest[];

export type AnyModule = (typeof MODULES)[number];
export type ModuleId = AnyModule["id"];

/** Modules the manager can switch off for a case. */
export type SwitchableModule = Extract<AnyModule, { switch: object }>;
/** Modules with a Control Room tab of their own. */
export type TabModule = Extract<AnyModule, { managerTab: object }>;

/** The screens that belong to no module. */
const CORE_ROUTES: readonly ModuleRoute[] = [
  { path: "/table", needsCase: true },
  { path: "/profile", needsCase: false },
  { path: "/manager", needsCase: false },
  { path: "/storylines", needsCase: false },
  { path: "/preview", needsCase: false },
];

const ALL_ROUTES: readonly ModuleRoute[] = [
  ...CORE_ROUTES,
  ...MODULES.flatMap((m: ModuleManifest) => m.routes),
];

/** Everything behind the front door. */
export const PROTECTED_ROUTES: readonly string[] = ALL_ROUTES.map((r) => r.path);

/** Screens that make no sense until you're on a case. */
export const CASE_ROUTES: readonly string[] = ALL_ROUTES.filter(
  (r) => r.needsCase,
).map((r) => r.path);

/**
 * proxy.ts has to write its matcher out by hand, because Next reads it
 * without running the file. This says which protected screens it misses.
 */
export function unmatchedRoutes(matcher: readonly string[]): string[] {
  return PROTECTED_ROUTES.filter((p) => !matcher.includes(`${p}/:path*`));
}

// ---------------------------------------------------------------------------
// The checks.

function check(modules: readonly ModuleManifest[]) {
  const problems: string[] = [];
  const twice = (what: string, values: string[]) => {
    const seen = new Set<string>();
    for (const v of values) {
      if (seen.has(v)) problems.push(`two ${what} are both "${v}"`);
      seen.add(v);
    }
  };

  twice("modules", modules.map((m) => m.id));
  twice("routes", ALL_ROUTES.map((r) => r.path));
  twice("tabs", modules.flatMap((m) => (m.managerTab ? [m.managerTab.label] : [])));
  twice("tab places", modules.flatMap((m) => (m.managerTab ? [String(m.managerTab.order)] : [])));
  twice("switch places", modules.flatMap((m) => (m.switch ? [String(m.switch.order)] : [])));

  const ids = new Set(modules.map((m) => m.id));
  for (const m of modules) {
    if (!/^\d+\.\d+\.\d+$/.test(m.version)) {
      problems.push(`${m.id}: version "${m.version}" is not x.y.z`);
    }
    for (const d of m.dependsOn ?? []) {
      if (!ids.has(d)) problems.push(`${m.id}: depends on "${d}", which is not a module`);
    }
  }

  if (problems.length) {
    throw new Error(`src/modules/registry.ts: ${problems.join("; ")}`);
  }
}

check(MODULES);
