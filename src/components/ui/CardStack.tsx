"use client";

/*
 * ANIMATION STORYBOARD
 *
 * Read top-to-bottom. All timing is spring-driven.
 *
 *      0ms   cards at rest in fan spread (visible variant)
 *    drag    top card tracks pointer freely (dragElastic)
 *  release   below threshold → springs back to rest
 *  release   above threshold → paginate (rotate indices array)
 *              the swiped card springs from where it was dropped
 *              to the back position, all on the slower x spring
 *              the rest spring up one position each
 *              x uses a slower spring than scale/y for organic
 *              "tuck under" cascade as cards rearrange
 *   zIndex   every card's zIndex waits 800ms, so the swiped card
 *            stays on top for the whole fly-back, then drops behind
 *
 * Each photo is ONE element with a stable key for its whole life.
 * Re-keying a card to force an exit animation mounted a second copy
 * of the same photo at the back: two overlapping shadows that
 * lightened when the old copy unmounted, and a skeleton flash on the
 * fresh <img>. Rendering in a fixed DOM order (images order, not
 * stack order) also means React never moves a node.
 */

import {
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import type { PanInfo } from "motion/react";

import { useRef, useState } from "react";
import { useWebHaptics } from "web-haptics/react";
import { useSound } from "@web-kits/audio/react";
import { pop } from "@/lib/audio/minimal";
import type { MobilePhoto } from "@/types/config";
import { EASE_OUT_CUBIC } from "@/lib/motion-tokens";
import { photoSources } from "@/lib/photos";

/* Settings: all spring params in one place */
const SETTINGS = {
  /* scale + y share a spring (snappy) */
  springDuration: 0.45,
  springBounce:   0.25,
  /* x uses a slower spring for organic tuck-under */
  xSpringDuration: 0.8,
  xSpringBounce:   0.15,
  /* drag + swipe */
  dragElastic:              0.7,
  swipeConfidenceThreshold: 10000,
  /* zIndex hold MUST match the x spring so the swiped card
     stays on top during the entire fly-back, then drops
     behind after landing at the back of the stack. */
  zIndexDelay: 0.8,
};

/* Per-position visual values (index 0 = top card)
 *   Drives the fan spread: scale, y-offset, rotation, x-offset. */
const POSITION = {
  scale:   [1, 0.93, 0.88, 0.84, 0.82],   // scale per stack position (tighter gap = slide, not shrink)
  y:       [0, -10, 0, 10, 16],            // vertical offset per position
  rotate:  [0, 2, 4, 6, 8],                // rotation per position
  x:       [0, 28, 44, 56, 64],            // horizontal offset per position
  zIndex:  [5, 4, 3, 2, 1],                // z-index per position
};

/** Distill swipe offset + velocity into one value.
 *  Less distance needs more velocity; short flicks and long
 *  swipes both work without binary distance/speed checks. */
const swipePower = (offset: number, velocity: number) =>
  Math.abs(offset) * velocity;

interface CardCustom {
  /** Position in the stack, 0 = top card. */
  i: number;
  /** True for the card that was just swiped and is flying to the back. */
  tucking: boolean;
}

/** Build the variants object. `custom` carries the stack position
 *  and whether this card is the one tucking to the back. */
const createCardVariants = (reduced: boolean) => ({
  visible: ({ i, tucking }: CardCustom) => {
    const snappy = { type: "spring", duration: SETTINGS.springDuration, bounce: SETTINGS.springBounce } as const;
    const slow = { type: "spring", duration: SETTINGS.xSpringDuration, bounce: SETTINGS.xSpringBounce } as const;
    /* The tucking card travels the furthest, so every property
       rides the slower x spring, like the old exit did. */
    const body = tucking ? slow : snappy;
    return {
      opacity:  1,
      zIndex:   POSITION.zIndex[i] ?? 1,
      scale:    POSITION.scale[i] ?? 0.78,
      y:        POSITION.y[i] ?? 18,
      rotate:   POSITION.rotate[i] ?? 9,
      x:        POSITION.x[i] ?? 72,
      transition: reduced
        ? { duration: 0 }
        : {
            /* Every card waits, so the swiped card keeps zIndex 5
               above the stack until it lands, then the order swaps
               all at once. */
            zIndex: { delay: SETTINGS.zIndexDelay },
            scale:  body,
            y:      body,
            rotate: body,
            x:      slow,
          },
    };
  },
});

interface CardStackProps {
  images: MobilePhoto[];
}

export function CardStack({ images }: CardStackProps) {
  const shouldReduceMotion = useReducedMotion();
  const haptic = useWebHaptics();
  const playPop = useSound(pop);

  /* indices[0] is always the top card. paginate rotates the
     array so each card moves to the next position, and the
     old top wraps to the back. */
  const [indices, setIndices] = useState(() =>
    images.map((_, i) => i),
  );

  /* Image index of the card most recently swiped to the back. */
  const [tucking, setTucking] = useState<number | null>(null);

  const paginate = () => {
    haptic.trigger("light");
    playPop();
    setTucking(indices[0]);
    setIndices((prev) => [...prev.slice(1), prev[0]]);
  };

  const cardVariants = createCardVariants(!!shouldReduceMotion);

  return (
    <div
      className="relative aspect-square w-[clamp(150px,45vw,200px)]"
      style={{ perspective: "400px" }}
    >
      {images.map((image, imageIndex) => (
        <StackCard
          key={image.src}
          image={image}
          position={indices.indexOf(imageIndex)}
          tucking={imageIndex === tucking}
          totalImages={images.length}
          cardVariants={cardVariants}
          onPaginate={paginate}
        />
      ))}
    </div>
  );
}

interface StackCardProps {
  image: MobilePhoto;
  position: number;
  tucking: boolean;
  totalImages: number;
  cardVariants: ReturnType<typeof createCardVariants>;
  onPaginate: () => void;
}

function StackCard({
  image,
  position,
  tucking,
  totalImages,
  cardVariants,
  onPaginate,
}: StackCardProps) {
  const liRef = useRef<HTMLLIElement>(null);
  const [loaded, setLoaded] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { srcSet } = photoSources(image.src);

  const handleDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    const swipe = swipePower(offset.x, velocity.x);
    if (
      swipe < -SETTINGS.swipeConfidenceThreshold ||
      swipe > SETTINGS.swipeConfidenceThreshold
    ) {
      /* Above threshold: paginate → this card's position becomes the
         back one, and the visible variant springs it there from where
         it was dropped. */
      onPaginate();
      return;
    }
    /* Below threshold: explicitly snap back to center.
       animate() on the DOM ref animates x/y transform directly. */
    animate(liRef.current!, { x: 0, y: 0 }, {
      type: "spring",
      stiffness: 600,
      damping: 50,
    });
  };

  return (
    <motion.li
      ref={liRef}
      className="elevation-2 absolute inset-0 list-none overflow-hidden rounded-[10px] will-change-transform"
      custom={{ i: position, tucking }}
      variants={cardVariants}
      initial={false}
      animate="visible"
      drag={position === 0}
      dragElastic={SETTINGS.dragElastic}
      onDragEnd={handleDragEnd}
      aria-label={`Photo ${position + 1} of ${totalImages}`}
    >
      <div className="absolute inset-0">
        {/* Skeleton placeholder shown until image loads */}
        <div
          className={`absolute inset-0 skeleton-pulse ${loaded ? "opacity-0 pointer-events-none" : "opacity-100"}`}
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.04)",
            transition: shouldReduceMotion
              ? "none"
              : `opacity 0.35s ${EASE_OUT_CUBIC.join(",")}`,
          }}
          aria-hidden="true"
        />
        <picture>
          {srcSet && (
            <source
              type="image/webp"
              srcSet={srcSet}
              sizes="(max-width: 1024px) 55vw, 220px"
            />
          )}
          <img
            className="absolute inset-0 h-full w-full select-none touch-none object-cover"
            src={image.src}
            alt={`Portrait photo ${position + 1}`}
            draggable={false}
            decoding="async"
            onPointerDown={(e) => e.preventDefault()}
            onLoad={() => setLoaded(true)}
          />
        </picture>
      </div>
    </motion.li>
  );
}
