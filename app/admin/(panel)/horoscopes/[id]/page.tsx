import { HoroscopeEditor } from "@/src/components/admin/horoscope-editor";

export const instant = false;

export default async function AdminHoroscopeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <HoroscopeEditor id={id} />;
}
