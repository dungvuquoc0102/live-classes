import express from "express";
import { users } from "../db/schema.js";
import bcrypt from "bcrypt";
import { db } from "../db.js";
import { eq } from "drizzle-orm";
import { signAccessToken } from "../auth/tokens.js";
import { requireAuth } from "../middleware/auth.js";
import { cookieOptions, hashToken, startSession } from "../auth/session.js";
import { refreshTokens } from "../db/schema.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../../validation/schemas.js";

const router = express.Router();

router.post("/register", validate(registerSchema), async (req, res) => {
  const { email, password } = req.body;

  const passwordHash = await bcrypt.hash(password, 10);

  const [user] = await db
    .insert(users)
    .values({
      email,
      passwordHash,
    })
    .onConflictDoNothing()
    .returning();

  if (!user) {
    return res.status(409).send("Email already exists");
  }

  res.status(201).send({
    message: "success",
    data: null,
  });
});

router.post("/login", validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const isVerifiedUser =
    user && (await bcrypt.compare(password, user.passwordHash));

  if (!isVerifiedUser) {
    return res.status(401).send("Invalid email or password");
  }

  const accessToken = signAccessToken(user);

  await startSession(res, user.id);

  res.send({
    message: "success",
    data: {
      accessToken,
    },
  });
});

router.get("/me", requireAuth, async (req, res) => {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, Number(req.user.sub)));
  user.passwordHash = undefined;
  res.send(user);
});

async function consumeRefreshToken(token) {
  if (!token) return null;
  const [row] = await db
    .delete(refreshTokens)
    .where(eq(refreshTokens.tokenHash, hashToken(token)))
    .returning();
  return row && row.expiresAt > new Date() ? row : null;
}

router.post("/refresh", async (req, res) => {
  const session = await consumeRefreshToken(req.cookies.refreshToken);
  if (!session) {
    res.clearCookie("refreshToken", cookieOptions);
    return res.status(401).json({ message: "Vui lòng đăng nhập lại" });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId));

  await startSession(res, user.id);
  res.json({ accessToken: signAccessToken(user) });
});

router.post("/logout", async (req, res) => {
  await consumeRefreshToken(req.cookies.refreshToken);
  res.clearCookie("refreshToken", cookieOptions);
  res.status(204).send();
});

export default router;

// client --header(cookie, authorization)--> server
