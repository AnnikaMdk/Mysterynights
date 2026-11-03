"use client";

import { useEffect } from "react";
import { useCaseSettings } from "@/lib/caseSettings";

/**
 * Paints a case's own look over its preset (schema-v71).
 *
 * The preset is already on <html data-theme>, with its stylesheet and its
 * desk. A look only changes what is in it: some --th-* colours, and up to
 * four fonts. What it may hold was checked by Postgres before it was saved,
 * so nothing here can fetch a url or close a CSS rule.
 *
 * Renders nothing. A case without a look of its own, which is every case so
 * far, changes nothing at all.
 */
export default function CaseLook() {
  const { look } = useCaseSettings();

  useEffect(() => {
    if (!look) return;
    const root = document.documentElement;
    const set: string[] = [];
    const links: HTMLLinkElement[] = [];

    for (const [name, value] of Object.entries(look.tokens ?? {})) {
      root.style.setProperty(name, value);
      set.push(name);
    }

    for (const font of look.fonts ?? []) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = font.url;
      document.head.appendChild(link);
      links.push(link);
      // The preset's own face stays behind it, for anything the new one
      // lacks and for the moment before it arrives.
      const before = getComputedStyle(root).getPropertyValue(font.as).trim();
      root.style.setProperty(font.as, `"${font.family}"${before ? `, ${before}` : ""}`);
      set.push(font.as);
    }

    return () => {
      for (const name of set) root.style.removeProperty(name);
      for (const link of links) link.remove();
    };
  }, [look]);

  return null;
}
