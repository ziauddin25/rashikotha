import { ImageResponse } from "next/og";
import messages from "@/messages/bn.json";
import { zodiacSigns } from "@/src/constants/signs";
import { zodiacPaths } from "@/src/constants/zodiac-paths";
import { formatDate } from "@/src/lib/i18n-format";
import { posterText } from "@/src/lib/horoscope/poster-text";

const designs = [
  {
    background: "#17110f",
    panel: "linear-gradient(145deg, #713116 0%, #401a1b 100%)",
    accent: "#f0bf61",
  },
  {
    background: "#11101c",
    panel: "linear-gradient(145deg, #25204f 0%, #563d70 100%)",
    accent: "#e5c777",
  },
  {
    background: "#151016",
    panel: "linear-gradient(145deg, #30205f 0%, #4d2586 100%)",
    accent: "#f5d06a",
  },
] as const;

function designForDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  const dayOfYear = Math.floor(
    (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86_400_000,
  );
  return designs[dayOfYear % designs.length];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ date: string }> },
) {
  const { date } = await params;
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    return new Response("Invalid date.", { status: 400 });
  }

  const design = designForDate(date);
  const dateLabel = formatDate(parsedDate, "bn", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const copy = messages.home;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 58,
        backgroundColor: design.background,
        backgroundImage: `radial-gradient(circle at 50% 0%, rgba(245,208,106,.18), transparent 34%), linear-gradient(160deg, ${design.background} 0%, #211321 100%)`,
        color: "#fff",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 20,
          borderBottom: "1px solid rgba(255,255,255,.28)",
          color: "#f3d9a8",
          fontSize: 24,
          fontWeight: 700,
        }}
      >
        <span>rashikotha.com</span>
        <span>
          {posterText(dateLabel, {
            fontSize: 24,
            fontWeight: 700,
            color: "#f3d9a8",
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
          color: "#fff",
          maxWidth: 920,
          align: "center",
          lineHeight: 1.2,
        })}
        <div style={{ display: "flex", marginTop: 10 }}>
          {posterText(copy.bannerPrompt, {
            fontSize: 30,
            color: "#e8dfea",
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
              border: "1px solid rgba(255,255,255,.18)",
              background: design.panel,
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
                background: "rgba(255,255,255,.08)",
              }}
            >
              <svg
                width="64"
                height="64"
                viewBox="0 0 100 100"
                fill="none"
                stroke={design.accent}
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
              color: "#fff",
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
          borderTop: "1px solid rgba(255,255,255,.2)",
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
}
