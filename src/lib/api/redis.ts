import { Redis } from "@upstash/redis";
import { z } from "zod";

const redisConfigSchema = z.object({
  url: z.string().url(),
  token: z.string().min(1),
});

let redis: Redis | null | undefined;

function redisClient(): Redis | null {
  if (redis !== undefined) return redis;

  const parsed = redisConfigSchema.safeParse({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
  if (!parsed.success) {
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

export function getRedis(): Redis | null {
  const client = redisClient();
  if (!client && process.env.NODE_ENV === "production") {
    throw new Error("Upstash Redis is required in production API configuration.");
  }
  return client;
}

export async function getCached<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
): Promise<T> {
  const client = redisClient();
  if (!client) return load();

  try {
    const cached = await client.get<T>(key);
    if (cached !== null) return cached;
  } catch {}

  const value = await load();

  try {
    await client.set(key, value, { ex: ttlSeconds });
  } catch {}

  return value;
}
