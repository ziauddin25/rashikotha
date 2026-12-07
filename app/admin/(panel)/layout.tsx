import type { Metadata } from "next";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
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
  const t = await getTranslations({ locale: "en", namespace: "adminCards" });
  return (
    <AdminShell user={user} cardsLabel={t("navLabel")}>
      {children}
    </AdminShell>
  );
}
