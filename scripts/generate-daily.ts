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
  const date =
    process.argv[2] ?? getPeriodStartDate(HoroscopePeriod.daily, new Date());
  const parsedDate = z.iso.date().safeParse(date);
  if (!parsedDate.success) {
    throw new Error(
      "Usage: pnpm exec tsx scripts/generate-daily.ts [YYYY-MM-DD]",
    );
  }

  const result = await generateHoroscopesForDate(
    HoroscopePeriod.daily,
    parsedDate.data,
  );
  console.log(
    `Generated ${result.generated} localized daily horoscopes for ${result.startDate}.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Daily horoscope generation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => db.$disconnect());
