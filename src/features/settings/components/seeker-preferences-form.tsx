"use client";

import { useActionState, type ReactNode } from "react";

import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { saveSeekerPreferences, type SettingsState } from "../actions";
import { SaveRow } from "./save-row";

// One choice: what it is on the left, the switch on the right. The whole row
// is the label, so it can be tapped anywhere.
function Choice({
  name,
  title,
  defaultChecked,
  children,
}: {
  name: string;
  title: string;
  defaultChecked: boolean;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-5 py-4 first:pt-0 last:pb-0">
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-pretty text-muted-foreground">
          {children}
        </span>
      </span>
      <Switch name={name} defaultChecked={defaultChecked} className="mt-0.5" />
    </label>
  );
}

function Part({
  id,
  title,
  lead,
  className,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("p-5 sm:p-7", className)}>
      <h2 id={id} className="text-lg font-bold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 text-sm text-pretty text-muted-foreground">{lead}</p>
      <div className="mt-5 divide-y divide-border">{children}</div>
    </section>
  );
}

// Who may find the seeker and which emails still reach them, as one card
// with its save bar at the foot, so the button never floats on its own.
export function SeekerPreferencesForm({
  discoverable,
  emailUpdates,
  emailInvites,
}: {
  discoverable: boolean;
  emailUpdates: boolean;
  emailInvites: boolean;
}) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(
    saveSeekerPreferences,
    null,
  );

  return (
    <form
      action={formAction}
      className="flex h-full flex-col divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
    >
      <Part
        id="visibility-heading"
        title="Visibility"
        lead="Whether companies can find you without you applying."
      >
        <Choice
          name="discoverable"
          title="Let companies discover me"
          defaultChecked={discoverable}
        >
          Shows your verified scores, level and preferred roles in the talent pool, with
          your name hidden until you accept an invitation. Off means no company can find
          you or invite you.
        </Choice>
      </Part>

      <Part
        id="email-heading"
        title="Email notifications"
        lead="Which emails reach your inbox."
        // Takes the spare height when the column beside it is taller, so the
        // save bar stays at the foot without a gap above it.
        className="flex-1"
      >
        <Choice
          name="emailUpdates"
          title="Application updates"
          defaultChecked={emailUpdates}
        >
          When a company moves your application to a new stage or asks you for a live
          round.
        </Choice>
        <Choice
          name="emailInvites"
          title="Interview invitations"
          defaultChecked={emailInvites}
        >
          When a company that found you in the talent pool invites you to a role.
        </Choice>
        <p className="pt-4 text-xs leading-relaxed text-muted-foreground">
          These only stop the emails. Every update still shows under Applications and
          every invitation under Invites. Sign-in codes come from our sign-in provider and
          always arrive.
        </p>
      </Part>

      <div className="bg-secondary/50 px-5 py-4 sm:px-7">
        <SaveRow state={state} pending={pending} />
      </div>
    </form>
  );
}
