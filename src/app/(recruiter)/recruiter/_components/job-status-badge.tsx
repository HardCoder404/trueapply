import { Badge } from "@/components/ui/badge";
import type { Job } from "@/features/jobs/types";

export const jobStatusLabels = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
  archived: "Expired",
} as const;

const variants = {
  draft: "secondary",
  open: "success",
  closed: "outline",
  archived: "warning",
} as const;

export function JobStatusBadge({
  status,
  className,
}: {
  status: Job["status"];
  className?: string;
}) {
  return (
    <Badge variant={variants[status]} className={className}>
      {jobStatusLabels[status]}
    </Badge>
  );
}
