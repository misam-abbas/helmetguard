import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The pages anyone can open. The rest of the site is behind sign-in.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${SITE_URL}/about`, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/login`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/privacy`, lastModified, changeFrequency: "yearly", priority: 0.5 },
  ];
}
