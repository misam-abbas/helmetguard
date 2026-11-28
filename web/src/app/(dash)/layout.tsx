import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { requireStaff } from "@/lib/auth";
import { PRIVATE_PAGE } from "@/lib/site";
import { signOut } from "../login/actions";

// Everything behind sign-in stays out of search results.
export const metadata: Metadata = PRIVATE_PAGE;

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireStaff();
  return (
    <AppShell name={profile.full_name || profile.email || "Signed in"} role={profile.role} isAdmin={profile.role === "admin"} signOut={signOut}>
      {children}
    </AppShell>
  );
}
