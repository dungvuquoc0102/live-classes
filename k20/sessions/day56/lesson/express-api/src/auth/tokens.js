import jwt from "jsonwebtoken";

const secret = process.env.JWT_SECRET;

export function signAccessToken(user) {
  return jwt.sign({ role: user.role }, secret, {
    expiresIn: "15m",
    subject: String(user.id),
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, secret);
}
