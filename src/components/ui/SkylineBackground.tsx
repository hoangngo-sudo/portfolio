/**
 * City skyline behind the contact section, which sits at the very bottom of the
 * page. It is lazy-loaded and given intrinsic dimensions: preloading it would
 * put 350KB of below-the-fold art in front of the hero's LCP image.
 */
export function SkylineBackground() {
  return (
    <img
      src="/skyline.webp"
      alt=""
      width={1920}
      height={1280}
      loading="lazy"
      decoding="async"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      aria-hidden="true"
    />
  );
}
