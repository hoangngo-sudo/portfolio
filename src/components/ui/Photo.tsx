"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useWebHaptics } from "web-haptics/react";
import { useSound } from "@web-kits/audio/react";
import { pop } from "@/lib/audio/minimal";
import type { Direction } from "@/types/config";
import { ArcTooltip } from "@/components/ui/ArcTooltip";
import { photoSources } from "@/lib/photos";

/*
 * Drag has two phases.
 *
 *   TRACK (pointer down): the photo follows the pointer 1:1 through
 *     dragX/dragY motion values, written straight to transform with no
 *     spring and no React render per move. Inside `boundsRef` (the hero)
 *     movement is free; past an edge it rubber-bands, giving less with
 *     every extra pixel. Pointer capture keeps the gesture alive when the
 *     cursor outruns the photo or leaves the window.
 *   RELEASE: a spring seeded with the release velocity returns the photo
 *     to its origin. No bounce: it is coming back from a stretch.
 *
 *   Scale is 1.1 for hover, press and drag alike, so the spot you grab
 *   stays under the cursor (no size change at the moment of grabbing).
 *   The 3px threshold keeps a plain click from counting as a drag.
 *
 *   `onRaisedChange` tells the gallery to lift this photo's wrapper while
 *   it is hovered, dragged or returning. The wrapper is the stacking
 *   context, so a z-index on the photo alone cannot put it above its
 *   neighbours.
 *
 *   prefers-reduced-motion: no hover scale/tilt; drag still tracks;
 *   release settles in 150ms without a spring.
 *
 *   Cancel area = ArcTooltip label (stopPropagation)
 *   x, y motion = mouse offset for ArcTooltip spring
 *
 * The image is a plain <picture> rather than next/image: this project exports
 * statically with `images.unoptimized`, so next/image emits no srcset and the
 * browser always fetched the full-resolution file. The markup below is layout-
 * identical (absolute fill of the same box, same object-fit); only the file the
 * browser chooses is smaller.
 */

/** iOS rubber-band constant: higher = stiffer edge. */
const RUBBER_BAND = 0.55;
/** Keep this many px between the photo and the frame edge before tension starts. */
const FRAME_INSET = 12;
/** Pointer travel (px) before a press becomes a drag. */
const DRAG_THRESHOLD = 3;
const RETURN_SPRING = { type: "spring", visualDuration: 0.35, bounce: 0 } as const;
const RETURN_REDUCED = { duration: 0.15, ease: "easeOut" } as const;

/** Distance actually moved for `overshoot` px of pointer travel past an edge. */
const band = (overshoot: number, dimension: number) =>
  (1 - 1 / ((overshoot * RUBBER_BAND) / dimension + 1)) * dimension;

function rubberBand(value: number, min: number, max: number, dimension: number) {
  if (value < min) return min - band(min - value, dimension);
  if (value > max) return max + band(value - max, dimension);
  return value;
}

function getRandomNumberInRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

interface Gesture {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  active: boolean;
}

interface PhotoProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  direction?: Direction;
  className?: string;
  label?: string;
  /** Element the photo may be dragged within. Past its edges the drag rubber-bands. */
  boundsRef?: RefObject<HTMLElement | null>;
  onRaisedChange?: (raised: boolean) => void;
}

export function Photo({
  src,
  alt,
  width,
  height,
  direction = "right",
  className,
  label,
  boundsRef,
  onRaisedChange,
}: PhotoProps) {
  const rotation = useMemo(
    () => getRandomNumberInRange(1, 4) * (direction === "left" ? -1 : 1),
    [direction],
  );
  const x = useMotionValue(200);
  const y = useMotionValue(200);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const gesture = useRef<Gesture | null>(null);
  const returnToken = useRef(0);
  const haptic = useWebHaptics();
  const playPop = useSound(pop);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isReturning, setIsReturning] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { srcSet } = photoSources(src);

  const raised = isHovered || isDragging || isReturning;
  useEffect(() => {
    onRaisedChange?.(raised);
  }, [raised, onRaisedChange]);

  function handleMouse(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(event.clientX - rect.left);
    y.set(event.clientY - rect.top);
  }

  const resetMouse = () => {
    x.set(200);
    y.set(200);
  };

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || gesture.current) return;
    const el = event.currentTarget;
    /* Catch a photo mid-return: stop the spring where it is. */
    dragX.stop();
    dragY.stop();
    const originX = dragX.get();
    const originY = dragY.get();
    const rect = el.getBoundingClientRect();
    const frame = boundsRef?.current?.getBoundingClientRect();
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX,
      originY,
      minX: frame ? frame.left + FRAME_INSET - rect.left + originX : -Infinity,
      maxX: frame ? frame.right - FRAME_INSET - rect.right + originX : Infinity,
      minY: frame ? frame.top + FRAME_INSET - rect.top + originY : -Infinity,
      maxY: frame ? frame.bottom - FRAME_INSET - rect.bottom + originY : Infinity,
      /* Tension scales with the photo, not the hero: it can stretch at
         most about one photo-width past the edge, however wide the hero. */
      width: rect.width,
      height: rect.height,
      active: false,
    };
    el.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointerId) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (!g.active) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      g.active = true;
      setIsDragging(true);
      haptic.trigger("light");
    }
    dragX.set(rubberBand(g.originX + dx, g.minX, g.maxX, g.width));
    dragY.set(rubberBand(g.originY + dy, g.minY, g.maxY, g.height));
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointerId) return;
    gesture.current = null;
    if (g.active) {
      setIsDragging(false);
      playPop();
    }
    if (dragX.get() === 0 && dragY.get() === 0) return;

    const token = ++returnToken.current;
    setIsReturning(true);
    const settle = (value: typeof dragX) =>
      animate(
        value,
        0,
        shouldReduceMotion
          ? RETURN_REDUCED
          : { ...RETURN_SPRING, velocity: value.getVelocity() },
      );
    Promise.all([settle(dragX), settle(dragY)]).then(() => {
      if (token === returnToken.current) setIsReturning(false);
    });
  }

  return (
    <motion.div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
      whileHover={
        shouldReduceMotion
          ? undefined
          : {
              scale: 1.1,
              rotateZ: 2 * (direction === "left" ? -1 : 1),
              transition: { ease: "easeOut", duration: 0.2 },
            }
      }
      initial={{ rotate: 0 }}
      animate={{
        rotate: rotation,
        scale: isDragging && !shouldReduceMotion ? 1.1 : 1,
      }}
      style={{
        x: dragX,
        y: dragY,
        width,
        height,
        perspective: 400,
        zIndex: 1,
        WebkitTouchCallout: "none",
        WebkitUserSelect: "none",
        userSelect: "none",
        touchAction: "none",
      }}
      className={`relative mx-auto shrink-0 ${isDragging ? "cursor-grabbing" : "cursor-grab"} ${className ?? ""}`}
      onMouseMove={handleMouse}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        resetMouse();
      }}
      draggable={false}
      tabIndex={0}
    >
      <picture>
        {srcSet && <source type="image/webp" srcSet={srcSet} sizes="220px" />}
        <img
          className="absolute inset-0 h-full w-full rounded-lg object-cover"
          src={src}
          alt={alt}
          width={width}
          height={height}
          draggable={false}
          decoding="async"
          style={{ outline: "1px solid rgba(255, 255, 255, 0.1)" }}
        />
      </picture>
      {/* Cancel zone: tooltip label does NOT initiate drag */}
      {label && (
        <div onPointerDown={(e) => e.stopPropagation()}>
          <ArcTooltip label={label} isHovered={isHovered} x={x} />
        </div>
      )}
    </motion.div>
  );
}
