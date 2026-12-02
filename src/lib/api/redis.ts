import { Redis } from "@upstash/redis";
import { z } from "zod";

const redisConfigSchema = z.object({
  url: z.string().url(),
  token: z.string().min(1),
});

let redis: Redis | null | undefined;

export function getRedis(): Redis | null {
  if (redis !== undefined) return redis;

  const parsed = redisConfigSchema.safeParse({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
  if (!parsed.success) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Upstash Redis is required in production API configuration.");
    }
    redis = null;
    return redis;
  }

  redis = new Redis({
    url: parsed.data.url,
    token: parsed.data.token,
    automaticDeserialization: true,
  });
  return redis;
}

export async function getCached<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> {
  const client = getRedis();
  if (!client) return load();

  const cached = await client.get<T>(key);
  if (cached !== null) return cached;

  const value = await load();
  await client.set(key, value, { ex: ttlSeconds });
  return value;
}
