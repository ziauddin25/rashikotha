import { loadEnvConfig } from "@next/env";
import { HoroscopePeriod } from "@prisma/client";
import { z } from "zod";
import {
  generateHoroscopesForDate,
  getPeriodStartDate,
} from "@/src/lib/ai/generate";
import { db } from "@/src/lib/db";

loadEnvConfig(process.cwd());

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const date =
    args.find((arg) => !arg.startsWith("--")) ??
    getPeriodStartDate(HoroscopePeriod.daily, new Date());
  const parsedDate = z.iso.date().safeParse(date);
  if (!parsedDate.success) {
    throw new Error(
      "Usage: pnpm exec tsx scripts/generate-daily.ts [YYYY-MM-DD] [--force]",
    );
  }

  const result = await generateHoroscopesForDate(
    HoroscopePeriod.daily,
    parsedDate.data,
    { force },
  );
  console.log(
    `Generated ${result.generated} localized daily horoscopes for ${result.startDate}; skipped ${result.skipped} existing.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Daily horoscope generation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => db.$disconnect());
