import { Badge } from "@/components/ui/badge";
import type { ApplicationStage } from "@/lib/constants";
import { stageLabels } from "@/lib/email/templates";

export { stageLabels };

const variants = {
  applied: "secondary",
  reviewed: "secondary",
  shortlisted: "default",
  interview: "success",
  offered: "success",
  hired: "success",
  rejected: "outline",
} as const;

export function StageBadge({
  stage,
  className,
}: {
  stage: ApplicationStage;
  className?: string;
}) {
  return (
    <Badge variant={variants[stage]} className={className}>
      {stageLabels[stage]}
    </Badge>
  );
}
