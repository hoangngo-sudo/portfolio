"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/*
 * ANIMATION STORYBOARD
 *
 * CSS animation-based crossfade, shared by Chip (email → "Copied!") and
 * ThemeToggle ("Light" ↔ "Dark"):
 *   exit     outgoing always slides right (+6px), fades out, blurs 2px
 *   enter    incoming slides in from `enterFrom` (-6px left / +6px right),
 *            fades in, un-blurs
 *   width    container morphs via CSS transition on width
 *   timing   250ms, ease-out (EASE_OUT from motion-tokens)
 *
 * Uses CSS @keyframes (label-exit-right, label-enter-from-left/right in
 * globals.css) instead of Motion AnimatePresence so the exit animation plays
 * on mount.
 */

const DURATION_MS = 250;
const EASE = "cubic-bezier(0,0,0.2,1)";

interface AnimatedLabelProps {
  label: string;
  /** Side the incoming label slides in from. */
  enterFrom?: "left" | "right";
  /** Swap with no animation (reduced motion, or a change the user didn't cause). */
  instant?: boolean;
}

export function AnimatedLabel({ label, enterFrom = "right", instant = false }: AnimatedLabelProps) {
  const measureRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  // The previous label, the one fading out, and a counter that remounts the
  // animated spans on every swap. Updated during render when the label prop
  // changes (React's "adjust state when a prop changes" pattern).
  const [prevLabel, setPrevLabel] = useState(label);
  const [fadingLabel, setFadingLabel] = useState<string | null>(null);
  const [animKey, setAnimKey] = useState(0);

  if (label !== prevLabel) {
    setPrevLabel(label);
    if (!instant) {
      setFadingLabel(prevLabel);
      setAnimKey((k) => k + 1);
    }
  }

  // Measure the current label's natural width for the container morph.
  useLayoutEffect(() => {
    if (measureRef.current) setWidth(measureRef.current.scrollWidth);
  }, [label]);

  // Drop the outgoing label once its exit animation has finished.
  useEffect(() => {
    if (fadingLabel === null) return;
    const timer = setTimeout(() => setFadingLabel(null), DURATION_MS);
    return () => clearTimeout(timer);
  }, [fadingLabel, animKey]);

  // Only animate after a real swap, never on first mount.
  const isLabelChange = animKey > 0 && !instant;

  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        whiteSpace: "nowrap",
        verticalAlign: "middle",
        overflow: "hidden",
        width: width ? `${width}px` : "auto",
        transition: instant ? "none" : `width ${DURATION_MS}ms ease-out`,
      }}
    >
      {/* Measurement span for width */}
      <span ref={measureRef} aria-hidden="true" style={{ position: "absolute", visibility: "hidden", whiteSpace: "nowrap" }}>
        {label}
      </span>
      {/* Sizer provides intrinsic height */}
      <span aria-hidden="true" style={{ visibility: "hidden", display: "inline-block" }}>
        {label}
      </span>

      {/* Fading-out previous label covers the current label, then reveals it */}
      {fadingLabel !== null && isLabelChange && (
        <span
          key={`out-${animKey}`}
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            whiteSpace: "nowrap",
            animation: `label-exit-right ${DURATION_MS}ms ${EASE} forwards`,
          }}
        >
          {fadingLabel}
        </span>
      )}

      <span
        key={`in-${animKey}`}
        style={{
          position: "absolute",
          inset: 0,
          whiteSpace: "nowrap",
          animation: isLabelChange
            ? `label-enter-from-${enterFrom} ${DURATION_MS}ms ${EASE} forwards`
            : "none",
        }}
      >
        {label}
      </span>
    </span>
  );
}
