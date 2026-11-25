"use client";

import { X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { Input } from "@/components/ui/input";

type TagInputProps = {
  name: string;
  id: string;
  placeholder?: string;
  max?: number;
  describedBy?: string;
  defaultTags?: string[];
};

export function TagInput({
  name,
  id,
  placeholder,
  max = 20,
  describedBy,
  defaultTags = [],
}: TagInputProps) {
  const [tags, setTags] = useState<string[]>(defaultTags);
  const [draft, setDraft] = useState("");

  function commit() {
    const value = draft.trim().replace(/,+$/, "");
    if (!value || tags.includes(value) || tags.length >= max) {
      setDraft("");
      return;
    }
    setTags([...tags, value]);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && !draft && tags.length) {
      setTags(tags.slice(0, -1));
    }
  }

  return (
    <div className="space-y-2">
      <Input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        placeholder={placeholder}
        aria-describedby={describedBy}
        autoComplete="off"
      />
      {tags.map((tag) => (
        <input key={tag} type="hidden" name={name} value={tag} />
      ))}
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li
              key={tag}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-accent pr-1 pl-3 text-sm font-medium text-accent-foreground"
            >
              {tag}
              <button
                type="button"
                onClick={() => setTags(tags.filter((t) => t !== tag))}
                aria-label={`Remove ${tag}`}
                className="tap-target -my-1 grid size-7 place-items-center rounded-full text-accent-foreground/70 hover:bg-primary/15 hover:text-accent-foreground"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
