import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import {
  getAuthenticatedUser,
  getSessionUser,
} from "@/src/lib/api/auth";
import { ApiError } from "@/src/lib/api/http";

export type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  locale: "bn" | "en" | "hi";
};

export function adminUserId(): string | null {
  const value = process.env.ADMIN_USER_ID?.trim();
  return value ? value : null;
}

function toAdminUser(user: {
  id: string;
  email: string;
  name: string | null;
  locale: "bn" | "en" | "hi";
}): AdminUser {
  return { id: user.id, email: user.email, name: user.name, locale: user.locale };
}

export async function requireAdminApi(
  request: NextRequest,
): Promise<AdminUser> {
  const user = await getAuthenticatedUser(request);
  const expected = adminUserId();
  if (!expected) {
    throw new ApiError(
      "Admin access is not configured.",
      "ADMIN_NOT_CONFIGURED",
      503,
    );
  }
  if (user.id !== expected) {
    throw new ApiError("Admin access is required.", "FORBIDDEN", 403);
  }
  return toAdminUser(user);
}

export async function getAdminPageUser(): Promise<{
  user: AdminUser | null;
  isAdmin: boolean;
}> {
  let user;
  try {
    user = await getSessionUser();
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.code === "UNAUTHORIZED" || error.status === 401)
    ) {
      return { user: null, isAdmin: false };
    }
    throw error;
  }
  if (!user) return { user: null, isAdmin: false };
  const expected = adminUserId();
  const isAdmin = Boolean(expected && user.id === expected);
  return { user: toAdminUser(user), isAdmin };
}

export async function requireAdminPage(): Promise<AdminUser> {
  const { user, isAdmin } = await getAdminPageUser();
  if (!user) redirect("/admin/login");
  if (!isAdmin) {
    redirect("/admin/login?error=forbidden");
  }
  return user;
}
