/** The people behind HelmetGuard, for the About page. Links are their own public profiles. */
export type TeamMember = { name: string; role?: string; links: string[] };

export const TEAM: TeamMember[] = [
  { name: "Misam Abbas", links: ["https://github.com/misam-abbas"] },
  { name: "Syed Wasi Hyder Shah", links: [] },
  { name: "Huzaifa Abbasi", links: [] },
  { name: "Muhammad Noonari", links: [] },
];

const SITES: [RegExp, string][] = [
  [/(^|\.)github\.com$/, "GitHub"],
  [/(^|\.)linkedin\.com$/, "LinkedIn"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(facebook|fb)\.com$/, "Facebook"],
  [/(^|\.)(x|twitter)\.com$/, "X"],
  [/(^|\.)youtube\.com$/, "YouTube"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
];

/** "GitHub" for a github.com profile, otherwise the address without "www.". */
export function linkLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return SITES.find(([pattern]) => pattern.test(host))?.[1] ?? host;
  } catch {
    return url;
  }
}

/** "MA" for Misam Abbas: the first letters of the first and last names. */
export function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
