"use client";

import { useMemo, useState } from "react";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { useWebHaptics } from "web-haptics/react";
import { useSound } from "@web-kits/audio/react";
import { pop } from "@/lib/audio/minimal";
import type { Direction } from "@/types/config";
import { ArcTooltip } from "@/components/ui/ArcTooltip";
import { photoSources } from "@/lib/photos";

/*
 * Photos respond to drag by following the cursor freely and
 * snapping back to origin on release (dragSnapToOrigin).
 * No momentum, crisp spring return.
 *   whileHover: scale 1.1, rotateZ +/-2 deg, zIndex 9999
 *     → ease transition, 200ms (standard UI feedback)
 *   whileTap:   scale 1.2, zIndex 9999
 *     → ease transition, 120ms (micro-interaction)
 *   whileDrag:  scale 1.1, zIndex 9999
 *     → spring via dragTransition (drag = spring physics)
 *
 * On drag start: haptic "light". On drag end: pop sound.
 *   prefers-reduced-motion: hover/tap disabled; drag active.
 *
 *   Hit area    = entire photo surface (drag prop)
 *   Cancel area = ArcTooltip label (stopPropagation)
 *   x, y motion = mouse offset for ArcTooltip spring
 *
 * The image is a plain <picture> rather than next/image: this project exports
 * statically with `images.unoptimized`, so next/image emits no srcset and the
 * browser always fetched the full-resolution file. The markup below is layout-
 * identical (absolute fill of the same box, same object-fit); only the file the
 * browser chooses is smaller.
 */

function getRandomNumberInRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

interface PhotoProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  direction?: Direction;
  className?: string;
  label?: string;
}

export function Photo({
  src,
  alt,
  width,
  height,
  direction = "right",
  className,
  label,
}: PhotoProps) {
  const rotation = useMemo(
    () => getRandomNumberInRange(1, 4) * (direction === "left" ? -1 : 1),
    [direction],
  );
  const x = useMotionValue(200);
  const y = useMotionValue(200);
  const haptic = useWebHaptics();
  const playPop = useSound(pop);
  const [isHovered, setIsHovered] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { srcSet } = photoSources(src);

  function handleMouse(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    x.set(event.clientX - rect.left);
    y.set(event.clientY - rect.top);
  }

  const resetMouse = () => {
    x.set(200);
    y.set(200);
  };

  return (
    <motion.div
      drag
      dragSnapToOrigin
      dragMomentum={false}
      dragTransition={{ power: 0.2, bounceStiffness: 500, bounceDamping: 50 }}
      onDragStart={() => {
        haptic.trigger("light");
      }}
      onDragEnd={() => {
        playPop();
      }}
      whileHover={
        shouldReduceMotion
          ? undefined
          : {
              scale: 1.1,
              rotateZ: 2 * (direction === "left" ? -1 : 1),
              zIndex: 9999,
              transition: { ease: "easeOut", duration: 0.2 },
            }
      }
      whileTap={
        shouldReduceMotion
          ? undefined
          : {
              scale: 1.2,
              zIndex: 9999,
              transition: { ease: "easeOut", duration: 0.12 },
            }
      }
      whileDrag={{ scale: 1.1, zIndex: 9999 }}
      initial={{ rotate: 0 }}
      animate={{ rotate: rotation }}
      style={{
        width,
        height,
        perspective: 400,
        zIndex: 1,
        WebkitTouchCallout: "none",
        WebkitUserSelect: "none",
        userSelect: "none",
        touchAction: "none",
      }}
      className={`relative mx-auto shrink-0 cursor-grab active:cursor-grabbing ${className ?? ""}`}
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
