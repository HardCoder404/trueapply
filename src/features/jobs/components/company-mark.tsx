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
  className,
}: {
  name: string;
  size?: "default" | "lg";
  className?: string;
}) {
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
        {name.trim().charAt(0).toUpperCase()}
      </span>
    </span>
  );
}
