import type { Metadata } from "next";

/** The site's public address: canonical links, the sitemap and link previews point here. */
export const SITE_URL = "https://helmetguard.vercel.app";
export const SITE_NAME = "HelmetGuard";
export const SITE_TITLE = "HelmetGuard: AI helmet detection for motorcycle riders";
export const SITE_DESCRIPTION =
  "HelmetGuard spots motorcycle riders without helmets in live camera footage and recorded videos, with an Android app that detects on the phone and a website where people review every alert.";

/**
 * Metadata for a page anyone can open: its own title and description, its canonical address,
 * and the link preview that chat apps and social sites show.
 */
export function publicPage(path: string, title: string, description: string): Metadata {
  const fullTitle = `${title} · ${SITE_NAME}`;
  // A page's own openGraph replaces the layout's whole, so the preview image from
  // app/opengraph-image.tsx is named again here.
  const image = { url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME}: AI that spots motorcycle riders without helmets` };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: path, title: fullTitle, description, images: [image] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
  };
}

/** Pages that only make sense signed in, or in the middle of an email link: kept out of search results. */
export const PRIVATE_PAGE: Metadata = { robots: { index: false, follow: false } };
