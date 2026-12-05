"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

// A submit button that says what is happening while its form runs, so a
// slow action never looks like a dead click.
export function PendingButton({
  children,
  pendingText,
}: {
  children: React.ReactNode;
  pendingText: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="h-11 px-5 text-sm">
      {pending ? pendingText : children}
    </Button>
  );
}
