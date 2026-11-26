import { cn } from "@/lib/utils";

const tones = [
  "from-[#9ab8ff] to-[#3d6dff]",
  "from-[#d4a9ff] to-[#8b4dff]",
  "from-[#ffd29a] to-[#ff9a3d]",
  "from-[#9af0c4] to-[#1fb56f]",
  "from-[#f6c2ff] to-[#d77bff]",
];

function toneFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return tones[hash % tones.length];
}

// Gradient disc with up to two initials. Server-rendered, so no avatar JS on the page.
export function Initials({ name, className }: { name: string; className?: string }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br text-sm font-bold text-white shadow-[inset_0_6px_14px_rgb(255_255_255_/_0.35)]",
        toneFor(name),
        className,
      )}
    >
      {letters || "?"}
    </span>
  );
}
