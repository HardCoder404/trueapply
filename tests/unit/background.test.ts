import { describe, expect, it } from "vitest";

import type { ExperienceEntry } from "@/db/schema";
import { seekerCompletion } from "@/features/auth/profile-completion";
import {
  currentJob,
  educationSchema,
  experienceSchema,
  formatRange,
  formatSpan,
  monthsBetween,
  newestFirst,
  projectSchema,
  totalExperienceMonths,
} from "@/features/settings/background";

const now = new Date(2026, 11, 6);

function job(start: string, end: string | null, company = "Acme"): ExperienceEntry {
  return {
    id: `${company}-${start}`,
    title: "Engineer",
    company,
    type: "full_time",
    location: null,
    workplace: null,
    start,
    end,
    description: null,
    skills: [],
  };
}

describe("durations", () => {
  it("counts both ends of a role, like LinkedIn", () => {
    expect(formatSpan(monthsBetween("2024-06", "2025-07"))).toBe("1 yr 2 mos");
    expect(formatSpan(monthsBetween("2025-08", "2026-01"))).toBe("6 mos");
    expect(formatSpan(monthsBetween("2026-02", null, now))).toBe("11 mos");
    expect(formatSpan(12)).toBe("1 yr");
  });

  it("counts overlapping roles once", () => {
    const total = totalExperienceMonths(
      [
        job("2024-01", "2024-12"),
        job("2024-06", "2025-03", "Side"),
        job("2026-01", "2026-02"),
      ],
      now,
    );
    expect(total).toBe(15 + 2);
  });

  it("formats ranges", () => {
    expect(formatRange("2024-06", "2025-07")).toBe("Jun 2024 - Jul 2025");
    expect(formatRange("2026-02", null)).toBe("Feb 2026 - Present");
    expect(formatRange(null, null)).toBeNull();
  });
});

describe("ordering", () => {
  it("puts the current role first, then the newest", () => {
    const list = [
      job("2023-11", "2024-01", "Xipper"),
      job("2026-02", null, "Quess"),
      job("2024-06", "2025-07", "DevTown"),
    ];
    expect(newestFirst(list).map((entry) => entry.company)).toEqual([
      "Quess",
      "DevTown",
      "Xipper",
    ]);
    expect(currentJob(list)?.company).toBe("Quess");
  });
});

describe("experience form", () => {
  const base = {
    title: "SDE I",
    company: "DevTown",
    type: "full_time",
    location: "",
    workplace: "",
    start: "2024-06",
    end: "",
    description: "",
    skills: "React, Node.js, React",
  };

  it("needs an end unless the role is current", () => {
    expect(experienceSchema.safeParse(base).success).toBe(false);
    const current = experienceSchema.parse({ ...base, current: "on", end: "2025-01" });
    expect(current.end).toBeNull();
    expect(current.skills).toEqual(["React", "Node.js"]);
  });

  it("rejects an end before the start", () => {
    const result = experienceSchema.safeParse({ ...base, end: "2023-01" });
    expect(result.success).toBe(false);
  });
});

describe("project form", () => {
  it("treats a start with no end as a one-month project unless ongoing", () => {
    const fields = {
      name: "Agent Studio",
      start: "2026-10",
      end: "",
      description: "",
      url: "",
      repoUrl: "",
      skills: "",
    };
    expect(projectSchema.parse(fields).end).toBe("2026-10");
    expect(projectSchema.parse({ ...fields, current: "on" }).end).toBeNull();
  });

  it("wants full links", () => {
    const result = projectSchema.safeParse({
      name: "X",
      start: "",
      end: "",
      description: "",
      url: "agent.app",
      repoUrl: "",
      skills: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("completion", () => {
  it("needs education but not experience or projects", () => {
    const filled = {
      headline: "h",
      currentPosition: "c",
      bio: "b",
      skills: ["React"],
      location: "l",
      experienceLevel: "mid" as const,
      noticePeriod: "30-days" as const,
      workMode: "hybrid" as const,
      preferredRoles: ["r"],
      phone: "+91 90000 00000",
    };
    expect(seekerCompletion({ ...filled, education: [] }).missing).toEqual(["Education"]);
    expect(
      seekerCompletion({
        ...filled,
        education: [
          {
            id: "e",
            school: "S",
            degree: "D",
            field: null,
            start: null,
            end: null,
            grade: null,
            description: null,
          },
        ],
      }).percent,
    ).toBe(100);
  });
});

describe("organisation website", () => {
  const school = {
    school: "Galgotias University",
    degree: "BTech",
    field: "",
    start: "",
    end: "",
    grade: "",
    description: "",
  };

  it("keeps a picked website and drops an empty one", () => {
    expect(
      educationSchema.parse({ ...school, domain: "GalgotiasUniversity.edu.in" }).domain,
    ).toBe("galgotiasuniversity.edu.in");
    expect(educationSchema.parse({ ...school, domain: "" }).domain).toBeNull();
    expect(educationSchema.parse(school).domain).toBeNull();
  });

  it("refuses anything that is not a bare host name", () => {
    for (const domain of ["../etc", "https://du.ac.in", "du", "a b.com"])
      expect(educationSchema.safeParse({ ...school, domain }).success).toBe(false);
  });
});
