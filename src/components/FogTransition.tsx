"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useSettings } from "@/lib/settings";
import { useTheme } from "@/components/ThemeProvider";
import { arrivalOf } from "@/lib/theme";
import LeafCanvas from "@/components/leaves/LeafCanvas";
import TrainPass from "@/components/train/TrainPass";
import MonsoonRain from "@/components/train/MonsoonRain";

/**
 * Whether the screen now opening was reached by going back. The browser's
 * back and forward buttons fire popstate before the new screen renders; a
 * link or a router push does not. Read by the train, which runs the other
 * way when you go back.
 */
let wentBack = false;

/**
 * Whether Modern India's local train runs past on each new screen. Off since
 * 3 November 2026: it ran on every page and every reload. Modern India
 * arrives out of the fog instead, with its rain. Set true to bring it back;
 * nothing else needs changing.
 */
const PLAY_TRAIN = false;

/**
 * Every screen arrives out of the fog: a haze sits over the new route and
 * clears, while the content itself rises into place. Keyed on the pathname so
 * it replays on each navigation.
 *
 * Old India arrives behind falling leaves instead, and modern India behind
 * a local train, under a rain that never stops (it follows the field kit's
 * fog switch). Reduced motion turns them off: the fog in CSS, the leaves
 * and the train in their own canvases.
 */
export default function FogTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { settings } = useSettings();
  const { theme } = useTheme();
  const arrival = arrivalOf(theme);

  useEffect(() => {
    const back = () => {
      wentBack = true;
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  // Once this screen has rendered, the next navigation is a fresh one.
  useEffect(() => {
    const id = window.setTimeout(() => {
      wentBack = false;
    }, 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  // Not on the front door: Rahasya Nagar's landing has its rain filmed in.
  const rain = arrival === "train" && settings.fog && pathname !== "/" ? <MonsoonRain /> : null;

  if (!settings.transitions) {
    return (
      <>
        {rain}
        {children}
      </>
    );
  }

  if (arrival === "train" && PLAY_TRAIN) {
    return (
      <>
        {rain}
        <TrainPass pathname={pathname} dir={wentBack ? -1 : 1} />
        {children}
      </>
    );
  }

  if (arrival === "leaves") {
    return (
      <>
        <LeafCanvas key={`leaves-${pathname}`} theme={theme} mode="pass" className="z-[70]" />
        {children}
      </>
    );
  }

  return (
    <>
      {/* Modern India's rain, now that it arrives out of the fog. */}
      {rain}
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

