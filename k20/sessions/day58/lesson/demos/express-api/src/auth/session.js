import { createHash, randomBytes } from "crypto";
import { db } from "../db.js";
import { refreshTokens } from "../db/schema.js";

const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/auth",
};

export function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function startSession(res, userId) {
  const token = randomBytes(32).toString("hex");
  await db.insert(refreshTokens).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + MAX_AGE),
  });
  res.cookie("refreshToken", token, {
    ...cookieOptions,
    maxAge: MAX_AGE,
  });
}
