import { rateLimit } from "express-rate-limit";

const options = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    message: "Bạn đã yêu cầu quá nhiều, vui lòng thử lại sau 15 phút.",
  },
};

export const apiLimiter = rateLimit({ ...options, limit: 300 });

export const authLimiter = rateLimit({
  ...options,
  limit: 5,
  skipSuccessfulRequests: true,
});
export const emailLimiter = rateLimit({ ...options, limit: 3 });
