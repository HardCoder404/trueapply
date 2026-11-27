import type { ReactNode } from "react";

import { Switch } from "@/components/ui/switch";

// One on/off choice: what it is on the left, the switch on the right. The
// whole row is the label, so it can be tapped anywhere.
export function SwitchRow({
  name,
  title,
  defaultChecked,
  error,
  children,
}: {
  name: string;
  title: string;
  defaultChecked: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-5 py-4 first:pt-0 last:pb-0">
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-pretty text-muted-foreground">
          {children}
        </span>
        {error && (
          <span role="alert" className="mt-1 block text-sm text-warning-foreground">
            {error}
          </span>
        )}
      </span>
      <Switch name={name} defaultChecked={defaultChecked} className="mt-0.5" />
    </label>
  );
}
