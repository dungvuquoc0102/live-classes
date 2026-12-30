import express from "express";
import { resetTokens, users } from "../db/schema.js";
import bcrypt from "bcrypt";
import { db } from "../db.js";
import { eq } from "drizzle-orm";
import { signAccessToken } from "../auth/tokens.js";
import { requireAuth } from "../middleware/auth.js";
import { cookieOptions, hashToken, startSession } from "../auth/session.js";
import { refreshTokens } from "../db/schema.js";
import { validate } from "../middleware/validate.js";
import {
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
} from "../../validation/schemas.js";
import { sendResetEmail, sendWelcomeEmail } from "../email/mailer.js";
import { randomBytes } from "crypto";

const router = express.Router();

router.post("/register", validate(registerSchema), async (req, res) => {
  const { email, password } = req.validated.body;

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

  sendWelcomeEmail(user.email).catch((err) =>
    req.log.error({ err }, "Không gửi được email chào mừng"),
  );
  res.status(201).send({
    message: "success",
    data: null,
  });
});

router.post("/login", validate(loginSchema), async (req, res) => {
  const { email, password } = req.validated.body;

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

const RESET_MAX_AGE = 15 * 60 * 1000;

router.post("/forgot-password", validate(forgotSchema), async (req, res) => {
  const { email } = req.validated.body;
  const [user] = await db.select().from(users).where(eq(users.email, email));

  if (user) {
    const token = randomBytes(32).toString("hex");
    await db.delete(resetTokens).where(eq(resetTokens.userId, user.id));
    await db.insert(resetTokens).values({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_MAX_AGE),
    });
    sendResetEmail(user.email, token).catch((err) =>
      req.log.error({ err }, "Không gửi được email đặt lại mật khẩu"),
    );
  }

  res.json({ message: "Nếu email có tài khoản, bạn sẽ nhận được link." });
});

router.post("/reset-password", validate(resetSchema), async (req, res) => {
  const { token, password } = req.validated.body;

  const [reset] = await db
    .delete(resetTokens)
    .where(eq(resetTokens.tokenHash, hashToken(token)))
    .returning();

  if (!reset || reset.expiresAt < new Date()) {
    return res.status(400).json({ message: "Link đã sử dụng hoặc hết hạn." });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        passwordHash: hashedPassword,
      })
      .where(eq(users.id, reset.userId));
    await tx
      .delete(refreshTokens)
      .where(eq(refreshTokens.userId, reset.userId));
  });
  res.json({ message: "Đã đổi mật khẩu thành công, vui lòng đăng nhập lại." });
});
