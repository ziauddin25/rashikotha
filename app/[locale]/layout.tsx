import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { cacheLife } from "next/cache";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import {
  Hind_Siliguri,
  Inter,
  Noto_Sans_Devanagari,
  Playfair_Display,
} from "next/font/google";
import { Header } from "@/src/components/layout/header";
import { Footer } from "@/src/components/layout/footer";
import { PwaRuntime } from "@/src/components/common/pwa-runtime";
import { ThemeProvider } from "@/src/components/common/theme-provider";
import { LocaleDocument } from "@/src/components/common/locale-document";
import { routing } from "@/src/i18n/routing";
import "../globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bn",
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hi",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-en",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-accent",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: {
    default: "রাশিকথা",
    template: "%s | রাশিকথা",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      {
        url: "/logo-img/rashikothapr-icon.png",
        type: "image/png",
        sizes: "512x512",
      },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    siteName: "Rashikotha",
    type: "website",
    images: [
      {
        url: "/logo-img/rashikothapr-icon.png",
        width: 512,
        height: 512,
        alt: "Rashikotha",
      },
    ],
  },
  twitter: {
    card: "summary",
    images: ["/logo-img/rashikothapr-icon.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF8F4" },
    { media: "(prefers-color-scheme: dark)", color: "#0F0B1E" },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

async function getCopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "bn" | "en" | "hi")) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const year = await getCopyrightYear();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${hindSiliguri.variable} ${notoSansDevanagari.variable} ${inter.variable} ${playfair.variable}`}
    >
      <body>
        <ThemeProvider>
          <NextIntlClientProvider messages={messages}>
            <div className="min-h-full">
              <Header locale={locale as "bn" | "en" | "hi"} />
              <PwaRuntime />
              <main className="min-h-[calc(100vh-8rem)]">{children}</main>
              <Footer locale={locale as "bn" | "en" | "hi"} year={year} />
            </div>
          </NextIntlClientProvider>
        </ThemeProvider>
        <LocaleDocument />
      </body>
    </html>
  );
}
