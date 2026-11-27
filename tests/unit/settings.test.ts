import { describe, expect, it } from "vitest";

import { wantsEmail } from "@/features/settings/notifications";
import { seekerProfileSchema } from "@/features/settings/schemas";

describe("wantsEmail", () => {
  it("sends everything to someone who never saved a choice", () => {
    expect(wantsEmail(null, "updates")).toBe(true);
    expect(wantsEmail(undefined, "invites")).toBe(true);
  });

  it("reads each kind of email from its own switch", () => {
    const noUpdates = { emailUpdates: false, emailInvites: true };
    expect(wantsEmail(noUpdates, "updates")).toBe(false);
    expect(wantsEmail(noUpdates, "invites")).toBe(true);

    const noInvites = { emailUpdates: true, emailInvites: false };
    expect(wantsEmail(noInvites, "updates")).toBe(true);
    expect(wantsEmail(noInvites, "invites")).toBe(false);
  });
});

describe("seekerProfileSchema", () => {
  const form = {
    name: "  Test Seeker ",
    headline: "",
    bio: "",
    skills: ["React"],
    location: " Bengaluru ",
    experienceLevel: "mid",
    preferredRoles: [],
    resumeUrl: "",
    currentPosition: "",
    noticePeriod: "",
    workMode: "",
    websiteUrl: "",
    githubUrl: "",
    linkedinUrl: "",
    phone: "",
    whatsapp: false,
    shareEmail: false,
    expectedLakhs: "",
  };

  it("trims text and turns an empty optional field into null", () => {
    expect(seekerProfileSchema.parse(form)).toMatchObject({
      name: "Test Seeker",
      headline: null,
      bio: null,
      location: "Bengaluru",
      resumeUrl: null,
      noticePeriod: null,
      phone: null,
      expectedLakhs: null,
    });
  });

  it("checks a phone number by its digits and keeps it as typed", () => {
    expect(
      seekerProfileSchema.parse({ ...form, phone: " +91  98765-43210 " }).phone,
    ).toBe("+91 98765-43210");
    expect(seekerProfileSchema.safeParse({ ...form, phone: "12345" }).success).toBe(
      false,
    );
    expect(seekerProfileSchema.safeParse({ ...form, phone: "call me" }).success).toBe(
      false,
    );
  });

  it("needs a phone number before WhatsApp can be switched on", () => {
    const parsed = seekerProfileSchema.safeParse({ ...form, whatsapp: true });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0].path).toEqual(["whatsapp"]);
    expect(
      seekerProfileSchema.parse({ ...form, whatsapp: true, phone: "+91 98765 43210" })
        .whatsapp,
    ).toBe(true);
  });

  it("needs the country code on the number before WhatsApp can be switched on", () => {
    const local = { ...form, phone: "98765 43210" };
    expect(seekerProfileSchema.safeParse(local).success).toBe(true);
    const parsed = seekerProfileSchema.safeParse({ ...local, whatsapp: true });
    expect(parsed.error?.issues[0].message).toMatch(/country code/);
  });

  it("keeps the GitHub and LinkedIn fields to their own sites", () => {
    const github = "https://github.com/prince";
    expect(seekerProfileSchema.parse({ ...form, githubUrl: github }).githubUrl).toBe(
      github,
    );
    expect(
      seekerProfileSchema.safeParse({ ...form, githubUrl: "https://gitlab.com/prince" })
        .success,
    ).toBe(false);
    expect(
      seekerProfileSchema.parse({
        ...form,
        linkedinUrl: "https://www.linkedin.com/in/prince",
      }).linkedinUrl,
    ).toBe("https://www.linkedin.com/in/prince");
  });

  it("takes expected pay in whole lakhs", () => {
    expect(
      seekerProfileSchema.parse({ ...form, expectedLakhs: "12" }).expectedLakhs,
    ).toBe(12);
    for (const pay of ["12.5", "0", "501", "ten"])
      expect(seekerProfileSchema.safeParse({ ...form, expectedLakhs: pay }).success).toBe(
        false,
      );
  });

  it("takes a notice period from the list or none", () => {
    expect(
      seekerProfileSchema.parse({ ...form, noticePeriod: "30-days" }).noticePeriod,
    ).toBe("30-days");
    expect(seekerProfileSchema.safeParse({ ...form, noticePeriod: "soon" }).success).toBe(
      false,
    );
  });

  it("leaves visibility out: that is saved from settings, not with the profile", () => {
    const parsed = seekerProfileSchema.parse({ ...form, discoverable: false });
    expect(parsed).not.toHaveProperty("discoverable");
  });

  it("takes a full link for the resume and nothing else", () => {
    const withLink = { ...form, resumeUrl: "https://example.com/cv.pdf" };
    expect(seekerProfileSchema.parse(withLink).resumeUrl).toBe(
      "https://example.com/cv.pdf",
    );
    expect(seekerProfileSchema.safeParse({ ...form, resumeUrl: "my cv" }).success).toBe(
      false,
    );
    expect(
      seekerProfileSchema.safeParse({ ...form, resumeUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);
  });

  it("stops at five preferred roles", () => {
    const roles = ["a", "b", "c", "d", "e", "f"].map((letter) => `Role ${letter}`);
    expect(
      seekerProfileSchema.safeParse({ ...form, preferredRoles: roles }).success,
    ).toBe(false);
  });
});
