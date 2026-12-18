"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import type { RefObject } from "react";
import { Photo } from "@/components/ui/Photo";
import type { DesktopPhoto } from "@/types/config";

interface PhotoGalleryProps {
  photos: DesktopPhoto[];
  animationDelay?: number;
  /** Frame the photos can be dragged within (the hero section). */
  boundsRef?: RefObject<HTMLElement | null>;
}

export function PhotoGallery({
  photos,
  animationDelay = 0.5,
  boundsRef,
}: PhotoGalleryProps) {
  /* Each wrapper is its own stacking context, so the hovered or dragged
     photo is lifted here, on the wrapper, not on the photo. */
  const [raisedSrc, setRaisedSrc] = useState<string | null>(null);
  const handleRaisedChange = useCallback((src: string, raised: boolean) => {
    setRaisedSrc((current) => (raised ? src : current === src ? null : current));
  }, []);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const visibilityTimer = setTimeout(() => {
      setIsVisible(true);
    }, animationDelay * 1000);

    const animationTimer = setTimeout(
      () => {
        setIsLoaded(true);
      },
      (animationDelay + 0.4) * 1000,
    );

    return () => {
      clearTimeout(visibilityTimer);
      clearTimeout(animationTimer);
    };
  }, [animationDelay]);

  const containerVariants = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.05,
      },
    },
  };

  const photoVariants = {
    hidden: () => ({
      x: 0,
      y: 0,
      rotate: 0,
      scale: 1,
    }),
    visible: (custom: { x: string; y: string; order: number }) => ({
      x: custom.x,
      y: custom.y,
      rotate: 0,
      scale: 1,
      transition: {
        type: "spring" as const,
        stiffness: 90,
        damping: 18,
        mass: 1,
        delay: custom.order * 0.15,
      },
    }),
  };

  return (
    <div className="relative mb-8 hidden h-87.5 w-full items-center justify-center lg:flex">
      <motion.div
        className="relative mx-auto flex w-full max-w-6xl justify-center"
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: isVisible ? 1 : 0 }}
        transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.4, ease: "easeOut" }}
      >
        <motion.div
          className="relative flex w-full justify-center"
          variants={containerVariants}
          initial={shouldReduceMotion ? false : "hidden"}
          animate={shouldReduceMotion ? "visible" : (isLoaded ? "visible" : "hidden")}
        >
          <div className="relative h-55 w-55">
            {[...photos].reverse().map((photo, reverseIndex) => {
              const order = photos.length - 1 - reverseIndex;
              return (
                <motion.div
                  key={photo.src}
                  className="absolute left-0 top-0"
                  style={{ zIndex: raisedSrc === photo.src ? 100 : photo.zIndex }}
                  variants={photoVariants}
                  custom={{ x: photo.x, y: photo.y, order }}
                >
                  <Photo
                    width={220}
                    height={220}
                    src={photo.src}
                    alt="Photo"
                    direction={photo.direction}
                    label={photo.label}
                    boundsRef={boundsRef}
                    onRaisedChange={(raised) => handleRaisedChange(photo.src, raised)}
                  />
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
