import { describe, expect, it } from "vitest";

import {
  applicantNotice,
  inviteReplyNotice,
  roleClosedNotice,
  scoreNotice,
  stageNotice,
  waitingNotice,
} from "@/features/notifications/messages";
import { dayGroup, timeAgo } from "@/features/notifications/time";

describe("notification copy", () => {
  it("names the stage, and carries the reason the company had to give", () => {
    const notice = stageNotice({
      companyName: "Acme",
      jobTitle: "AI Engineer",
      stage: "interview",
      reason: "Strong RAG work",
    });
    expect(notice.title).toBe("Acme moved you to Interview");
    expect(notice.body).toBe('AI Engineer: "Strong RAG work"');
    expect(notice.href).toBe("/seeker/applications");
  });

  it("says a rejection and a hire plainly", () => {
    const base = { companyName: "Acme", jobTitle: "AI Engineer", reason: null };
    expect(stageNotice({ ...base, stage: "rejected" }).title).toBe(
      "Acme will not move forward",
    );
    expect(stageNotice({ ...base, stage: "hired" }).title).toBe("You're hired at Acme");
    expect(stageNotice({ ...base, stage: "hired" }).body).toBe("AI Engineer");
  });

  it("links a new applicant to the role's applicants", () => {
    const notice = applicantNotice({
      seekerName: "Priya",
      jobTitle: "AI Engineer",
      jobId: "job-1",
      skillScore: 84,
    });
    expect(notice.title).toBe("Priya applied to AI Engineer");
    expect(notice.body).toContain("84");
    expect(notice.href).toBe("/recruiter/jobs/job-1/applicants");
  });

  it("tells a live round apart from a portfolio score", () => {
    const base = { challengeId: "c1", challengeTitle: "Fix the retriever", score: 72 };
    expect(scoreNotice({ ...base, live: false }).title).toBe("Your verified score is 72");
    expect(scoreNotice({ ...base, live: true }).title).toBe(
      "Your live round is scored: 72",
    );
    expect(scoreNotice({ ...base, live: true }).href).toBe("/challenges/c1/result");
  });

  it("passes on a decline reason only when one was given", () => {
    const base = { seekerName: "Priya", jobTitle: "AI Engineer" };
    expect(
      inviteReplyNotice({ ...base, accepted: false, reason: "Took an offer" }).body,
    ).toBe('AI Engineer: "Took an offer"');
    expect(inviteReplyNotice({ ...base, accepted: false, reason: null }).body).toBe(
      "AI Engineer",
    );
    expect(inviteReplyNotice({ ...base, accepted: true, reason: null }).title).toBe(
      "Priya accepted your invitation",
    );
  });

  it("counts waiting applicants in words", () => {
    const base = { jobTitle: "AI Engineer", jobId: "j", oldestDays: 6 };
    expect(waitingNotice({ ...base, waiting: 1 }).title).toBe(
      "1 applicant is waiting on AI Engineer",
    );
    expect(waitingNotice({ ...base, waiting: 3 }).title).toBe(
      "3 applicants are waiting on AI Engineer",
    );
  });

  it("says why a role closed", () => {
    const base = { companyName: "Acme", jobTitle: "AI Engineer" };
    expect(roleClosedNotice({ ...base, expired: true }).body).toContain("deadline");
    expect(roleClosedNotice({ ...base, expired: false }).body).not.toContain("deadline");
  });
});

describe("notification times", () => {
  const now = new Date(2026, 11, 7, 15, 0).getTime();
  const ago = (ms: number) => new Date(now - ms);

  it("reads like a feed", () => {
    expect(timeAgo(ago(20_000), now)).toBe("Just now");
    expect(timeAgo(ago(12 * 60_000), now)).toBe("12 min ago");
    expect(timeAgo(ago(3 * 3_600_000), now)).toBe("3 h ago");
    expect(timeAgo(ago(2 * 86_400_000), now)).toBe("2 d ago");
    expect(timeAgo(ago(30 * 86_400_000), now)).toMatch(/Nov/);
  });

  it("groups by calendar day, not by 24 hours", () => {
    expect(dayGroup(new Date(2026, 11, 7, 0, 5), now)).toBe("Today");
    expect(dayGroup(new Date(2026, 11, 6, 23, 55), now)).toBe("Yesterday");
    expect(dayGroup(new Date(2026, 11, 3, 12, 0), now)).toBe("This week");
    expect(dayGroup(new Date(2026, 10, 20, 12, 0), now)).toBe("Earlier");
  });
});
