"use client";

import { Gem } from "lucide-react";
import { useState } from "react";

// Two lines, then "more" to read the rest, the way LinkedIn trims a role.
export function MoreText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 160 || text.split("\n").length > 2;
  return (
    <div className="text-[15px] leading-relaxed">
      <p
        className={
          open || !long ? "whitespace-pre-line" : "line-clamp-2 whitespace-pre-line"
        }
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="tap-target text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          {open ? "less" : "more"}
        </button>
      )}
    </div>
  );
}

// "React, Docker and +7 skills", opening to every one of them.
export function SkillLine({ skills }: { skills: string[] }) {
  const [open, setOpen] = useState(false);
  if (!skills.length) return null;
  const shown = open ? skills : skills.slice(0, 2);
  const rest = skills.length - shown.length;
  return (
    <p className="flex items-start gap-2 text-sm">
      <Gem className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="font-semibold">
        {shown.join(", ")}
        {rest > 0 && (
          <>
            {" and "}
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="font-semibold underline-offset-4 hover:underline"
            >
              +{rest} skill{rest === 1 ? "" : "s"}
            </button>
          </>
        )}
      </span>
    </p>
  );
}
