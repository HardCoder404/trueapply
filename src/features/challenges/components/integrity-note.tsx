import { Badge } from "@/components/ui/badge";
import type { IntegritySignals } from "@/db/schema";

function minutes(seconds: number) {
  return seconds < 60 ? `${seconds}s` : `${Math.round(seconds / 60)} min`;
}

export function IntegrityNote({
  integrity,
  compact = false,
}: {
  integrity: IntegritySignals | null;
  compact?: boolean;
}) {
  if (!integrity)
    return compact ? null : (
      <p className="text-xs text-muted-foreground">No attempt signals were recorded.</p>
    );

  const flagged = integrity.pasteAttempts > 0 || integrity.tabSwitches > 3;

  if (compact) {
    return flagged ? <Badge variant="warning">Check</Badge> : null;
  }

  const cells = [
    ["Active time", minutes(integrity.activeSeconds)],
    ["Left the tab", `${integrity.tabSwitches}×`],
    ["Paste attempts", String(integrity.pasteAttempts)],
  ];

  return (
    <dl className="grid grid-cols-3 gap-3 text-sm">
      {cells.map(([term, value]) => (
        <div key={term} className="rounded-2xl bg-secondary px-3 py-2.5">
          <dt className="text-xs font-medium text-muted-foreground">{term}</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
