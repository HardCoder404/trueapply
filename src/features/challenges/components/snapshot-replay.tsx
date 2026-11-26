"use client";

import { Play } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { loadSnapshots } from "../actions";

type Point = { takenAt: string; chars: number; code: string };

function clock(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Steps through the editor's contents as the attempt went, half a minute at a
// time, ending on the submission itself.
export function SnapshotReplay({ submissionId }: { submissionId: string }) {
  const [points, setPoints] = useState<Point[] | null>(null);
  const [index, setIndex] = useState(0);
  const [loading, startLoading] = useTransition();

  if (!points) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={loading}
        onClick={() =>
          startLoading(async () => {
            setPoints(await loadSnapshots(submissionId));
            setIndex(0);
          })
        }
      >
        <Play data-icon="inline-start" />
        {loading ? "Loading…" : "Replay the attempt"}
      </Button>
    );
  }

  if (!points.length) {
    return <p className="text-sm text-muted-foreground">No snapshots were recorded.</p>;
  }

  const start = new Date(points[0].takenAt).getTime();
  const current = points[index];
  const previous = index > 0 ? points[index - 1] : null;
  const peak = Math.max(1, ...points.map((point) => point.chars));
  const added = previous ? current.chars - previous.chars : null;
  const largest = points.reduce(
    (max, point, i) => (i === 0 ? max : Math.max(max, point.chars - points[i - 1].chars)),
    0,
  );

  return (
    <div className="space-y-3">
      <div className="flex h-12 items-end gap-px" aria-hidden>
        {points.map((point, i) => (
          <div
            key={point.takenAt}
            className={`flex-1 rounded-t-sm transition-colors ${i === index ? "bg-primary" : i < index ? "bg-primary/40" : "bg-muted"}`}
            style={{ height: `${Math.max(6, (point.chars / peak) * 100)}%` }}
          />
        ))}
      </div>
      <input
        type="range"
        min={0}
        max={points.length - 1}
        value={index}
        onChange={(event) => setIndex(Number(event.target.value))}
        aria-label="Snapshot"
        className="block w-full accent-primary"
      />
      <p className="text-sm text-muted-foreground tabular-nums">
        Snapshot {index + 1} of {points.length} ·{" "}
        {clock(new Date(current.takenAt).getTime() - start)} in · {current.chars} chars
        {added !== null && ` (${added >= 0 ? "+" : ""}${added})`} · largest jump {largest}{" "}
        chars
      </p>
      <pre className="max-h-[32rem] overflow-auto rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed whitespace-pre-wrap tabular-nums">
        {current.code || "(empty)"}
      </pre>
    </div>
  );
}
