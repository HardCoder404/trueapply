import { cn } from "@/lib/utils";

const tones = [
  "from-[#6f8cff] to-[#3d5cff]",
  "from-[#c47dff] to-[#8b4dff]",
  "from-[#ff9ad5] to-[#f0588f]",
  "from-[#ffb36b] to-[#ff7a3d]",
  "from-[#5fe3a1] to-[#1fb56f]",
];

function toneFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return tones[hash % tones.length];
}

// Round company avatar: a dark disc with the initial in the brand gradient.
export function CompanyMark({
  name,
  size = "default",
  shape = "disc",
  className,
}: {
  name: string;
  size?: "default" | "lg";
  // "tile" is the rounded square filled with the colour, used on job cards.
  shape?: "disc" | "tile";
  className?: string;
}) {
  const letter = name.trim().charAt(0).toUpperCase();
  if (shape === "tile") {
    return (
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]",
          size === "lg" ? "size-16 text-2xl" : "size-12 text-lg",
          toneFor(name),
          className,
        )}
      >
        {letter}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-ink font-bold text-white",
        size === "lg" ? "size-16 text-2xl" : "size-12 text-lg",
        className,
      )}
    >
      <span
        className={cn("bg-gradient-to-br bg-clip-text text-transparent", toneFor(name))}
      >
        {letter}
      </span>
    </span>
  );
}
