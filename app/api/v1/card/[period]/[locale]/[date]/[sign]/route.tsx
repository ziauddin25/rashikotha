import { ImageResponse } from "next/og";
import { zodiacSigns } from "@/src/constants/signs";
import { zodiacPaths } from "@/src/constants/zodiac-paths";
import { posterText } from "@/src/lib/horoscope/poster-text";
import { getHoroscopeData } from "@/src/lib/horoscope/service";
import { getDailyCardDesign } from "@/src/lib/daily-cards/design";
import type { AppLocale } from "@/src/lib/i18n-format";
import type { HoroscopePeriod } from "@/src/lib/horoscope/dates";

const periods = ["daily", "weekly", "monthly", "yearly"] as const;
const locales = ["bn", "en", "hi"] as const;

const cardCopy = {
  bn: {
    period: {
      daily: "আজকের রাশিফল",
      weekly: "সাপ্তাহিক রাশিফল",
      monthly: "মাসিক রাশিফল",
      yearly: "বার্ষিক রাশিফল",
    },
    reading: "রাশিফল",
    ratings: "ক্ষেত্রভিত্তিক রেটিং",
    relationship: "সম্পর্ক",
    career: "কর্মজীবন",
    money: "অর্থ",
    family: "পরিবার",
    advice: "পরামর্শ",
    caution: "সতর্কতা",
    lucky: "শুভ তথ্য",
    number: "শুভ সংখ্যা",
    color: "শুভ রং",
    direction: "শুভ দিক",
    gemstone: "রত্ন",
  },
  en: {
    period: {
      daily: "Daily Horoscope",
      weekly: "Weekly Horoscope",
      monthly: "Monthly Horoscope",
      yearly: "Yearly Horoscope",
    },
    reading: "Your horoscope",
    ratings: "Category ratings",
    relationship: "Relationship",
    career: "Career",
    money: "Money",
    family: "Family",
    advice: "Advice",
    caution: "Keep in mind",
    lucky: "Lucky details",
    number: "Lucky number",
    color: "Lucky color",
    direction: "Lucky direction",
    gemstone: "Gemstone",
  },
  hi: {
    period: {
      daily: "आज का राशिफल",
      weekly: "साप्ताहिक राशिफल",
      monthly: "मासिक राशिफल",
      yearly: "वार्षिक राशिफल",
    },
    reading: "आज का राशिफल",
    ratings: "क्षेत्र के अनुसार रेटिंग",
    relationship: "रिश्ते",
    career: "करियर",
    money: "धन",
    family: "परिवार",
    advice: "सलाह",
    caution: "ध्यान रखें",
    lucky: "शुभ जानकारी",
    number: "शुभ अंक",
    color: "शुभ रंग",
    direction: "शुभ दिशा",
    gemstone: "रत्न",
  },
} as const;

function rating(
  value: number,
  label: string,
  accent: string,
  line: string,
) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minWidth: 0,
        padding: "14px 12px",
        borderRight: `1px solid ${line}`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          color: accent,
          fontSize: 20,
          fontWeight: 700,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {posterText(label, {
          fontSize: 20,
          fontWeight: 700,
          color: accent,
          maxWidth: 180,
          lineHeight: 1.2,
        })}
      </div>
      <div
        aria-label={`${label}: ${value} / 5`}
        style={{
          display: "flex",
          alignItems: "center",
          marginTop: 6,
          gap: 5,
        }}
      >
        {Array.from({ length: 5 }, (_, index) => (
          <svg
            key={index}
            width="25"
            height="25"
            viewBox="0 0 24 24"
            fill={index < value ? accent : "none"}
            stroke={accent}
            strokeWidth="1.4"
          >
            <path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5Z" />
          </svg>
        ))}
      </div>
    </div>
  );
}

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
    !periods.includes(period as (typeof periods)[number]) ||
    !locales.includes(locale as (typeof locales)[number])
  ) {
    return new Response("Not found", { status: 404 });
  }

  const selectedPeriod = period as HoroscopePeriod;
  const selectedLocale = locale as AppLocale;
  const selector =
    selectedPeriod === "monthly"
      ? date.slice(0, 7)
      : selectedPeriod === "yearly"
        ? date.slice(0, 4)
        : date;
  const horoscope = await getHoroscopeData({
    locale: selectedLocale,
    period: selectedPeriod,
    slug,
    selector,
  });
  if (!horoscope) {
    return new Response("Horoscope card data is not available.", {
      status: 503,
    });
  }

  const copy = cardCopy[selectedLocale];
  const design = getDailyCardDesign(horoscope.startDate);
  const name = horoscope.sign.name;
  const adviceLength =
    horoscope.advice.join(" ").length + horoscope.caution.length;
  const height = Math.max(
    1680,
    Math.min(
      2400,
      1160 +
        Math.ceil(horoscope.reading.length / 70) * 38 +
        Math.ceil(adviceLength / 82) * 34,
    ),
  );
  const luckyFacts = [
    { label: copy.number, value: String(horoscope.luckyNumber) },
    {
      label: copy.color,
      value: horoscope.luckyColor,
      color: horoscope.luckyColorHex,
    },
    { label: copy.direction, value: horoscope.luckyDirection },
    { label: copy.gemstone, value: horoscope.sign.gem },
  ];

  const imageResponse = new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 58,
        color: design.body,
        backgroundColor: design.background,
        backgroundImage: `linear-gradient(160deg, ${design.background} 0%, ${design.backgroundEnd} 100%)`,
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 20,
          borderBottom: `1px solid ${design.line}`,
          color: design.muted,
          fontSize: 24,
          fontWeight: 700,
        }}
      >
        <span>rashikotha.com</span>
        <span>
          {posterText(horoscope.range.label, {
            fontSize: 24,
            fontWeight: 700,
            color: design.muted,
            maxWidth: 400,
            align: "right",
            lineHeight: 1.2,
          })}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: design.heroDirection,
          alignItems: "center",
          justifyContent:
            design.heroAlignment === "center" ? "center" : "space-between",
          gap: 30,
          marginTop: 28,
          padding: "36px 32px",
          borderRadius: 24,
          background: design.hero,
          textAlign: design.heroAlignment === "center" ? "center" : "left",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: design.heroAlignment,
            flex: design.heroDirection === "column" ? "0 0 auto" : 1,
            ...(design.heroDirection === "column" ? { width: "100%" } : {}),
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              color: design.heroAccent,
              fontSize: 23,
              fontWeight: 600,
              letterSpacing: 2,
            }}
          >
            {posterText(copy.period[selectedPeriod], {
              fontSize: 23,
              fontWeight: 600,
              color: design.heroAccent,
              maxWidth: 680,
              align:
                design.heroAlignment === "center"
                  ? "center"
                  : design.heroAlignment === "flex-end"
                    ? "right"
                    : "left",
              lineHeight: 1.2,
            })}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 8,
              fontSize: 78,
              fontWeight: 700,
              lineHeight: 1.15,
            }}
          >
            {posterText(name, {
              fontSize: 78,
              fontWeight: 700,
              color: design.heroText,
              maxWidth: 680,
              align:
                design.heroAlignment === "center"
                  ? "center"
                  : design.heroAlignment === "flex-end"
                    ? "right"
                    : "left",
              lineHeight: 1.15,
            })}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginTop: 8,
              color: design.heroMuted,
              fontSize: 24,
            }}
          >
            {posterText(`${horoscope.sign.nameEn} · ${horoscope.sign.dates}`, {
              fontSize: 24,
              color: design.heroMuted,
              maxWidth: 680,
              align:
                design.heroAlignment === "center"
                  ? "center"
                  : design.heroAlignment === "flex-end"
                    ? "right"
                    : "left",
              lineHeight: 1.2,
            })}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            width: 174,
            height: 174,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 999,
            border: `2px solid ${design.accent}`,
            background: design.symbolFill,
            color: design.heroSymbol,
          }}
        >
          <svg
            width="116"
            height="116"
            viewBox="0 0 100 100"
            fill="none"
            stroke={design.heroSymbol}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={zodiacPaths[sign.slug]} />
          </svg>
        </div>
      </div>

      <div
        style={{
          height: 5,
          marginTop: 24,
          background: design.accent,
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          marginTop: 25,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            color: design.accent,
            fontSize: 26,
            fontWeight: 700,
          }}
        >
          {posterText(copy.reading, {
            fontSize: 26,
            fontWeight: 700,
            color: design.accent,
            maxWidth: 964,
            lineHeight: 1.2,
          })}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 25,
            lineHeight: 1.55,
            color: design.body,
          }}
        >
          {posterText(horoscope.reading, {
            fontSize: 25,
            color: design.body,
            maxWidth: 964,
            lineHeight: 1.55,
          })}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", marginTop: 24 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginBottom: 10,
            color: design.accent,
            fontSize: 23,
            fontWeight: 700,
          }}
        >
          {posterText(copy.ratings, {
            fontSize: 23,
            fontWeight: 700,
            color: design.accent,
            maxWidth: 964,
            lineHeight: 1.2,
          })}
        </div>
        <div
          style={{
            display: "flex",
            borderTop: `1px solid ${design.line}`,
            borderBottom: `1px solid ${design.line}`,
          }}
        >
          {rating(
            horoscope.ratings.love,
            copy.relationship,
            design.accent,
            design.line,
          )}
          {rating(
            horoscope.ratings.career,
            copy.career,
            design.accent,
            design.line,
          )}
          {rating(
            horoscope.ratings.money,
            copy.money,
            design.accent,
            design.line,
          )}
          {rating(
            horoscope.ratings.family,
            copy.family,
            design.accent,
            design.line,
          )}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 15,
          marginTop: 22,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              color: design.accent,
              fontSize: 23,
              fontWeight: 700,
            }}
          >
            {posterText(copy.advice, {
              fontSize: 23,
              fontWeight: 700,
              color: design.accent,
              maxWidth: 964,
              lineHeight: 1.2,
            })}
          </div>
          {horoscope.advice.map((item, index) => (
            <div
              key={`${index}-${item}`}
              style={{
                display: "flex",
                gap: 12,
                color: design.body,
                fontSize: 22,
                lineHeight: 1.4,
              }}
            >
              <span style={{ color: design.accent }}>-</span>
              <span>
                {posterText(item, {
                  fontSize: 22,
                  color: design.body,
                  maxWidth: 918,
                  lineHeight: 1.4,
                })}
              </span>
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 5,
            padding: "14px 18px",
            borderRadius: 14,
            border: `1px solid ${design.cautionBorder}`,
            background: design.surface,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              color: design.accent,
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            {posterText(copy.caution, {
              fontSize: 22,
              fontWeight: 700,
              color: design.accent,
              maxWidth: 928,
              lineHeight: 1.2,
            })}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              color: design.body,
              fontSize: 21,
              lineHeight: 1.4,
            }}
          >
            {posterText(horoscope.caution, {
              fontSize: 21,
              color: design.body,
              maxWidth: 928,
              lineHeight: 1.4,
            })}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: "auto",
          paddingTop: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginBottom: 12,
            color: design.accent,
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          {posterText(copy.lucky, {
            fontSize: 22,
            fontWeight: 700,
            color: design.accent,
            maxWidth: 964,
            lineHeight: 1.2,
          })}
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {luckyFacts.map((fact) => (
            <div
              key={fact.label}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                minWidth: 0,
                gap: 5,
                padding: "12px 14px",
                borderTop: `1px solid ${design.accent}`,
                background: design.surface,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  color: design.muted,
                  fontSize: 17,
                }}
              >
                {posterText(fact.label, {
                  fontSize: 17,
                  color: design.muted,
                  maxWidth: 185,
                  lineHeight: 1.2,
                })}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: design.body,
                  fontSize: 20,
                  fontWeight: 700,
                }}
              >
                {"color" in fact ? (
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 999,
                      background: fact.color,
                    }}
                  />
                ) : null}
                <span>
                  {posterText(fact.value, {
                    fontSize: 20,
                    fontWeight: 700,
                    color: design.body,
                    maxWidth: 150,
                    lineHeight: 1.2,
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 18,
            color: design.muted,
            fontSize: 16,
            textAlign: "center",
          }}
        >
          RASHIKOTHA · {horoscope.sign.nameEn}
        </div>
      </div>
    </div>,
    {
      width: 1080,
      height,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
  try {
    const image = await imageResponse.arrayBuffer();
    return new Response(image, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("Could not render horoscope share card.", error);
    return new Response("Could not render horoscope share card.", {
      status: 500,
    });
  }
}
