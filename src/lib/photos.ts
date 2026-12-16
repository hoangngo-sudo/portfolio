import { PHOTO_VARIANTS } from "@/lib/photo-variants";

export interface PhotoSources {
  /**
   * WebP candidates for `<source srcSet>`, or `undefined` when the photo has no
   * generated variants (then the `<img>` alone is used).
   */
  srcSet: string | undefined;
  /** Every variant, smallest first. */
  variants: { src: string; width: number; height: number }[];
}

/**
 * Resolves a `/photos/*.jpg` path to its generated WebP variants.
 *
 * `next.config.ts` uses `output: "export"` with `images.unoptimized`, so
 * next/image emits no srcset — the browser would always get the full-resolution
 * JPEG. These variants let `<picture>` pick a width that matches the display
 * size and DPR instead.
 */
export function photoSources(src: string): PhotoSources {
  const variants = PHOTO_VARIANTS[src] ?? [];
  return {
    srcSet: variants.length
      ? variants.map((v) => `${v.src} ${v.width}w`).join(", ")
      : undefined,
    variants,
  };
}
