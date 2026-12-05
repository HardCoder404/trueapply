import { ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { IntegritySignals, Proctoring } from "@/db/schema";

import { leaveLabel, proctorStrikeLimit } from "../proctoring";

function minutes(seconds: number) {
  return seconds < 60 ? `${seconds}s` : `${Math.round(seconds / 60)} min`;
}

// "+12:05": how far into the attempt something happened.
function into(startedAt: Date, at: string) {
  const seconds = Math.max(
    0,
    Math.round((new Date(at).getTime() - startedAt.getTime()) / 1000),
  );
  return `+${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function IntegrityNote({
  integrity,
  proctoring = null,
  startedAt,
  compact = false,
}: {
  integrity: IntegritySignals | null;
  proctoring?: Proctoring | null;
  startedAt?: Date;
  compact?: boolean;
}) {
  if (compact) {
    if (proctoring?.endedForLeaving)
      return <Badge variant="destructive">Ended early</Badge>;
    const flagged =
      (integrity && (integrity.pasteAttempts > 0 || integrity.tabSwitches > 3)) ||
      (proctoring?.strikes ?? 0) > 0;
    return flagged ? <Badge variant="warning">Check</Badge> : null;
  }

  if (!integrity && !proctoring)
    return (
      <p className="text-xs text-muted-foreground">No attempt signals were recorded.</p>
    );

  const cells = [
    ...(integrity
      ? [
          ["Active time", minutes(integrity.activeSeconds)],
          ["Left the tab", `${integrity.tabSwitches}×`],
          ["Paste attempts", String(integrity.pasteAttempts)],
        ]
      : []),
    ...(proctoring ? [["Warnings", `${proctoring.strikes}/${proctorStrikeLimit}`]] : []),
  ];

  return (
    <div className="space-y-3">
      {proctoring?.endedForLeaving && (
        <p className="flex gap-2.5 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-semibold">Test ended early.</span> The candidate left
            the proctored test {proctorStrikeLimit} times, so it closed and submitted the
            code as it stood.
          </span>
        </p>
      )}
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        {cells.map(([term, value]) => (
          <div key={term} className="rounded-2xl bg-secondary px-3 py-2.5">
            <dt className="text-xs font-medium text-muted-foreground">{term}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {proctoring && proctoring.events.length > 0 && startedAt && (
        <ol className="flex flex-wrap gap-2 text-xs">
          {proctoring.events.map((event, index) => (
            <li
              key={index}
              className="rounded-full bg-red-50 px-2.5 py-1 font-medium text-red-700"
            >
              <span className="tabular-nums">{into(startedAt, event.at)}</span> ·{" "}
              {leaveLabel(event.kind)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
