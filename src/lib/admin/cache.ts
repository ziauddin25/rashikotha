import { zodiacSigns } from "@/src/constants/signs";
import { getRedis } from "@/src/lib/api/redis";

const LOCALES = ["bn", "en", "hi"] as const;

function signCacheKey(
  period: string,
  slug: string,
  startDate: string,
  locale: string,
) {
  return `hs:${period}:${slug}:${startDate}:${locale}`;
}

function listCacheKey(period: string, startDate: string, locale: string) {
  return `hs:list:${period}:${startDate}:${locale}`;
}

function dailyRollupKeys(startDate: string, locale: string) {
  return [
    `v1:${locale}:horoscope:today:${startDate}`,
    `v1:${locale}:lucky:${startDate}`,
  ];
}

async function deleteKeys(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  let client: ReturnType<typeof getRedis>;
  try {
    client = getRedis();
  } catch {
    return;
  }
  if (!client) return;
  try {
    await client.del(...keys);
  } catch (error) {
    console.error("Admin cache invalidation failed:", error);
  }
}

export async function invalidateHoroscopeRecord(input: {
  period: string;
  startDate: string;
  locale: string;
  slug: string;
}): Promise<void> {
  const keys = [
    signCacheKey(input.period, input.slug, input.startDate, input.locale),
    listCacheKey(input.period, input.startDate, input.locale),
    ...(input.period === "daily"
      ? dailyRollupKeys(input.startDate, input.locale)
      : []),
  ];
  await deleteKeys(keys);
}

export async function invalidateHoroscopeDate(input: {
  period: string;
  startDate: string;
}): Promise<void> {
  const keys = LOCALES.flatMap((locale) => [
    listCacheKey(input.period, input.startDate, locale),
    ...(input.period === "daily"
      ? dailyRollupKeys(input.startDate, locale)
      : []),
    ...zodiacSigns.map((sign) =>
      signCacheKey(input.period, sign.slug, input.startDate, locale),
    ),
  ]);
  await deleteKeys(keys);
}
