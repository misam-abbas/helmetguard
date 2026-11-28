import type { Metadata, Viewport } from "next";
import { EmailLinkForwarder } from "@/components/EmailLinkForwarder";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

// Defaults for every page. Public pages (About, Sign in, Privacy) set their own title, description
// and canonical address with publicPage(); signed-in and email-link pages opt out of search with
// PRIVATE_PAGE. The icons, the link preview image, robots.txt, the sitemap and the web app
// manifest come from the files of those names in this folder.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: ["helmet detection", "motorcycle helmet", "no helmet detection", "road safety", "AI", "YOLO", "Android app", "Pakistan", "Karachi"],
  authors: [{ name: "Misam Abbas" }, { name: "Syed Wasi Hyder Shah" }, { name: "Huzaifa Abbasi" }, { name: "Muhammad Noonari" }],
  creator: "The HelmetGuard team",
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: "/", title: SITE_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
  formatDetection: { email: false, telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f3ef" },
    { media: "(prefers-color-scheme: dark)", color: "#121211" },
  ],
};

// Runs before first paint so a saved dark theme never flashes light.
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <EmailLinkForwarder />
        {children}
      </body>
    </html>
  );
}
