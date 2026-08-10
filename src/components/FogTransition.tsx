"use client";

import { usePathname } from "next/navigation";
import { useSettings } from "@/lib/settings";

/**
 * Every screen arrives out of the fog: a haze sits over the new route and
 * clears, while the content itself rises into place. Keyed on the pathname so
 * it replays on each navigation.
 */
export default function FogTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { settings } = useSettings();

  if (!settings.transitions) {
    return <>{children}</>;
  }

  return (
    <>
      {/* A wrapper element here would break the pages' own min-h-screen
          layouts, so the haze is a sibling and the content is untouched. */}
      <div
        key={`fog-${pathname}`}
        aria-hidden
        className="fog-wipe pointer-events-none fixed inset-0 z-[70]"
      />
      {children}
    </>
  );
}
