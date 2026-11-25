import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { verdictFor, verdictLabels } from "../reality-score";

const variants = {
  verified: "default",
  "likely-real": "outline",
  suspicious: "warning",
} as const;

export function RealityBadge({
  score,
  className,
}: {
  score: number | null;
  className?: string;
}) {
  const verdict = verdictFor(score);
  if (!verdict || score == null) {
    return (
      <Badge variant="secondary" className={cn("text-muted-foreground", className)}>
        Unscored
      </Badge>
    );
  }

  return (
    <Badge variant={variants[verdict]} className={cn("gap-1.5", className)}>
      <span className="font-semibold tabular-nums">{score}</span>
      <span aria-hidden>·</span>
      {verdictLabels[verdict]}
    </Badge>
  );
}
