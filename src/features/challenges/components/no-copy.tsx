"use client";

import { useEffect, useState, type SyntheticEvent } from "react";

import { cn } from "@/lib/utils";

// Keeps the task text and the questions inside the page while the clock
// runs: no selecting, copying, cutting, dragging or right-click menu. What
// the candidate types in a text box still selects normally.
export function NoCopy({
  enabled = true,
  className,
  children,
}: {
  enabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(false), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!enabled) return <div className={className}>{children}</div>;

  const block = (event: SyntheticEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest("textarea, input, .cm-editor")) return;
    event.preventDefault();
    setNotice(true);
  };

  return (
    <div
      className={cn(
        "select-none [&_.cm-editor]:select-text [&_input]:select-text [&_textarea]:select-text",
        className,
      )}
      onCopy={block}
      onCut={block}
      onContextMenu={block}
      onDragStart={block}
    >
      {children}
      {notice && (
        <p
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-foreground px-4 py-2 text-sm text-background shadow-lg"
        >
          Copying is off during the challenge.
        </p>
      )}
    </div>
  );
}
