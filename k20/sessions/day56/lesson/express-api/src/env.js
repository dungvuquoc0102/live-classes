import * as z from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("production"),
  LOG_LEVEL: z.enum(["error", "info", "debug", "warn"]).default("info"),
  DATABASE_URL: z.string().startsWith("postgres"),
  PORT: z.coerce.number().default(8080),
  JWT_SECRET: z.string().min(32, "Khóa bí mật phải có ít nhất 32 ký tự."),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Lỗi cấu hình .env:", z.prettifyError(result.error));
  process.exit(1);
}

const env = result.data;
export default env;
