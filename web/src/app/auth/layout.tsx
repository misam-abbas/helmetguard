import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/site";

// Email-link landing pages: never shown in search results.
export const metadata: Metadata = PRIVATE_PAGE;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
