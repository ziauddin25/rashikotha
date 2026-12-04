import { loadEnvConfig } from "@next/env";
import { getDhakaDate } from "@/src/lib/i18n-format";
import { ensureDailyCardFiles } from "@/src/lib/daily-cards/generate";

loadEnvConfig(process.cwd());

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const date = args.find((arg) => !arg.startsWith("--")) ?? getDhakaDate();
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    `http://127.0.0.1:${process.env.PORT ?? "3000"}`;
  const result = await ensureDailyCardFiles(date, baseUrl, { force });
  console.log(
    `Saved ${result.files.length} images to ${result.directory} for ${result.date}.`,
  );
}

main().catch((error: unknown) => {
  console.error("Daily card image generation failed:", error);
  process.exitCode = 1;
});
