import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/seeker/",
        "/recruiter/",
        "/admin",
        "/dashboard",
        "/onboarding",
        "/api/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
