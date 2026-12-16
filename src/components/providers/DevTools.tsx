"use client";

import { InterfaceKit } from "interface-kit/react";
import { LapseProvider } from "@/components/providers/LapseProvider";

/**
 * Dev-only overlays, grouped in their own module so the whole graph
 * (interface-kit + Lapse, whose install patches rAF/Date.now/setTimeout) can be
 * code-split behind a development-only dynamic import. See DevToolsSlot.
 */
export function DevTools() {
  return (
    <>
      <InterfaceKit />
      <LapseProvider />
    </>
  );
}
