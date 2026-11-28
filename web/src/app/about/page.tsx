import { ArrowLeft, ArrowUpRight, Download, Shield } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { APK_NOTE, APK_URL } from "@/lib/app-download";
import { getCurrentUser } from "@/lib/auth";
import { publicPage, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { initials, linkLabel, TEAM } from "@/lib/team";

export const metadata: Metadata = publicPage(
  "/about",
  "About us",
  "Meet the HelmetGuard team, Misam Abbas, Syed Wasi Hyder Shah, Huzaifa Abbasi and Muhammad Noonari, and see how HelmetGuard spots motorcycle riders without helmets.",
);

const WHAT_IT_DOES = [
  "Finds motorcycles in live camera footage and recorded videos, then checks every rider's head for a helmet.",
  "Raises an alert only after a bare head is seen across several frames, with photos of the whole bike. Number plates are never read and faces are never recognised.",
  "Runs on an Android phone (Android 12 or newer) and in the browser with the same detection models, and every alert waits for a person to review it.",
  "Trained on road traffic from Pakistan, Myanmar and India, including street videos filmed in Karachi.",
];

// Lets search engines connect the team, its profiles and the app.
function structuredData(): string {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#team`,
        name: `The ${SITE_NAME} team`,
        url: `${SITE_URL}/about`,
        logo: `${SITE_URL}/icons/icon-512.png`,
        description: SITE_DESCRIPTION,
        member: TEAM.map((m) => ({
          "@type": "Person",
          name: m.name,
          ...(m.role ? { jobTitle: m.role } : {}),
          ...(m.links.length ? { sameAs: m.links } : {}),
        })),
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        operatingSystem: "Android 12 or newer",
        applicationCategory: "UtilitiesApplication",
        downloadUrl: APK_URL,
        author: { "@id": `${SITE_URL}/#team` },
        offers: { "@type": "Offer", price: "0", priceCurrency: "PKR" },
      },
    ],
  };
  // "<" escaped, so nothing in the data can end the script tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Open to everyone, like the privacy notice.
export default async function AboutPage() {
  const current = await getCurrentUser();

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData() }} />
      <Link href={current ? "/dashboard" : "/login"} className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {current ? "Back to the dashboard" : "Back to sign in"}
      </Link>

      <p className="flex items-center gap-2 text-sm font-semibold">
        <Shield className="size-5" aria-hidden /> {SITE_NAME}
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">About us</h1>
      <p className="mt-2 max-w-2xl text-ink-2">
        HelmetGuard is an academic project by a team of four. It uses AI to spot motorcycle riders without helmets, so road-safety checks can be made
        from a phone camera or a recorded video, with a person reviewing every alert.
      </p>

      <section aria-labelledby="team" className="mt-8">
        <h2 id="team" className="text-sm font-semibold">
          The team
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {TEAM.map((member) => (
            <li key={member.name} className="rounded-lg border border-line bg-surface p-4">
              <div className="flex items-center gap-3">
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-ink">
                  {initials(member.name)}
                </span>
                <div className="min-w-0">
                  <p className="font-medium">{member.name}</p>
                  {member.role && <p className="text-sm text-ink-2">{member.role}</p>}
                </div>
              </div>
              {member.links.length > 0 && (
                <ul aria-label={`${member.name} online`} className="mt-3 flex flex-wrap gap-2">
                  {member.links.map((url) => (
                    <li key={url}>
                      <a
                        href={url}
                        target="_blank"
                        rel="me noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
                      >
                        {linkLabel(url)} <ArrowUpRight className="size-3.5" aria-hidden />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="what" className="mt-8">
        <h2 id="what" className="text-sm font-semibold">
          What HelmetGuard does
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-2">
          {WHAT_IT_DOES.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="try" className="mt-8">
        <h2 id="try" className="text-sm font-semibold">
          Try it
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={APK_URL} className={buttonClass}>
            <Download className="size-4" aria-hidden /> Download the Android app
          </a>
          <Link href={current ? "/dashboard" : "/login"} className={secondaryButtonClass}>
            {current ? "Open the dashboard" : "Sign in to review alerts"}
          </Link>
        </div>
        <p className="mt-2 text-xs text-ink-3">{APK_NOTE}</p>
      </section>

      <p className="mt-8 text-xs text-ink-3">
        <Link href="/privacy" className="underline underline-offset-2">
          Privacy notice
        </Link>
      </p>
    </main>
  );
}
