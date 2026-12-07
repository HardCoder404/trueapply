import { describe, expect, it } from "vitest";

import { recruiterOnboardingSchema } from "@/features/auth/schemas";
import { bareDomain, mayJoinTeam } from "@/features/companies/team";

describe("bareDomain", () => {
  it("strips what people paste around a domain", () => {
    expect(bareDomain(" https://www.Quess.com/careers ")).toBe("quess.com");
    expect(bareDomain("www.acme.io")).toBe("acme.io");
    expect(bareDomain("acme.io")).toBe("acme.io");
  });
});

describe("mayJoinTeam", () => {
  it("lets in someone on the company's own domain", () => {
    expect(mayJoinTeam("riya@quess.com", "quess.com")).toBe(true);
    expect(mayJoinTeam("Riya@Quess.com", "quess.com")).toBe(true);
  });

  it("keeps out other domains, free mail and companies without one", () => {
    expect(mayJoinTeam("riya@other.com", "quess.com")).toBe(false);
    expect(mayJoinTeam("riya@gmail.com", "gmail.com")).toBe(false);
    expect(mayJoinTeam("riya@quess.com", null)).toBe(false);
    expect(mayJoinTeam("no-at-sign", "quess.com")).toBe(false);
  });
});

describe("recruiterOnboardingSchema", () => {
  const filled = {
    role: "recruiter",
    name: "Riya Sen",
    jobTitle: "Talent lead",
    companyName: "Quess Corp",
    companyDomain: "https://www.quess.com",
    headquarters: "Bengaluru, India",
    kind: "services",
    companySize: "1000+",
    industry: "Consulting",
    linkedinUrl: "",
    tagline: "",
  };

  it("accepts a filled form and stores a bare domain", () => {
    const parsed = recruiterOnboardingSchema.safeParse(filled);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.companyDomain).toBe("quess.com");
  });

  it("asks for the role, headquarters and kind of company", () => {
    const parsed = recruiterOnboardingSchema.safeParse({
      ...filled,
      jobTitle: "",
      headquarters: "",
      kind: undefined,
    });
    expect(parsed.success).toBe(false);
    const fields = parsed.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["jobTitle", "headquarters", "kind"]));
  });

  it("takes only a LinkedIn link for LinkedIn", () => {
    expect(
      recruiterOnboardingSchema.safeParse({ ...filled, linkedinUrl: "https://x.com/quess" })
        .success,
    ).toBe(false);
  });
});
