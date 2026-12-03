import { createCipheriv, hkdfSync, randomBytes } from "node:crypto";
import { ApiError } from "./http";

type BirthDetails = {
  dob: string;
  tob: string;
  lat: number;
  lng: number;
  tz: string;
};

export function encryptBirthDetails(
  userId: string,
  details: BirthDetails,
): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new ApiError(
      "Authentication is not configured.",
      "AUTH_NOT_CONFIGURED",
      503,
    );
  }

  const key = Buffer.from(
    hkdfSync(
      "sha256",
      secret,
      Buffer.from("rashikotha"),
      Buffer.from("saved-chart-birth-details:v1"),
      32,
    ),
  );
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(userId));
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(details), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), encrypted]);
}
