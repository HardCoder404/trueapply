import { describe, expect, it } from "vitest";

import { wantsEmail } from "@/features/settings/notifications";
import { profileLinks, siteName } from "@/features/settings/links";
import { seekerProfileSchema } from "@/features/settings/schemas";
import { isFullPhone, phoneDigits } from "@/lib/phone";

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
    xUrl: "",
    links: [] as { label: string; url: string }[],
    currentCtc: "",
    expectedCtc: "",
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
      currentCtc: null,
      expectedCtc: null,
      links: [],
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

  it("needs the country code on every number, since a code is texted to it", () => {
    const parsed = seekerProfileSchema.safeParse({ ...form, phone: "98765 43210" });
    expect(parsed.error?.issues[0].path).toEqual(["phone"]);
    expect(parsed.error?.issues[0].message).toMatch(/country code/);
    expect(seekerProfileSchema.parse({ ...form, phone: "+1 (415) 555-0100" }).phone).toBe(
      "+1 (415) 555-0100",
    );
  });

  it("reads a typed number as the plus and digits Clerk keeps", () => {
    expect(phoneDigits("+91 98765-43210")).toBe("+919876543210");
    expect(isFullPhone("+91 98765 43210")).toBe(true);
    expect(isFullPhone("98765 43210")).toBe(false);
    expect(isFullPhone("+91 987")).toBe(false);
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

  it("takes CTC in lakhs a year and keeps it in rupees", () => {
    const parsed = seekerProfileSchema.parse({
      ...form,
      currentCtc: "8.75",
      expectedCtc: "12",
    });
    expect(parsed.currentCtc).toBe(875_000);
    expect(parsed.expectedCtc).toBe(1_200_000);
    for (const ctc of ["0", "0.05", "501", "8.755", "ten"])
      expect(seekerProfileSchema.safeParse({ ...form, expectedCtc: ctc }).success).toBe(
        false,
      );
  });

  it("takes an X link from x.com or twitter.com only", () => {
    for (const url of ["https://x.com/someone", "https://twitter.com/someone"])
      expect(seekerProfileSchema.parse({ ...form, xUrl: url }).xUrl).toBe(url);
    expect(
      seekerProfileSchema.safeParse({ ...form, xUrl: "https://example.com/someone" })
        .error?.issues[0].message,
    ).toBe("Use an x.com or twitter.com link");
  });

  it("takes up to six named extra links", () => {
    const link = { label: " LeetCode ", url: "https://leetcode.com/u/someone" };
    expect(seekerProfileSchema.parse({ ...form, links: [link] }).links).toEqual([
      { label: "LeetCode", url: link.url },
    ]);
    expect(
      seekerProfileSchema.safeParse({ ...form, links: Array(7).fill(link) }).success,
    ).toBe(false);
    for (const bad of [
      { label: "", url: link.url },
      { label: "Blog", url: "blog.example.com" },
    ])
      expect(seekerProfileSchema.safeParse({ ...form, links: [bad] }).success).toBe(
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

describe("profile links", () => {
  it("names a known site from its address, subdomains too", () => {
    expect(siteName("https://leetcode.com/u/someone")).toBe("LeetCode");
    expect(siteName("https://someone.medium.com/post")).toBe("Medium");
    expect(siteName("https://example.com")).toBeNull();
    expect(siteName("not a link")).toBeNull();
  });

  it("lists the fixed links first, then the added ones, skipping empty ones", () => {
    expect(
      profileLinks({
        websiteUrl: null,
        githubUrl: "https://github.com/someone",
        linkedinUrl: null,
        xUrl: "https://x.com/someone",
        links: [{ label: "Blog", url: "https://blog.example.com" }],
      }).map((link) => link.label),
    ).toEqual(["GitHub", "X", "Blog"]);
    expect(profileLinks(null)).toEqual([]);
  });
});
