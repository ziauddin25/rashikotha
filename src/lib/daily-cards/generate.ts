import {
  mkdtemp,
  mkdir,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { zodiacSigns } from "@/src/constants/signs";

const imageNames = [
  ...zodiacSigns.map((sign) => `${sign.slug}.png`),
  "overview.png",
];
const datePattern = /^\d{4}-\d{2}-\d{2}$/u;
let generationQueue: Promise<void> = Promise.resolve();

export type DailyCardGenerationResult = {
  date: string;
  directory: string;
  files: string[];
};

function isValidDate(value: string) {
  if (!datePattern.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

async function hasCompleteSet(directory: string) {
  try {
    const names = new Set(await readdir(directory));
    if (!imageNames.every((name) => names.has(name))) return false;
    const files = await Promise.all(
      imageNames.map((name) => stat(join(directory, name))),
    );
    return files.every((file) => file.isFile() && file.size > 0);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return false;
    }
    throw error;
  }
}

async function removePreviousDays(root: string, date: string) {
  const entries = await readdir(root, { withFileTypes: true });
  const previousDateDirectories = entries.filter(
    (entry) =>
      entry.isDirectory() && datePattern.test(entry.name) && entry.name < date,
  );
  await Promise.all(
    previousDateDirectories.map((entry) =>
      rm(join(root, entry.name), { recursive: true, force: true }),
    ),
  );
}

async function fetchPng(url: URL, name: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(
      `Could not generate ${name}: HTTP ${response.status}${details ? ` (${details.slice(0, 240)})` : ""}`,
    );
  }
  if (!response.headers.get("content-type")?.includes("image/png")) {
    throw new Error(`Could not generate ${name}: response was not a PNG.`);
  }

  const image = Buffer.from(await response.arrayBuffer());
  if (
    image.length < 24 ||
    image.readUInt32BE(0) !== 0x89504e47 ||
    image.readUInt32BE(4) !== 0x0d0a1a0a
  ) {
    throw new Error(`Could not generate ${name}: invalid PNG data.`);
  }
  return image;
}

export async function generateDailyCardImages(date: string, baseUrl: string) {
  if (!isValidDate(date)) {
    throw new Error(`Invalid daily card date: ${date}`);
  }
  const base = new URL(baseUrl);
  if (base.protocol !== "http:" && base.protocol !== "https:") {
    throw new Error("Daily card base URL must use HTTP or HTTPS.");
  }

  const requests = [
    ...zodiacSigns.map((sign) => ({
      name: `${sign.slug}.png`,
      url: new URL(`/api/v1/card/daily/bn/${date}/${sign.slug}?v=5`, base),
    })),
    {
      name: "overview.png",
      url: new URL(`/api/v1/card/overview/${date}?v=2`, base),
    },
  ];

  const images = [];
  for (const { name, url } of requests) {
    images.push({ name, image: await fetchPng(url, name) });
  }
  return images;
}

async function generateDailyCardFiles(
  date: string,
  baseUrl: string,
  force: boolean,
): Promise<DailyCardGenerationResult> {
  if (!isValidDate(date)) {
    throw new Error(`Invalid daily card date: ${date}`);
  }
  const base = new URL(baseUrl);
  if (base.protocol !== "http:" && base.protocol !== "https:") {
    throw new Error("Daily card base URL must use HTTP or HTTPS.");
  }

  const root = join(process.cwd(), "public", "daily-cards");
  const directory = join(root, date);
  await mkdir(root, { recursive: true });

  if (!force && (await hasCompleteSet(directory))) {
    await removePreviousDays(root, date);
    return {
      date,
      directory: `public/daily-cards/${date}`,
      files: imageNames,
    };
  }

  const stagingDirectory = await mkdtemp(join(root, `.stage-${date}-`));
  let published = false;
  try {
    const images = await generateDailyCardImages(date, base.href);

    await Promise.all(
      images.map(({ name, image }) =>
        writeFile(join(stagingDirectory, name), image),
      ),
    );
    await rm(directory, { recursive: true, force: true });
    await rename(stagingDirectory, directory);
    published = true;
    await removePreviousDays(root, date);

    return {
      date,
      directory: `public/daily-cards/${date}`,
      files: imageNames,
    };
  } finally {
    if (!published) {
      await rm(stagingDirectory, { recursive: true, force: true });
    }
  }
}

export function ensureDailyCardFiles(
  date: string,
  baseUrl: string,
  options: { force?: boolean } = {},
) {
  const task = generationQueue.then(() =>
    generateDailyCardFiles(date, baseUrl, options.force ?? false),
  );
  generationQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}
