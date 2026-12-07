import { unzipSync } from "fflate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { zodiacSigns } from "@/src/constants/signs";

import { createDailyCardArchive } from "@/src/lib/daily-cards/archive";

describe("daily card archive", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("downloads every generated card into the archive without changing its bytes", async () => {
    const png = Buffer.alloc(24);
    png.writeUInt32BE(0x89504e47, 0);
    png.writeUInt32BE(0x0d0a1a0a, 4);
    const fetchMock = vi.fn(
      async () =>
        new Response(png, { headers: { "Content-Type": "image/png" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const archive = await createDailyCardArchive(
      "2026-12-08",
      "http://localhost:3000",
    );
    const files = unzipSync(archive);
    const expectedFiles = [
      ...zodiacSigns.map((sign) => `${sign.slug}.png`),
      "overview.png",
    ];

    expect(fetchMock).toHaveBeenCalledTimes(13);
    expect(Object.keys(files).sort()).toEqual(expectedFiles.sort());
    for (const file of Object.values(files)) {
      expect(Buffer.from(file)).toEqual(png);
    }
  });
});
