import { describe, expect, it } from "vitest";

import {
  inviteEmail,
  inviteRespondedEmail,
  liveRoundEmail,
  newApplicantEmail,
  nudgeEmail,
  stageChangedEmail,
} from "@/lib/email/templates";

const company = { name: "Quess Corp Limited", verified: true, logoPath: null };

describe("stage change email", () => {
  const email = stageChangedEmail({
    seekerName: "Prince Raj",
    jobTitle: "AI Engineer",
    company,
    from: "shortlisted",
    stage: "interview",
    reason: "Strong <RAG> work",
    by: { name: "Shreya Das", title: "Senior HR" },
    skillScore: 84,
    appliedAt: new Date(Date.now() - 3 * 86_400_000),
  });

  it("names the move, the reason and who gave it", () => {
    expect(email.subject).toBe("You're through to the interview at Quess Corp Limited");
    expect(email.html).toContain("Shortlisted");
    expect(email.html).toContain("Interview");
    expect(email.html).toContain("Shreya Das");
    expect(email.html).toContain("Hi Prince,");
    expect(email.text).toContain("Shortlisted -> Interview");
    expect(email.text).toContain("Your verified score: 84");
    expect(email.text).toContain("Days since you applied: 3");
  });

  it("escapes what people typed and never leaks markup", () => {
    expect(email.html).toContain("Strong &lt;RAG&gt; work");
    expect(email.html).not.toContain("<RAG>");
    expect(email.text).not.toContain("**");
  });

  it("shows the verified tick only for verified companies", () => {
    const unverified = stageChangedEmail({
      seekerName: "Prince",
      jobTitle: "AI Engineer",
      company: { ...company, verified: false },
      from: "applied",
      stage: "reviewed",
      reason: null,
    });
    expect(email.html).toContain("&#10003;");
    expect(unverified.html).not.toContain("&#10003;");
  });

  it("is gentle about a rejection and points to other roles", () => {
    const rejected = stageChangedEmail({
      seekerName: "Prince",
      jobTitle: "AI Engineer",
      company,
      from: "interview",
      stage: "rejected",
      reason: "We picked someone with more Go",
    });
    expect(rejected.subject).toBe(
      "Quess Corp Limited will not move forward with AI Engineer",
    );
    expect(rejected.html).toContain("Their reason");
    expect(rejected.text).toContain("Find similar roles");
  });
});

describe("other emails", () => {
  it("gives the hiring team a reply-by date seven days out", () => {
    const email = newApplicantEmail({
      recruiterName: "Shreya Das",
      seekerName: "Priya Sharma",
      jobTitle: "AI Engineer",
      jobId: "job-1",
      skillScore: 84,
      note: "Happy to walk you through it",
      appliedAt: new Date(2026, 11, 7),
    });
    expect(email.subject).toBe("Priya Sharma applied to AI Engineer · score 84");
    expect(email.text).toContain("Reply by: 14 Dec 2026");
    expect(email.text).toContain("/recruiter/jobs/job-1/applicants");
  });

  it("keeps a declining candidate anonymous", () => {
    const email = inviteRespondedEmail({
      recruiterName: "Shreya",
      seekerName: "Priya Sharma",
      jobTitle: "AI Engineer",
      jobId: "job-1",
      accepted: false,
      reason: "Took another offer",
    });
    expect(email.html).not.toContain("Priya");
    expect(email.text).not.toContain("Priya");
    expect(email.html).toContain("Took another offer");
  });

  it("links the live round straight to its challenge", () => {
    const email = liveRoundEmail({
      seekerName: "Prince",
      jobTitle: "AI Engineer",
      company,
      minutes: 15,
      challengeId: "ch-1",
    });
    expect(email.text).toContain("/challenges/ch-1");
    expect(email.html).toContain("15 min");
  });

  it("counts down to the seven-day line in a reminder", () => {
    expect(
      nudgeEmail({
        recruiterName: "S",
        jobTitle: "AI",
        jobId: "j",
        waiting: 2,
        oldestDays: 6,
      }).text,
    ).toContain("Within 1 day");
    expect(
      nudgeEmail({
        recruiterName: "S",
        jobTitle: "AI",
        jobId: "j",
        waiting: 1,
        oldestDays: 9,
      }).subject,
    ).toBe("1 applicant is waiting on AI");
  });

  it("carries the offer and the message in an invitation", () => {
    const email = inviteEmail({
      seekerName: "Prince",
      company,
      jobTitle: "AI Engineer",
      salary: "₹12L – ₹18L a year",
      message: "Your LLM scores stood out",
      matchScore: 91,
    });
    expect(email.html).toContain("₹12L – ₹18L");
    expect(email.html).toContain("91%");
    expect(email.html).toContain("Your LLM scores stood out");
  });
});
