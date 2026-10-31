import { MODULES, type SwitchableModule } from "@/modules/registry";

/**
 * Every tool a player can be given, and whether a case has it unless the
 * game manager says otherwise.
 *
 * A case stores only the switches the game manager has changed, in
 * storylines.features (schema-v62). Anything not stored there takes the
 * default. The list comes from the modules that declare a `switch` in
 * src/modules, so adding a tool adds nothing here and nothing in the
 * database: gate its button and its page with its id, and it appears in
 * the Control Room with its default.
 */
export type FeatureKey = SwitchableModule["id"];

export const FEATURES: readonly {
  key: FeatureKey;
  label: string;
  help: string;
  default: boolean;
}[] = MODULES.filter((m): m is SwitchableModule => "switch" in m)
  .sort((a, b) => a.switch.order - b.switch.order)
  .map((m) => ({ key: m.id, label: m.name, help: m.help, default: m.switch.default }));

/** The switches a case has stored; anything missing takes its default. */
export type FeatureMap = Partial<Record<FeatureKey, boolean>>;

export function isOn(stored: FeatureMap | null | undefined, key: FeatureKey): boolean {
  const value = stored?.[key];
  if (typeof value === "boolean") return value;
  return FEATURES.find((f) => f.key === key)!.default;
}
