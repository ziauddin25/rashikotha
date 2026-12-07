import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdminPage } from "@/src/lib/admin/auth";
import { AdminShell } from "@/src/components/admin/admin-shell";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const user = await requireAdminPage();
  return <AdminShell user={user}>{children}</AdminShell>;
}
