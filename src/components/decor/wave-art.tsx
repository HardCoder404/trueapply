import Image from "next/image";

import { cn } from "@/lib/utils";

// Crops of the string-art artwork from the JobNest Figma file, cut from the
// 4096 px source into the pieces the layout needs (public/decor/waves). The
// design shows the artwork at 40% opacity, which is what makes it look soft.
const art = {
  // The hero's top-left piece, cut exactly as the Figma frame shows it (385×264
  // at 1440): the band comes in from the top and runs out through the left edge.
  hero: { src: "/decor/waves/hero-left.webp", width: 1100, height: 754 },
  // Left half of the wide ring: a big C open to the right.
  cee: { src: "/decor/waves/cee.webp", width: 1018, height: 1808 },
  // Right half of the wide ring: a big loop open to the left.
  loop: { src: "/decor/waves/loop.webp", width: 1018, height: 1808 },
  // Left half of the narrow ring: a tighter C open to the right.
  crest: { src: "/decor/waves/crest.webp", width: 820, height: 1808 },
  // Upper-right quarter of a ring: enters from the bottom, leaves through the left.
  corner: { src: "/decor/waves/corner.webp", width: 898, height: 1072 },
} as const;

type WaveArtProps = {
  variant: keyof typeof art;
  flip?: "x" | "y";
  eager?: boolean;
  sizes?: string;
  className?: string;
};

export function WaveArt({
  variant,
  flip,
  eager,
  sizes = "40rem",
  className,
}: WaveArtProps) {
  const { src, width, height } = art[variant];

  return (
    <Image
      src={src}
      width={width}
      height={height}
      alt=""
      aria-hidden
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      className={cn(
        "pointer-events-none h-auto max-w-none opacity-40 select-none",
        flip === "x" && "-scale-x-100",
        flip === "y" && "-scale-y-100",
        className,
      )}
    />
  );
}
