import { describe, expect, it } from "vitest";

import { recruiterSteps, seekerSteps } from "@/features/analytics/components/next-steps";
import {
  recruiterCompletion,
  seekerCompletion,
} from "@/features/auth/profile-completion";
import { isVerifiedPerson } from "@/features/auth/verified";
import { formatHours, formatLakhs, formatSalaryRange, slugify } from "@/lib/format";

const done = { percent: 100, missing: [] };

describe("isVerifiedPerson", () => {
  it("needs a confirmed email and at least one proven skill", () => {
    expect(isVerifiedPerson(true, 2)).toBe(true);
    expect(isVerifiedPerson(true, 0)).toBe(false);
    expect(isVerifiedPerson(false, 6)).toBe(false);
  });
});

describe("profile completion", () => {
  it("is 0% with everything listed for a missing profile", () => {
    expect(seekerCompletion(null)).toEqual({
      percent: 0,
      missing: [
        "Headline",
        "Bio",
        "Skills",
        "Location",
        "Experience level",
        "Preferred roles",
      ],
    });
    expect(recruiterCompletion(null).percent).toBe(0);
  });

  it("counts an empty list as missing", () => {
    const completion = seekerCompletion({
      headline: "Frontend engineer who ships",
      bio: "Four years building React products.",
      skills: ["React"],
      location: "Bengaluru",
      experienceLevel: "2-5",
      preferredRoles: [],
    } as never);
    expect(completion).toEqual({ percent: 83, missing: ["Preferred roles"] });
  });
});

describe("seekerSteps", () => {
  const attempt = {
    challengeId: "c1",
    status: "evaluated",
    title: "Flaky checkout test",
    live: false,
    jobId: "j1",
    jobTitle: "Senior Frontend Engineer",
    jobSlug: "senior-frontend-engineer",
    jobStatus: "open",
  };
  const base = {
    attempts: [],
    appliedJobIds: [],
    pendingInvites: 0,
    completion: done,
    claims: [],
  };

  it("sends a seeker with nothing to do to the job board", () => {
    const steps = seekerSteps(base);
    expect(steps.map((step) => step.href)).toEqual(["/jobs"]);
  });

  it("puts an open round ahead of everything else", () => {
    const steps = seekerSteps({
      ...base,
      attempts: [attempt, { ...attempt, challengeId: "c2", status: "defending" }],
      pendingInvites: 2,
      completion: { percent: 50, missing: ["Bio"] },
    });
    expect(steps[0].href).toBe("/challenges/c2");
    expect(steps[1].title).toBe("Answer 2 interview invitations");
  });

  it("offers to apply once to a role already scored, never to one applied to", () => {
    const twice = [attempt, { ...attempt, challengeId: "c3" }];
    expect(seekerSteps({ ...base, attempts: twice }).map((step) => step.href)).toEqual([
      "/jobs/senior-frontend-engineer/apply",
    ]);
    expect(seekerSteps({ ...base, attempts: twice, appliedJobIds: ["j1"] })[0].href).toBe(
      "/jobs",
    );
  });

  it("leaves live rounds and closed roles out of the apply step", () => {
    const steps = seekerSteps({
      ...base,
      attempts: [
        { ...attempt, live: true },
        { ...attempt, jobId: "j2", jobStatus: "closed" },
      ],
    });
    expect(steps[0].href).toBe("/jobs");
  });

  it("never returns more than four steps", () => {
    const steps = seekerSteps({
      ...base,
      attempts: [1, 2, 3, 4, 5, 6].map((n) => ({
        ...attempt,
        challengeId: `c${n}`,
        status: "started",
      })),
    });
    expect(steps).toHaveLength(4);
  });
});

describe("recruiterSteps", () => {
  const role = {
    id: "r1",
    title: "Data Engineer",
    status: "open",
    applicants: 0,
    waiting: 0,
    invites: 0,
  };

  it("starts a company with no roles on its first posting", () => {
    const steps = recruiterSteps({
      roles: [],
      completion: { percent: 40, missing: ["Company size"] },
    });
    expect(steps.map((step) => step.href)).toEqual([
      "/recruiter/jobs/new",
      "/recruiter/settings",
    ]);
  });

  it("puts waiting applicants first", () => {
    const steps = recruiterSteps({
      roles: [role, { ...role, id: "r2", applicants: 3, waiting: 1 }],
      completion: done,
    });
    expect(steps[0]).toMatchObject({
      title: "Answer 1 applicant",
      href: "/recruiter/jobs/r2/applicants",
    });
  });

  it("suggests inviting talent before any invitation, sharing after", () => {
    expect(recruiterSteps({ roles: [role], completion: done })[0].href).toBe(
      "/recruiter/jobs/r1/matches",
    );
    expect(
      recruiterSteps({ roles: [{ ...role, invites: 1 }], completion: done })[0].href,
    ).toBe("/recruiter/jobs/r1");
  });

  it("asks for a draft to be published", () => {
    const steps = recruiterSteps({
      roles: [{ ...role, status: "draft" }],
      completion: done,
    });
    expect(steps.map((step) => step.title)).toEqual(["Publish Data Engineer"]);
  });

  it("points a caught-up company at the talent pool", () => {
    const steps = recruiterSteps({
      roles: [{ ...role, applicants: 2 }],
      completion: done,
    });
    expect(steps.map((step) => step.href)).toEqual(["/recruiter/talent"]);
  });
});

describe("formatting", () => {
  it("writes pay in lakhs", () => {
    expect(formatLakhs(3_200_000)).toBe("₹32L");
    expect(formatLakhs(2_450_000)).toBe("₹24.5L");
    expect(formatSalaryRange(2_000_000, 2_600_000)).toBe("₹20L – ₹26L");
  });

  it("switches from hours to days at two days", () => {
    expect(formatHours(null)).toBe("—");
    expect(formatHours(10.2)).toBe("10 h");
    expect(formatHours(47)).toBe("47 h");
    expect(formatHours(72)).toBe("3 d");
  });

  it("makes a handle-safe slug", () => {
    expect(slugify("  Senior Frontend Engineer, Payments! ")).toBe(
      "senior-frontend-engineer-payments",
    );
  });
});
