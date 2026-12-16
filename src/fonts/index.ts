import localFont from "next/font/local";

/**
 * Self-hosted fonts. Their licenses (SIL OFL 1.1) sit next to the files here
 * and are also served from /fonts, which the license requires.
 */

/** Allo variable, weights 300–700, Latin + Vietnamese subset. */
export const allo = localFont({
  src: "./AlloVariable-300to700-Round59.woff2",
  weight: "300 700",
  style: "normal",
  display: "swap",
  variable: "--font-allo",
  fallback: ["Helvetica Neue", "Helvetica", "Arial", "system-ui", "sans-serif"],
});

/** Geist Pixel, a single-weight bitmap-style face for small labels. */
export const geistPixel = localFont({
  src: "./geist-pixel-latin.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-geist-pixel",
  fallback: ["Courier New", "monospace"],
});
