"use client";

import dynamic from "next/dynamic";

/**
 * Mounts the dev-only overlays in development and renders nothing in
 * production.
 *
 * These used to be static imports in the root layout, so `interface-kit` and
 * `@aiforui/lapse` were compiled into every page — a single ~830KB chunk on the
 * home page's critical path, on top of Lapse's `install` side effect patching
 * rAF/Date.now/setTimeout in production.
 *
 * Next substitutes `process.env.NODE_ENV` at build time, so in a production
 * build this ternary folds to `null`: the `import()` is never evaluated, and
 * there is no client chunk to download.
 */
const DevTools =
  process.env.NODE_ENV === "development"
    ? dynamic(
        () => import("@/components/providers/DevTools").then((m) => m.DevTools),
        { ssr: false },
      )
    : null;

export function DevToolsSlot() {
  if (!DevTools) return null;
  return <DevTools />;
}
