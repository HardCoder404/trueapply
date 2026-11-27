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
  };

  it("trims text and turns an empty optional field into null", () => {
    expect(seekerProfileSchema.parse(form)).toMatchObject({
      name: "Test Seeker",
      headline: null,
      bio: null,
      location: "Bengaluru",
      resumeUrl: null,
    });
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
