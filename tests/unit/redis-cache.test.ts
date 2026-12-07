import { beforeEach, describe, expect, it, vi } from "vitest";

const redisMock = vi.hoisted(() => ({
  constructed: 0,
  client: {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
  },
}));

vi.mock("@upstash/redis", () => ({
  Redis: vi.fn(function () {
    redisMock.constructed += 1;
    return redisMock.client;
  }),
}));

function useRedisEnv() {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.com");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "redis-token");
}

function useMissingRedisEnv() {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
}

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  redisMock.constructed = 0;
  redisMock.client.get.mockReset();
  redisMock.client.set.mockReset();
  redisMock.client.del.mockReset();
  redisMock.client.get.mockResolvedValue(null);
  redisMock.client.set.mockResolvedValue(undefined);
});

describe("public cache Redis fallback", () => {
  it("returns cached data when Redis is configured and healthy", async () => {
    useRedisEnv();
    const { getCached } = await import("@/src/lib/api/redis");
    redisMock.client.get.mockResolvedValue({ hello: "cache" });

    const load = vi.fn();
    await expect(getCached("key", 60, load)).resolves.toEqual({
      hello: "cache",
    });

    expect(load).not.toHaveBeenCalled();
    expect(redisMock.client.set).not.toHaveBeenCalled();
  });

  it("stores loader results in Redis when healthy", async () => {
    useRedisEnv();
    const { getCached } = await import("@/src/lib/api/redis");
    redisMock.client.get.mockResolvedValue(null);

    const load = vi.fn().mockResolvedValue("postgres");
    await expect(getCached("key", 60, load)).resolves.toBe("postgres");

    expect(load).toHaveBeenCalledTimes(1);
    expect(redisMock.client.set).toHaveBeenCalledWith("key", "postgres", {
      ex: 60,
    });
  });

  it("falls back to the loader when Redis env vars are missing", async () => {
    useMissingRedisEnv();
    vi.stubEnv("NODE_ENV", "production");
    const { getCached, getRedis } = await import("@/src/lib/api/redis");

    expect(() => getRedis()).toThrow(/Upstash Redis/);

    const load = vi.fn().mockResolvedValue("postgres");
    await expect(getCached("key", 60, load)).resolves.toBe("postgres");

    expect(load).toHaveBeenCalledTimes(1);
    expect(redisMock.constructed).toBe(0);
    expect(redisMock.client.get).not.toHaveBeenCalled();
  });

  it("falls back to the loader when Redis read fails", async () => {
    useRedisEnv();
    const { getCached } = await import("@/src/lib/api/redis");
    redisMock.client.get.mockRejectedValue(new Error("redis unavailable"));

    const load = vi.fn().mockResolvedValue("postgres");
    await expect(getCached("key", 60, load)).resolves.toBe("postgres");

    expect(load).toHaveBeenCalledTimes(1);
  });

  it("returns the loader value when Redis write fails", async () => {
    useRedisEnv();
    const { getCached } = await import("@/src/lib/api/redis");
    redisMock.client.get.mockResolvedValue(null);
    redisMock.client.set.mockRejectedValue(new Error("redis write failed"));

    const load = vi.fn().mockResolvedValue("postgres");
    await expect(getCached("key", 60, load)).resolves.toBe("postgres");

    expect(load).toHaveBeenCalledTimes(1);
  });

  it("propagates loader errors instead of swallowing database failures", async () => {
    useRedisEnv();
    const { getCached } = await import("@/src/lib/api/redis");
    redisMock.client.get.mockRejectedValue(new Error("redis unavailable"));

    const load = vi.fn().mockRejectedValue(new Error("postgres failed"));
    await expect(getCached("key", 60, load)).rejects.toThrow("postgres failed");
  });
});
