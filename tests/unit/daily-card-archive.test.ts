import { unzipSync } from "fflate";
import { describe, expect, it, vi } from "vitest";
import { zodiacSigns } from "@/src/constants/signs";

function fakePng(): ArrayBuffer {
  const bytes = new Uint8Array(24);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x89504e47);
  view.setUint32(4, 0x0d0a1a0a);
  return bytes.buffer;
}

vi.mock("@/src/lib/daily-cards/sign-card", () => ({
  renderSignCardImage: vi.fn(async () => fakePng()),
}));

vi.mock("@/src/lib/daily-cards/overview-card", () => ({
  renderOverviewCardImage: vi.fn(async () => fakePng()),
}));

import { createDailyCardArchive } from "@/src/lib/daily-cards/archive";

describe("daily card archive", () => {
  it("bundles every rendered card into the archive", async () => {
    const archive = await createDailyCardArchive("2026-12-08");
    const files = unzipSync(archive);
    const expectedFiles = [
      ...zodiacSigns.map((sign) => `${sign.slug}.png`),
      "overview.png",
    ];

    expect(Object.keys(files).sort()).toEqual(expectedFiles.sort());
    for (const file of Object.values(files)) {
      const bytes = Buffer.from(file);
      expect(bytes.readUInt32BE(0)).toBe(0x89504e47);
      expect(bytes.readUInt32BE(4)).toBe(0x0d0a1a0a);
    }
  });
});
