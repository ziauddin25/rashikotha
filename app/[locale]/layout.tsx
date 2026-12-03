import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Header } from "@/src/components/layout/header";
import { Footer } from "@/src/components/layout/footer";
import { PwaRuntime } from "@/src/components/common/pwa-runtime";
import { routing } from "@/src/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "bn" | "en" | "hi")) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <div className="min-h-full">
        <Header locale={locale as "bn" | "en" | "hi"} />
        <PwaRuntime />
        <main className="min-h-[calc(100vh-8rem)]">{children}</main>
        <Footer locale={locale as "bn" | "en" | "hi"} />
      </div>
    </NextIntlClientProvider>
  );
}
