import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminPageUser } from "@/src/lib/admin/auth";
import { AdminLoginForm } from "@/src/components/admin/login-form";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();
  const { user, isAdmin } = await getAdminPageUser();
  if (isAdmin) redirect("/admin");
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-2xl font-bold tracking-tight text-foreground">
            RashiKotha
          </p>
          <p className="text-sm text-muted-foreground">Admin Console</p>
        </div>
        {error === "forbidden" ? (
          <p className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-center text-sm font-medium text-destructive">
            This account is not authorized for admin access.
          </p>
        ) : null}
        {user && !isAdmin ? (
          <p className="mb-4 rounded-xl border border-border bg-card px-4 py-3 text-center text-sm text-muted-foreground">
            You are signed in as {user.email}, which is not the admin account.
          </p>
        ) : null}
        <AdminLoginForm />
      </div>
    </main>
  );
}
