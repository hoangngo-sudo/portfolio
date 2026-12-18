"use client";

import { useEffect, useRef } from "react";
import createGlobe from "cobe";
import { useReducedMotion } from "motion/react";
import { MapPinAvatar } from "@/components/ui/MapPinAvatar";
import { useWebHaptics } from "web-haptics/react";
import { useSound } from "@web-kits/audio/react";
import { click, pop, hover } from "@/lib/audio/minimal";
import { colorToRgb } from "@/lib/color";
import type { GlobeArc, GlobeMarker } from "@/types/config";
import type { ThemeName } from "@/config/themes.generated";

const THETA = 0.2; // tilt (radians)
// cobe internal: ee = 0.8 (globe radius)
const ELEV = 0.8;

function project(
  lat: number,
  lng: number,
  phi: number,
  altitude: number = 0,
): { sx: number; sy: number; zView: number } {
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;

  // cobe's 3D coords, scaled by elevation + optional altitude
  // altitude lifts the point above the surface (e.g., for arc labels)
  const r = ELEV + altitude;
  const cosr = Math.cos(latRad);
  const t0 =  cosr * Math.cos(lngRad) * r;
  const t1 =  Math.sin(latRad)        * r;
  const t2 = -cosr * Math.sin(lngRad) * r;

  const cosPhi   = Math.cos(phi);
  const sinPhi   = Math.sin(phi);
  const cosTheta = Math.cos(THETA);
  const sinTheta = Math.sin(THETA);

  const c = cosPhi * t0 + sinPhi * t2;
  const s = sinPhi * sinTheta * t0 + cosTheta * t1 - cosPhi * sinTheta * t2;

  const zView = -sinPhi * cosTheta * t0 + sinTheta * t1 + cosPhi * cosTheta * t2;

  return {
    sx: (c + 1) / 2,
    sy: (-s + 1) / 2,
    zView,
  };
}

// Convert a hex or oklch color string to normalized RGB floats for cobe.
function colorToGl(color: string): [number, number, number] {
  const rgb = colorToRgb(color);
  if (!rgb) return [0, 0, 0];
  return [rgb.r / 255, rgb.g / 255, rgb.b / 255];
}

interface Props {
  markers: GlobeMarker[];
  arcs?: GlobeArc[];
  atmosphereColor?: string;
  autoRotateSpeed?: number;
  arcWidth?: number;
  arcHeight?: number;
  theme?: ThemeName;
}

export function Globe3D({
  markers,
  arcs,
  atmosphereColor = "oklch(0.72 0 0)",
  autoRotateSpeed = 0.3,
  arcWidth,
  arcHeight,
  theme = "dark",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const avatarRefs = useRef<(HTMLDivElement | null)[]>([]);
  const arcLabelRefs = useRef<(HTMLDivElement | null)[]>([]);
  // Neutral globe in both themes: a dark globe with light pins on the dark
  // theme, a light globe with dark pins on the light theme.
  const isDark = theme === "dark";
  const pinColor = isDark ? "oklch(0.855 0 0)" : "oklch(0.4 0 0)";
  const pinColorGl: [number, number, number] = isDark
    ? [0.75, 0.75, 0.75]
    : [0.063, 0.063, 0.063];
  const phiRef = useRef(0);
  // Cache container dimensions read once (+ ResizeObserver), never in rAF
  const wRef = useRef(0);
  const hRef = useRef(0);
  // Drag state
  const isDraggingRef = useRef(false);
  const lastXRef = useRef(0);
  const momentumRef = useRef(0); // radians/frame carried after release
  const tiltRef = useRef(0);      // accumulated pin tilt (degrees) which makes counter-rotates during drag
  const hapticAccumRef = useRef(0); // accumulated rotation for detent haptics
  const prefersReducedMotion = useReducedMotion();
  const haptic = useWebHaptics();
  const hapticRef = useRef(haptic);

  const playClick = useSound(click);
  const playPop = useSound(pop);
  const playHover = useSound(hover);
  const clickRef = useRef(playClick);
  const popRef = useRef(playPop);
  const hoverRef = useRef(playHover);

  /* Keep the latest haptic/sound callbacks for the canvas handlers.
     Written after each commit, since refs must not change during render. */
  useEffect(() => {
    hapticRef.current = haptic;
    clickRef.current = playClick;
    popRef.current = playPop;
    hoverRef.current = playHover;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const atmo = colorToGl(atmosphereColor);
    const speed = autoRotateSpeed * 0.003;
    const el = container!;

    wRef.current = container.offsetWidth;
    hRef.current = container.offsetHeight;

    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(window.devicePixelRatio, 2),
      width: wRef.current * 2,
      height: hRef.current * 2,
      phi: phiRef.current,
      theta: THETA,
      dark: isDark ? 1 : 0,
      diffuse: isDark ? 1.2 : 1.3,
      mapSamples: 20000,
      mapBrightness: isDark ? 6 : 7,
      mapBaseBrightness: 0.00,
      baseColor: isDark
        ? [0.3, 0.3, 0.3]
        : [atmo[0] * 0.08 + 0.92, atmo[1] * 0.08 + 0.92, atmo[2] * 0.08 + 0.92],
      markerColor: pinColorGl,
      glowColor: isDark
        ? [0.22, 0.22, 0.22]
        : [atmo[0] * 0.55 + 0.45, atmo[1] * 0.55 + 0.45, atmo[2] * 0.55 + 0.45],
      arcs: arcs?.map((a) => ({
        from: a.from,
        to: a.to,
        color: a.color,
        id: a.id,
      })),
      arcColor: (isDark ? [0.75, 0.75, 0.75] : [0.4, 0.4, 0.4]) as [number, number, number],
      arcWidth: arcWidth ?? 0.5,
      arcHeight: arcHeight ?? 0.3,
      // Endpoint dots at each arc's from/to, rendered by cobe in the same
      // projection pipeline as the arc (no misalignment with DOM pins).
      // Use pinColorGl (L=0.4) for equal prominence across themes.
      markers: [
        ...(arcs?.flatMap((a) => {
          const c = a.color ?? pinColorGl;
          return [
            { location: a.from, size: 0.015, color: c },
            { location: a.to, size: 0.015, color: c },
          ];
        }) ?? []),
      ],
      markerElevation: 0,
    });

    // Drag handlers
    // ~15° in radians which is natural picker-wheel detent interval
    const HAPTIC_DETENT = Math.PI / 12;

    function onPointerDown(e: PointerEvent) {
      isDraggingRef.current = true;
      lastXRef.current = e.clientX;
      momentumRef.current = 0;
      tiltRef.current = 0;
      hapticAccumRef.current = 0;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
      hapticRef.current.trigger("light");
      clickRef.current();
    }
    function onPointerMove(e: PointerEvent) {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastXRef.current;
      lastXRef.current = e.clientX;
      // drag across full globe diameter (~80% of container) = π radians
      const dphi = (dx / wRef.current) * Math.PI * 1.2;
      phiRef.current += dphi;
      momentumRef.current = dphi;
      // Accumulate tilt, counter-rotating. Dragging right tilts pin left.
      // dphi in radians; gain converts to degrees.
      tiltRef.current -= dphi * 80; // rad→deg gain: ~25° max for a fast swipe
      // Fire "selection" at every ~15° detent, like a picker wheel
      hapticAccumRef.current += Math.abs(dphi);
      if (hapticAccumRef.current >= HAPTIC_DETENT) {
        hapticRef.current.trigger("selection");
        hoverRef.current();
        hapticAccumRef.current -= HAPTIC_DETENT;
      }
    }
    function onPointerUp() {
      if (isDraggingRef.current) hapticRef.current.trigger("light");
      if (isDraggingRef.current) popRef.current();
      isDraggingRef.current = false;
      el.style.cursor = "grab";
    }

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    el.style.cursor = "grab";

    // ResizeObserver: cache dimensions, never read layout inside rAF
    const resizeObserver = new ResizeObserver(() => {
      wRef.current = container.offsetWidth;
      hRef.current = container.offsetHeight;
    });
    resizeObserver.observe(container);

    // RAF loop (started/stopped by IntersectionObserver)
    let rafId = 0;

    function frame() {
      if (!isDraggingRef.current) {
        // Resume auto-rotation blended with decaying momentum
        if (!prefersReducedMotion) phiRef.current += speed;
        phiRef.current += momentumRef.current;
        momentumRef.current *= 0.93; // friction decay
      }

      // Tilt decay, which springs back to upright when not dragging
      tiltRef.current *= 0.92;
      // Soft-clamp to ±30° to prevent excessive tilt on long drags
      if (tiltRef.current > 30) tiltRef.current = 30;
      else if (tiltRef.current < -30) tiltRef.current = -30;

      globe.update({ phi: phiRef.current });

      const w = wRef.current;
      const h = hRef.current;

      for (let i = 0; i < markers.length; i++) {
        const el = avatarRefs.current[i];
        if (!el) continue;
        const { sx, sy, zView } = project(markers[i].lat, markers[i].lng, phiRef.current);

        // translate + tilt: A-tier (compositor transform, no layout)
        const tilt = tiltRef.current;
        el.style.transform = `translate(${sx * w}px, ${sy * h}px) rotate(${tilt.toFixed(2)}deg)`;

        // Depth-based fade + blur: ease-out-cubic over ±0.2 horizon band
        // Reduced-motion: hard toggle, no blur
        let opacity: number;
        let blurPx: number;
        if (prefersReducedMotion) {
          opacity = zView > 0 ? 1 : 0;
          blurPx = 0;
        } else {
          const FADE = 0.2;
          const t = Math.max(0, Math.min(1, (zView + FADE) / (2 * FADE)));
          const eased = 1 - Math.pow(1 - t, 3); // ease-out-cubic
          opacity = eased;
          blurPx = (1 - eased) * 4; // 0px front to 4px back
        }

        el.style.opacity = opacity < 0.005 ? "0" : opacity > 0.995 ? "1" : opacity.toFixed(3);
        el.style.filter = blurPx < 0.05 ? "" : `blur(${blurPx.toFixed(2)}px)`;
        el.style.pointerEvents = zView > 0 ? "auto" : "none";
      }

      // Position arc labels (arc midpoint or explicit labelLat/labelLng).
      // Same depth-based ease-out-cubic fade as the pin avatars.
      if (arcs) {
        const labelOffsetY = 0;
        for (let i = 0; i < arcs.length; i++) {
          const el = arcLabelRefs.current[i];
          if (!el || !arcs[i].label) continue;
          const arc = arcs[i];
          const labelLat = arc.labelLat ?? (arc.from[0] + arc.to[0]) / 2;
          const labelLng = arc.labelLng ?? (arc.from[1] + arc.to[1]) / 2;
          const { sx, sy, zView } = project(labelLat, labelLng, phiRef.current);
          // Arc labels are text: use a narrow ±0.05 horizon band so they're
          // either legibly opaque or hidden, instead of lingering at partial
          // opacity as the globe rotates (a ±0.2 band leaves labels ~50%
          // faded at the horizon, which makes them hard to read).
          let opacity: number;
          if (prefersReducedMotion) {
            opacity = zView > 0 ? 1 : 0;
          } else {
            const FADE = 0.05;
            const t = Math.max(0, Math.min(1, (zView + FADE) / (2 * FADE)));
            opacity = 1 - Math.pow(1 - t, 3); // ease-out-cubic
          }
          el.style.transform = `translate(${sx * w}px, ${sy * h + labelOffsetY}px)`;
          el.style.opacity = opacity < 0.005 ? "0" : opacity > 0.995 ? "1" : opacity.toFixed(3);
          el.style.pointerEvents = zView > 0 ? "auto" : "none";
        }
      }

      rafId = requestAnimationFrame(frame);
    }

    // IntersectionObserver: pause loop when off-screen
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!rafId) rafId = requestAnimationFrame(frame);
        } else {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0 }
    );
    intersectionObserver.observe(canvas);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      globe.destroy();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atmosphereColor, autoRotateSpeed, arcWidth, arcHeight, isDark]);

  return (
    <div ref={containerRef} className="relative w-full aspect-square touch-none select-none">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Rotating globe showing my locations in Ho Chi Minh City and Chicago"
        className="h-full w-full"
        style={{ contain: "layout style size" }}
      />
      {markers.map((m, i) => (
        <div
          key={i}
          ref={(el) => { avatarRefs.current[i] = el; }}
          className="absolute"
          style={{
            top: 0,
            left: 0,
            opacity: 0,
            willChange: "transform, opacity, filter",
          }}
          aria-label={m.label}
        >
          <MapPinAvatar
            src={m.src}
            alt={m.label}
            size={36}
            color={pinColor}
            style={{
              // Pin tip at viewBox (12, 30). At size=36, tip is at physical (18, 45).
              // Offset so tip lands on the projected globe surface point.
              transform: "translate(-18px, -45px)",
            }}
          />
        </div>
      ))}
      {arcs?.map((arc, i) =>
        arc.label ? (
          <div
            key={`arc-${arc.id ?? i}`}
            ref={(el) => { arcLabelRefs.current[i] = el; }}
            className="pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap rounded-full px-2 py-0.5 text-xs opacity-0 backdrop-blur-sm"
            style={{
              willChange: "transform, opacity",
              // Inverse of the globe so the label reads on top of it.
              color: isDark ? "oklch(0.21 0 0)" : "oklch(0.863 0 0)",
              backgroundColor: isDark ? "oklch(0.855 0 0 / 0.92)" : "oklch(0.254 0 0 / 0.92)",
            }}
          >
            {arc.label}
          </div>
        ) : null
      )}
    </div>
  );
}




