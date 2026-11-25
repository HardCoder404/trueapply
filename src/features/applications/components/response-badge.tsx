import { Badge } from "@/components/ui/badge";
import { recruiterResponseWindowDays } from "@/lib/constants";
import { cn } from "@/lib/utils";

import type { ResponseStats } from "../queries";

export function ResponseBadge({
  stats,
  className,
}: {
  stats: ResponseStats | undefined;
  className?: string;
}) {
  if (!stats || stats.total === 0) return null;

  if (stats.slowResponder) {
    return (
      <Badge variant="warning" className={className}>
        Slow responder
      </Badge>
    );
  }
  if (stats.responseRate == null) return null;

  return (
    <Badge variant="success" className={cn("tabular-nums", className)}>
      Replies to {Math.round(stats.responseRate * 100)}% within{" "}
      {recruiterResponseWindowDays} days
    </Badge>
  );
}
