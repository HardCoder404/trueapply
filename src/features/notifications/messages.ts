import type { ApplicationStage } from "@/lib/constants";
import { stageLabels } from "@/lib/email/templates";

import type { NewNotification } from "./notify";

// The words for each notification, kept apart from the actions that send
// them so they read the same everywhere and can be tested on their own.

export function stageNotice(input: {
  companyName: string;
  jobTitle: string;
  stage: ApplicationStage;
  reason: string | null;
}): NewNotification {
  const title =
    input.stage === "rejected"
      ? `${input.companyName} will not move forward`
      : input.stage === "hired"
        ? `You're hired at ${input.companyName}`
        : `${input.companyName} moved you to ${stageLabels[input.stage]}`;
  return {
    kind: "stage",
    title,
    body: input.reason ? `${input.jobTitle}: "${input.reason}"` : input.jobTitle,
    href: "/seeker/applications",
  };
}

export function liveRoundNotice(input: {
  companyName: string;
  jobTitle: string;
  minutes: number;
  challengeId: string;
}): NewNotification {
  return {
    kind: "live_round",
    title: `${input.companyName} asked for a live round`,
    body: `A ${input.minutes}-minute task for ${input.jobTitle}, taken in one sitting.`,
    href: `/challenges/${input.challengeId}`,
  };
}

export function inviteNotice(input: {
  companyName: string;
  jobTitle: string;
  salary: string;
}): NewNotification {
  return {
    kind: "invite",
    title: `${input.companyName} invited you to interview`,
    body: `${input.jobTitle}, ${input.salary}`,
    href: "/seeker/invites",
  };
}

export function scoreNotice(input: {
  challengeId: string;
  challengeTitle: string;
  score: number;
  live: boolean;
}): NewNotification {
  return {
    kind: "score",
    title: input.live
      ? `Your live round is scored: ${input.score}`
      : `Your verified score is ${input.score}`,
    body: input.challengeTitle,
    href: `/challenges/${input.challengeId}/result`,
  };
}

export function roleClosedNotice(input: {
  companyName: string;
  jobTitle: string;
  expired: boolean;
}): NewNotification {
  return {
    kind: "role_closed",
    title: `${input.jobTitle} at ${input.companyName} has closed`,
    body: input.expired
      ? "Its deadline passed. Your application keeps its stage and its history."
      : "It no longer takes new applications. Yours keeps its stage and its history.",
    href: "/seeker/applications",
  };
}

export function applicantNotice(input: {
  seekerName: string;
  jobTitle: string;
  jobId: string;
  skillScore: number | null;
}): NewNotification {
  return {
    kind: "applicant",
    title: `${input.seekerName} applied to ${input.jobTitle}`,
    body:
      input.skillScore == null
        ? "Reply within seven days."
        : `Verified skill score ${input.skillScore}. Reply within seven days.`,
    href: `/recruiter/jobs/${input.jobId}/applicants`,
  };
}

export function inviteReplyNotice(input: {
  seekerName: string;
  jobTitle: string;
  accepted: boolean;
  reason: string | null;
}): NewNotification {
  return {
    kind: "invite_reply",
    title: input.accepted
      ? `${input.seekerName} accepted your invitation`
      : `${input.seekerName} declined your invitation`,
    body: input.accepted
      ? `${input.jobTitle}. They are now at the Interview stage.`
      : input.reason
        ? `${input.jobTitle}: "${input.reason}"`
        : input.jobTitle,
    href: "/recruiter/invites",
  };
}

export function liveDoneNotice(input: {
  seekerName: string;
  jobTitle: string;
  jobId: string;
  score: number;
}): NewNotification {
  return {
    kind: "live_done",
    title: `${input.seekerName} finished the live round`,
    body: `${input.jobTitle}, scored ${input.score}`,
    href: `/recruiter/jobs/${input.jobId}/applicants`,
  };
}

export function teammateNotice(input: {
  name: string;
  jobTitle: string | null;
}): NewNotification {
  return {
    kind: "teammate",
    title: `${input.name} joined your hiring team`,
    body: input.jobTitle,
    href: "/recruiter/settings",
  };
}

export function waitingNotice(input: {
  jobTitle: string;
  jobId: string;
  waiting: number;
  oldestDays: number;
}): NewNotification {
  const people =
    input.waiting === 1 ? "1 applicant is" : `${input.waiting} applicants are`;
  return {
    kind: "waiting",
    title: `${people} waiting on ${input.jobTitle}`,
    body: `The oldest applied ${input.oldestDays} days ago. Every applicant hears back within seven days.`,
    href: `/recruiter/jobs/${input.jobId}/applicants`,
  };
}

export function roleExpiredNotice(input: {
  jobTitle: string;
  jobId: string;
}): NewNotification {
  return {
    kind: "role_expired",
    title: `${input.jobTitle} passed its deadline`,
    body: "It was taken off the board. Applicants already in keep their place.",
    href: `/recruiter/jobs/${input.jobId}`,
  };
}
