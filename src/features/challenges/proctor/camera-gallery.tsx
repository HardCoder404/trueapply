"use client";

import { Camera } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { loadFrames } from "../actions";

type Frame = Awaited<ReturnType<typeof loadFrames>>[number];

// Frames kept because the picture changed this much are marked.
const movedAbove = 12;

function into(first: string, at: string) {
  const seconds = Math.max(0, Math.round((Date.parse(at) - Date.parse(first)) / 1000));
  return `+${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// The webcam stills of a proctored attempt, loaded when asked for.
export function CameraGallery({ submissionId }: { submissionId: string }) {
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [open, setOpen] = useState<Frame | null>(null);
  const [loading, startLoading] = useTransition();

  if (!frames)
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 px-3.5 text-sm"
        disabled={loading}
        onClick={() =>
          startLoading(async () => setFrames(await loadFrames(submissionId)))
        }
      >
        <Camera data-icon="inline-start" />
        {loading ? "Loading photos…" : "Show camera photos"}
      </Button>
    );

  if (!frames.length)
    return <p className="text-sm text-muted-foreground">No camera photos were taken.</p>;

  const first = frames[0].takenAt;
  const moved = frames.filter((frame) => frame.motion >= movedAbove).length;

  return (
    <div>
      <p className="text-sm text-muted-foreground">
        {frames.length === 1 ? "1 photo" : `${frames.length} photos`}
        {moved > 1 ? `, ${moved - 1} taken because the picture changed` : ""}. Times are
        from the first photo.
      </p>
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {frames.map((frame, index) => (
          <li key={frame.id}>
            <button
              type="button"
              onClick={() => setOpen(frame)}
              className={cn(
                "group relative block w-full overflow-hidden rounded-lg ring-1",
                index > 0 && frame.motion >= movedAbove
                  ? "ring-2 ring-amber-400"
                  : "ring-border",
              )}
            >
              {/* Data URLs from the attempt; next/image adds nothing here. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frame.image}
                alt={`Camera at ${into(first, frame.takenAt)}`}
                className="aspect-[4/3] w-full object-cover"
              />
              <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1.5 py-0.5 text-left text-[10px] text-white tabular-nums">
                {into(first, frame.takenAt)}
                {index > 0 && frame.motion >= movedAbove && " · moved"}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogTitle className="text-sm font-semibold">
            {open && `Camera at ${into(first, open.takenAt)}`}
          </DialogTitle>
          {open && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={open.image} alt="" className="w-full rounded-xl object-cover" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
