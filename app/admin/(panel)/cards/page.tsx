import { Download } from "lucide-react";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { AdminCard, PageHeader } from "@/src/components/admin/primitives";
import { getDhakaDate } from "@/src/lib/i18n-format";

export const instant = false;

export default async function AdminCardsPage() {
  await connection();
  const t = await getTranslations({ locale: "en", namespace: "adminCards" });
  const date = getDhakaDate();

  return (
    <div>
      <PageHeader title={t("title")} description={t("description")} />
      <AdminCard className="max-w-2xl">
        <p className="text-sm text-muted-foreground">
          {t("downloadDescription")}
        </p>
        <p className="mt-2 text-sm font-medium text-foreground">
          {t("archiveContents")}
        </p>
        <form
          action="/api/admin/cards/download"
          method="get"
          className="mt-5 flex flex-wrap items-end gap-3"
        >
          <div className="grid gap-1.5">
            <label
              htmlFor="card-date"
              className="text-sm font-medium text-foreground"
            >
              {t("dateLabel")}
            </label>
            <input
              id="card-date"
              name="date"
              type="date"
              required
              defaultValue={date}
              className="min-h-11 rounded-xl border border-border bg-card px-3 text-sm text-foreground"
            />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Download size={17} aria-hidden />
            {t("downloadButton")}
          </button>
        </form>
      </AdminCard>
    </div>
  );
}
