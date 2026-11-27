"use client";

import { useActionState, type ReactNode } from "react";

import { Eyebrow } from "@/components/layout/page-header";
import { Switch } from "@/components/ui/switch";

import { saveSeekerPreferences, type SettingsState } from "../actions";
import { SaveRow } from "./save-row";

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6";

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

// Who may find the seeker and which emails still reach them.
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
    <form action={formAction} className="space-y-4 lg:space-y-5">
      <section aria-labelledby="visibility-heading" className={card}>
        <Eyebrow as="h2" id="visibility-heading">
          Visibility
        </Eyebrow>
        <div className="mt-5 divide-y divide-border">
          <Choice
            name="discoverable"
            title="Let companies discover me"
            defaultChecked={discoverable}
          >
            Shows your verified scores, level and preferred roles in the talent pool, with
            your name hidden until you accept an invitation. Off means no company can find
            you or invite you.
          </Choice>
        </div>
      </section>

      <section aria-labelledby="email-heading" className={card}>
        <Eyebrow as="h2" id="email-heading">
          Email notifications
        </Eyebrow>
        <div className="mt-5 divide-y divide-border">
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
        </div>
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
          These only stop the emails. Every update still shows under Applications and
          every invitation under Invites. Sign-in codes come from our sign-in provider and
          always arrive.
        </p>
      </section>

      <SaveRow state={state} pending={pending} />
    </form>
  );
}
