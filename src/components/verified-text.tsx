import { CircleCheck } from "lucide-react";

import { cn } from "@/lib/utils";

// The small green "Verified" beside an email address or phone number that
// was proved with a code.
export function VerifiedText({ id, className }: { id?: string; className?: string }) {
  return (
    <span
      id={id}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-success-foreground",
        className,
      )}
    >
      <CircleCheck className="size-3.5" aria-hidden />
      Verified
    </span>
  );
}
