import { loadEnvConfig } from "@next/env";
import { HoroscopePeriod } from "@prisma/client";
import { z } from "zod";
import { generateHoroscopesForDate } from "@/src/lib/ai/generate";
import { db } from "@/src/lib/db";

loadEnvConfig(process.cwd());

async function main() {
  const start = z.iso.date().safeParse(process.argv[2]);
  const end = z.iso.date().safeParse(process.argv[3]);
  if (!start.success || !end.success) {
    throw new Error(
      "Usage: pnpm exec tsx scripts/backfill.ts <start YYYY-MM-DD> <end YYYY-MM-DD>",
    );
  }

  const startDate = new Date(`${start.data}T00:00:00.000Z`);
  const endDate = new Date(`${end.data}T00:00:00.000Z`);
  const dayCount = Math.floor(
    (endDate.getTime() - startDate.getTime()) / 86_400_000,
  );
  if (dayCount < 0 || dayCount > 30) {
    throw new RangeError(
      "Backfill range must be ordered and no longer than 31 days.",
    );
  }

  let total = 0;
  for (let offset = 0; offset <= dayCount; offset++) {
    const date = new Date(startDate.getTime() + offset * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const result = await generateHoroscopesForDate(HoroscopePeriod.daily, date);
    total += result.generated;
    console.log(
      `Generated ${result.generated} localized horoscopes for ${date}.`,
    );
  }
  console.log(
    `Backfill complete: ${total} horoscope records across ${dayCount + 1} days.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Horoscope backfill failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => db.$disconnect());
