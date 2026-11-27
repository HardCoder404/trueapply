"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { removeCover, saveCover } from "../actions";
import { coverSize, coverTypes } from "../cover";

// Small and quiet, so the cover stays the thing you look at. The hit area
// still reaches 44px through tap-target.
const button =
  "tap-target inline-flex h-8 items-center gap-1.5 rounded-full bg-white/70 px-3 text-xs font-medium text-foreground/80 ring-1 ring-black/5 backdrop-blur-sm transition-colors hover:bg-white hover:text-foreground disabled:opacity-60";

// Draws the picked image onto a canvas at the cover's size, cropped to fill
// it, and hands back a JPEG. Whatever was picked, what is sent is small.
async function resize(file: File) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = coverSize.width;
  canvas.height = coverSize.height;
  const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  canvas
    .getContext("2d")
    ?.drawImage(
      bitmap,
      (canvas.width - width) / 2,
      (canvas.height - height) / 2,
      width,
      height,
    );
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
}

// The controls on the profile's cover: pick an image, or take it off again.
export function CoverPicker({ hasCover }: { hasCover: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File | undefined) {
    if (!file) return;
    startTransition(async () => {
      try {
        const image = await resize(file);
        if (!image) throw new Error("The browser could not encode the image.");
        const data = new FormData();
        data.set("cover", new File([image], "cover.jpg", { type: "image/jpeg" }));
        setMessage((await saveCover(data))?.message ?? null);
      } catch {
        setMessage("That file could not be read as an image.");
      }
    });
  }

  return (
    <div className="absolute top-3 right-3 flex flex-col items-end gap-2 sm:top-4 sm:right-4">
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => input.current?.click()}
          className={button}
        >
          <Camera className="size-3.5" aria-hidden />
          {pending ? "Saving…" : hasCover ? "Change cover" : "Add cover image"}
        </button>
        {hasCover && (
          <button
            type="button"
            disabled={pending}
            aria-label="Remove cover image"
            onClick={() =>
              startTransition(async () =>
                setMessage((await removeCover())?.message ?? null),
              )
            }
            className={`${button} w-8 justify-center px-0`}
          >
            <Trash2 className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={coverTypes.join(",")}
        aria-label="Cover image"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {message && (
        <p
          role="alert"
          className="rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-warning-foreground shadow-sm"
        >
          {message}
        </p>
      )}
    </div>
  );
}
