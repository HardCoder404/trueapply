"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { coverTypes } from "@/features/settings/cover";
import { cn } from "@/lib/utils";

import { removeCompanyImage, saveCompanyImage } from "../actions";
import { companyImageSize, type CompanyImageKind } from "../images";

// Small and quiet, so the image stays the thing you look at. The hit area
// still reaches 44px through tap-target.
const button =
  "tap-target inline-flex h-8 items-center gap-1.5 rounded-full bg-white/80 px-3 text-xs font-medium text-foreground/80 ring-1 ring-black/5 backdrop-blur-sm transition-colors hover:bg-white hover:text-foreground disabled:opacity-60";

// Draws the picked image at the size it is shown, cropped to fill, as a JPEG
// (a PNG for the logo, so a transparent mark stays transparent).
async function resize(file: File, kind: CompanyImageKind) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = companyImageSize[kind].width;
  canvas.height = companyImageSize[kind].height;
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
  const type = kind === "logo" ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, 0.85),
  );
  return blob && new File([blob], `${kind}.${kind === "logo" ? "png" : "jpg"}`, { type });
}

// Upload or remove the company's logo or cover, on the recruiter's own view
// of the company page.
export function CompanyImagePicker({
  kind,
  hasImage,
  className,
}: {
  kind: CompanyImageKind;
  hasImage: boolean;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const noun = kind === "logo" ? "logo" : "cover image";

  function upload(file: File | undefined) {
    if (!file) return;
    startTransition(async () => {
      try {
        const image = await resize(file, kind);
        if (!image) throw new Error("The browser could not encode the image.");
        const data = new FormData();
        data.set("kind", kind);
        data.set("image", image);
        setMessage((await saveCompanyImage(data))?.message ?? null);
      } catch {
        setMessage("That file could not be read as an image.");
      }
    });
  }

  return (
    <div className={cn("flex flex-col items-end gap-2", className)}>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => input.current?.click()}
          className={cn(button, kind === "logo" && "w-8 justify-center px-0")}
          aria-label={
            kind === "logo" ? (hasImage ? "Change logo" : "Upload logo") : undefined
          }
        >
          <Camera className="size-3.5" aria-hidden />
          {kind === "cover" &&
            (pending ? "Saving…" : hasImage ? "Change cover" : "Add cover image")}
        </button>
        {hasImage && kind === "cover" && (
          <button
            type="button"
            disabled={pending}
            aria-label={`Remove ${noun}`}
            onClick={() =>
              startTransition(async () =>
                setMessage((await removeCompanyImage(kind))?.message ?? null),
              )
            }
            className={cn(button, "w-8 justify-center px-0")}
          >
            <Trash2 className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={coverTypes.join(",")}
        aria-label={`Company ${noun}`}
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
          className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-warning-foreground shadow-sm"
        >
          {message}
        </p>
      )}
    </div>
  );
}
