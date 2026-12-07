import type { Prisma } from "@prisma/client";
import { db } from "@/src/lib/db";

export type AdminAuditStatus = "success" | "failure";

export async function logAdminAction(input: {
  adminId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  status?: AdminAuditStatus;
  metadata?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await db.adminAuditLog.create({
      data: {
        adminId: input.adminId,
        action: input.action,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        status: input.status ?? "success",
        metadata: input.metadata ?? undefined,
      },
    });
  } catch (error) {
    console.error("Failed to write admin audit log:", error);
  }
}
