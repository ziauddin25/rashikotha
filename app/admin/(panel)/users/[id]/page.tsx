import { UserDetail } from "@/src/components/admin/user-detail";

export const instant = false;

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <UserDetail id={id} />;
}
