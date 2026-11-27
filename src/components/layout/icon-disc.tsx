import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// The landing page's category colours.
export const discTones = {
  blue: "from-[#9ab8ff] to-[#3d6dff]",
  violet: "from-[#d4a9ff] to-[#8b4dff]",
  orange: "from-[#ffd29a] to-[#ff9a3d]",
  green: "from-[#9af0c4] to-[#1fb56f]",
} as const;

export type DiscTone = keyof typeof discTones;

// The glossy gradient disc that leads a step or a headline number.
export function IconDisc({
  icon: Icon,
  tone,
  className,
}: {
  icon: LucideIcon;
  tone: DiscTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)]",
        discTones[tone],
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
    </span>
  );
}
