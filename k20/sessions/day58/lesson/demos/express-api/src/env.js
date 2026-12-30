import * as z from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
  LOG_LEVEL: z.enum(["error", "info", "debug", "warn"]).default("info"),
  DATABASE_URL: z.string().startsWith("postgres"),
  PORT: z.coerce.number().default(8080),
  JWT_SECRET: z.string().min(32, "Khóa bí mật phải có ít nhất 32 ký tự."),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_USER: z.string().min(1),
  SMTP_PASS: z.string().min(1),
  MAIL_FROM: z.string().default("Shop <no-reply@example.com>"),
  APP_URL: z.url().default("http://localhost:8080"),
  CLIENT_URL: z.url().default("http://127.0.0.1:5500"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Lỗi cấu hình .env:", z.prettifyError(result.error));
  process.exit(1);
}

const env = result.data;
export default env;
