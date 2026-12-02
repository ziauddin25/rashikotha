import { getTranslations } from "next-intl/server";
import { Link } from "@/src/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-6xl place-items-center px-4 text-center">
      <div>
        <p className="text-display font-bold text-primary">404</p>
        <h1 className="mt-3 text-h1 font-bold">{t("title")}</h1>
        <p className="mt-3 text-body text-muted-foreground">{t("body")}</p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-button font-semibold text-primary-foreground"
        >
          {t("back")}
        </Link>
      </div>
    </div>
  );
}
