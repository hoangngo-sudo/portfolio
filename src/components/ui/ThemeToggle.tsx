"use client";

import { motion, useReducedMotion } from "motion/react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useWebHaptics } from "web-haptics/react";
import { useSound } from "@web-kits/audio/react";
import { toggleOn, toggleOff } from "@/lib/audio/minimal";
import { useLayoutEffect, useRef, useState } from "react";
import { PRESS_SPRING } from "@/lib/motion-tokens";

// Shake: movement that stays on screen uses ease-in-out.
// Spring only supports 2 keyframes; tween with ease-in-out-cubic
// handles the 6-frame oscillation naturally.
const SHAKE_TRANSITION = {
  type: "tween" as const,
  duration: 0.35,
  ease: [0.645, 0.045, 0.355, 1] as const, // ease-in-out-cubic
};

const SHAKE_KEYFRAMES = [0, -4, 4, -4, 4, 0];

const CROSSFADE_DURATION_MS = 250;
const DOUBLE_CLICK_THRESHOLD_MS = 300;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const haptic = useWebHaptics();
  const reduced = useReducedMotion();
  const playToggleOn = useSound(toggleOn);
  const playToggleOff = useSound(toggleOff);
  const btnRef = useRef<HTMLButtonElement>(null);
  const darkMeasureRef = useRef<HTMLSpanElement>(null);
  const lightMeasureRef = useRef<HTMLSpanElement>(null);
  const lastClickRef = useRef<number>(0);
  const isTransitioning = useRef(false);
  const wipeRef = useRef(false);
  const [isShaking, setIsShaking] = useState(false);
  const [wordWidths, setWordWidths] = useState<{ dark: number; light: number } | null>(null);

  // Measure the natural text width of each word. We use dedicated
  // unconstrained measurement spans (absolute, no inset) so they
  // render at their intrinsic width rather than being stretched.
  useLayoutEffect(() => {
    if (darkMeasureRef.current && lightMeasureRef.current) {
      setWordWidths({
        dark: darkMeasureRef.current.scrollWidth,
        light: lightMeasureRef.current.scrollWidth,
      });
    }
  }, []);

  const handleClick = async () => {
    // Guard: ignore clicks during active page wipe
    if (wipeRef.current) return;

    const now = Date.now();
    const elapsed = now - lastClickRef.current;
    lastClickRef.current = now;

    // Rapid double-click during crossfade → shake + error haptic, skip toggle
    if (elapsed <= DOUBLE_CLICK_THRESHOLD_MS && isTransitioning.current) {
      haptic.trigger("error");
      if (!reduced) {
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 400);
      }
      return;
    }

    // Normal click → haptic + toggle
    haptic.trigger("medium");

    const newTheme = theme === "dark" ? "light" : "dark";

    // Play toggle sound: ascending for light, descending for dark
    if (newTheme === "light") playToggleOn();
    else playToggleOff();

    // Track transition window for double-click detection
    if (!reduced) {
      isTransitioning.current = true;
      setTimeout(() => {
        isTransitioning.current = false;
      }, CROSSFADE_DURATION_MS);
    }

    // Instant path: reduced motion or View Transitions API not supported
    if (!document.startViewTransition || reduced) {
      setTheme(newTheme);
      return;
    }

    // Animated path: diagonal wipe via View Transitions API
    wipeRef.current = true;
    document.documentElement.classList.add("diagonal-wipe-transition");
    try {
      const transition = document.startViewTransition(() => {
        setTheme(newTheme);
      });
      await transition.finished;
    } catch {
      // If startViewTransition threw synchronously, the callback never ran.
      // Fall back to instant switch so the user isn't stuck on the old theme.
      setTheme(newTheme);
    } finally {
      document.documentElement.classList.remove("diagonal-wipe-transition");
      wipeRef.current = false;
    }
  };

  return (
    <motion.button
      ref={btnRef}
      role="button"
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      suppressHydrationWarning
      onClick={handleClick}
      whileTap={reduced ? undefined : { scale: 0.96 }}
      transition={reduced ? { duration: 0 } : PRESS_SPRING}
      animate={
        isShaking
          ? { x: SHAKE_KEYFRAMES, transition: SHAKE_TRANSITION }
          : { x: 0 }
      }
      className="inline-flex cursor-pointer items-center gap-1 rounded-md btn-natural btn-natural-accent px-4 py-2 text-sm focus-ring select-none"
    >
      <span>Switch</span>
      <span
        className="relative inline-block text-left"
        style={{
          width: wordWidths
            ? wordWidths[theme === "dark" ? "light" : "dark"]
            : "auto",
          transition: reduced ? "none" : "width 250ms ease-out",
        }}
      >
        {/* Measurement-only: absolute but unconstrained (no inset), so
            scrollWidth returns the natural text width of each word. */}
        <span ref={darkMeasureRef} aria-hidden="true" className="absolute invisible whitespace-nowrap">Dark</span>
        <span ref={lightMeasureRef} aria-hidden="true" className="absolute invisible whitespace-nowrap">Light</span>
        {/* Invisible in-flow sizer: matches the destination word so the
            container has proper height and a correct starting width. */}
        <span aria-hidden="true" className="invisible">
          {theme === "dark" ? "Light" : "Dark"}
        </span>
        {/* Layer 1: "Dark", visible when offering to switch to dark (current = light) */}
        <span
          aria-hidden={theme === "dark"}
          className="absolute inset-0"
          style={{
            opacity: theme === "light" ? 1 : 0,
            filter: theme === "light" ? "blur(0px)" : "blur(2px)",
            transition: reduced ? "none" : "opacity 250ms ease-out, filter 250ms ease-out",
          }}
        >
          Dark
        </span>
        {/* Layer 2: "Light", visible when offering to switch to light (current = dark) */}
        <span
          aria-hidden={theme === "light"}
          className="absolute inset-0"
          style={{
            opacity: theme === "dark" ? 1 : 0,
            filter: theme === "dark" ? "blur(0px)" : "blur(2px)",
            transition: reduced ? "none" : "opacity 250ms ease-out, filter 250ms ease-out",
          }}
        >
          Light
        </span>
      </span>
    </motion.button>
  );
}

