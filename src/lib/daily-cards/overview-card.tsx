import { ImageResponse } from "next/og";
import messages from "@/messages/bn.json";
import { zodiacSigns } from "@/src/constants/signs";
import { zodiacPaths } from "@/src/constants/zodiac-paths";
import { getDailyCardDesign } from "@/src/lib/daily-cards/design";
import { formatDate } from "@/src/lib/i18n-format";
import { posterText } from "@/src/lib/horoscope/poster-text";
import { ApiError } from "@/src/lib/api/http";

export async function renderOverviewCardImage(
  date: string,
): Promise<ArrayBuffer> {
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new ApiError("Invalid date.", "VALIDATION_ERROR", 400);
  }

  const design = getDailyCardDesign(date);
  const dateLabel = formatDate(parsedDate, "bn", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const copy = messages.home;

  const imageResponse = new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 58,
        backgroundColor: design.background,
        backgroundImage: `linear-gradient(160deg, ${design.background} 0%, ${design.backgroundEnd} 100%)`,
        color: design.body,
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
          {posterText(dateLabel, {
            fontSize: 24,
            fontWeight: 700,
            color: design.muted,
            maxWidth: 430,
            align: "right",
            lineHeight: 1.2,
          })}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginTop: 32,
        }}
      >
        {posterText(copy.todaySigns, {
          fontSize: 80,
          fontWeight: 700,
          color: design.heroText,
          maxWidth: 920,
          align: "center",
          lineHeight: 1.2,
        })}
        <div style={{ display: "flex", marginTop: 10 }}>
          {posterText(copy.bannerPrompt, {
            fontSize: 30,
            color: design.heroMuted,
            maxWidth: 920,
            align: "center",
            lineHeight: 1.3,
          })}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 10,
          marginTop: 36,
        }}
      >
        {zodiacSigns.map((sign) => (
          <div
            key={sign.slug}
            style={{
              width: 150,
              height: 190,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
              borderRadius: 22,
              border: `1px solid ${design.line}`,
              background: design.hero,
            }}
          >
            <div
              style={{
                display: "flex",
                width: 90,
                height: 90,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 999,
                border: `1px solid ${design.accent}`,
                background: design.symbolFill,
              }}
            >
              <svg
                width="64"
                height="64"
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
            {posterText(sign.bn, {
              fontSize: 28,
              fontWeight: 700,
              color: design.heroText,
              maxWidth: 130,
              align: "center",
            })}
          </div>
        ))}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginTop: "auto",
          paddingTop: 22,
          borderTop: `1px solid ${design.line}`,
          color: design.accent,
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        {posterText(copy.posterFooter, {
          fontSize: 22,
          fontWeight: 700,
          color: design.accent,
          maxWidth: 420,
          align: "center",
        })}
      </div>
    </div>,
    { width: 1080, height: 1350 },
  );

  return imageResponse.arrayBuffer();
}
