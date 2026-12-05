"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

// A submit button that says what is happening while its form runs, so a
// slow action never looks like a dead click.
export function PendingButton({
  children,
  pendingText,
  disabled = false,
}: {
  children: React.ReactNode;
  pendingText: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} className="h-11 px-5 text-sm">
      {pending ? pendingText : children}
    </Button>
  );
}
