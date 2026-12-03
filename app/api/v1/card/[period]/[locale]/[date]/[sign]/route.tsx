import { ImageResponse } from "next/og";
import { zodiacSigns } from "@/src/constants/signs";

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      period: string;
      locale: string;
      date: string;
      sign: string;
    }>;
  },
) {
  const { period, locale, date, sign: slug } = await params;
  const sign = zodiacSigns.find((item) => item.slug === slug);
  if (
    !sign ||
    !["daily", "weekly", "monthly", "yearly"].includes(period) ||
    !["bn", "en", "hi"].includes(locale)
  ) {
    return new Response("Not found", { status: 404 });
  }
  const name = locale === "bn" ? sign.bn : locale === "hi" ? sign.hi : sign.en;
  const periodName = (
    {
      bn: {
        daily: "আজকের রাশিফল",
        weekly: "সাপ্তাহিক রাশিফল",
        monthly: "মাসিক রাশিফল",
        yearly: "বার্ষিক রাশিফল",
      },
      en: {
        daily: "Daily Horoscope",
        weekly: "Weekly Horoscope",
        monthly: "Monthly Horoscope",
        yearly: "Yearly Horoscope",
      },
      hi: {
        daily: "आज का राशिफल",
        weekly: "साप्ताहिक राशिफल",
        monthly: "मासिक राशिफल",
        yearly: "वार्षिक राशिफल",
      },
    } as const
  )[locale as "bn" | "en" | "hi"][
    period as "daily" | "weekly" | "monthly" | "yearly"
  ];
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 88,
        color: "#fff",
        background:
          "linear-gradient(145deg,#21133f 0%,#503b83 58%,#b08d57 160%)",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 30,
          color: "#ead6a5",
          letterSpacing: 5,
        }}
      >
        RASHIKOTHA
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 30,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 280,
            height: 280,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            border: "2px solid rgba(234,214,165,.6)",
            background: "rgba(255,255,255,.08)",
            fontSize: 142,
          }}
        >
          {sign.symbol}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 74,
            fontWeight: 700,
            textAlign: "center",
          }}
        >
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 36, color: "#ead6a5" }}>
          {periodName}
        </div>
        <div style={{ display: "flex", fontSize: 25, opacity: 0.85 }}>
          {date}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          fontSize: 26,
          opacity: 0.85,
        }}
      >
        rashikotha.com
      </div>
    </div>,
    {
      width: 1080,
      height: 1350,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}
