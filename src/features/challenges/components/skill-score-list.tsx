import { Badge } from "@/components/ui/badge";

import type { SkillScore } from "../types";
import { AiTag } from "./ai-tag";

export function SkillScoreList({
  scores,
  claimed = [],
}: {
  scores: SkillScore[];
  claimed?: string[];
}) {
  const verified = new Map(scores.map((s) => [s.skill.toLowerCase(), s]));
  const unverified = claimed.filter((skill) => !verified.has(skill.toLowerCase()));

  if (!scores.length && !unverified.length) {
    return <p className="text-sm text-muted-foreground">No skills yet.</p>;
  }

  return (
    <ul className="flex flex-wrap gap-2">
      {scores.map((score) => (
        <li key={score.id}>
          <Badge className="h-8 gap-2 pr-1 pl-3 text-[13px]">
            {score.skill}
            {score.mode === "ai_allowed" && <AiTag />}
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-card px-1.5 text-[11px] font-bold tabular-nums">
              {score.score}
            </span>
          </Badge>
        </li>
      ))}
      {unverified.map((skill) => (
        <li key={skill}>
          <Badge
            variant="outline"
            className="h-8 px-3 text-[13px] font-medium text-muted-foreground"
          >
            {skill}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
