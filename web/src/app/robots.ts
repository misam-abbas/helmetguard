import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Search engines may read the public pages; everything behind sign-in and the email-link
// pages are off limits (they also say noindex themselves).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/about", "/login", "/privacy"],
      disallow: ["/api/", "/auth/", "/dashboard", "/violations", "/sessions", "/analytics", "/detect", "/settings", "/users", "/pending", "/verify", "/forgot-password", "/reset-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
