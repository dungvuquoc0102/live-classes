# Buổi 58: Swagger, testing, deploy web bán khóa học lên Internet

## API Documentation với Swagger

### Lý thuyết

Người làm frontend cần biết: có API nào, gửi gì, nhận gì, lỗi nào. Trả lời miệng hay viết file Word thì vài hôm là lệch với code.

- **OpenAPI** là chuẩn mô tả API bằng một object JSON.
- **Swagger UI** đọc object đó và dựng thành trang web, xem được và **bấm gọi thử** được.

Phần mô tả body không cần viết tay: Zod 4 có `z.toJSONSchema()` đổi schema đã viết ở buổi 55 thành JSON Schema. Sửa luật validate là tài liệu đổi theo. Đường dẫn, mã trả về thì vẫn phải tự khai báo, quên khai báo là tài liệu thiếu.

### Thực hành

Tiếp tục project `express-api` của buổi 57.

```bash
npm install swagger-ui-express
```

```js
// src/docs/openapi.js
import * as z from "zod";
import {
  loginSchema,
  productSchema,
  registerSchema,
} from "../../validation/schemas.js";

const jsonBody = (schema, example) => ({
  required: true,
  content: {
    "application/json": {
      schema: z.toJSONSchema(schema, { io: "input" }),
      example,
    },
  },
});

const account = { email: "lan@example.com", password: "12345678" };
const bearer = [{ bearerAuth: [] }];

export const openapi = {
  openapi: "3.1.0",
  info: { title: "Shop API", version: "1.0.0" },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Đăng ký",
        requestBody: jsonBody(registerSchema, account),
        responses: {
          201: { description: "Đã tạo tài khoản" },
          400: { description: "Dữ liệu không hợp lệ" },
          409: { description: "Email đã được dùng" },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Đăng nhập",
        requestBody: jsonBody(loginSchema, account),
        responses: {
          200: { description: "Trả về accessToken" },
          401: { description: "Sai email hoặc mật khẩu" },
          429: { description: "Thử quá nhiều lần" },
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Thông tin người đang đăng nhập",
        security: bearer,
        responses: {
          200: { description: "OK" },
          401: { description: "Chưa đăng nhập" },
        },
      },
    },
    "/products": {
      get: {
        tags: ["Products"],
        summary: "Danh sách sản phẩm",
        parameters: [
          {
            in: "query",
            name: "page",
            schema: { type: "integer", minimum: 1 },
          },
          {
            in: "query",
            name: "limit",
            schema: { type: "integer", maximum: 50 },
          },
          { in: "query", name: "q", schema: { type: "string" } },
        ],
        responses: { 200: { description: "OK" } },
      },
      post: {
        tags: ["Products"],
        summary: "Thêm sản phẩm (admin)",
        security: bearer,
        requestBody: jsonBody(productSchema, {
          title: "Bàn phím",
          price: 500000,
        }),
        responses: {
          201: { description: "Đã tạo" },
          400: { description: "Dữ liệu không hợp lệ" },
          401: { description: "Chưa đăng nhập" },
          403: { description: "Không phải admin" },
        },
      },
    },
  },
};
```

`example` là dữ liệu điền sẵn khi bấm thử. Không có nó, Swagger tự bịa một email dài rất khó đọc.

Thêm vào `src/server.js`:

```js
import swaggerUi from "swagger-ui-express";
import { openapi } from "./docs/openapi.js";

// ngay sau app.use("/uploads", ...), trước app.use(apiLimiter)
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
```

Chạy `npm run dev`, mở `http://localhost:8080/docs/` rồi thử theo thứ tự:

1. `POST /products` → **Try it out** → **Execute**: `401`, vì chưa đăng nhập.
2. `POST /auth/login` bằng tài khoản admin đã có: `200`, chép `accessToken` trong kết quả.
3. Bấm **Authorize**, dán token (không gõ chữ `Bearer`), bấm **Authorize** rồi **Close**.
4. Gọi lại `POST /products`: `201`.

Đổi `min(8)` thành `min(10)` trong `registerSchema`, tải lại trang, mở `POST /auth/register` ở tab **Schema**: tài liệu đổi theo. Nhớ đổi lại.

### Áp dụng thực tế

Frontend và mobile đọc `/docs` để làm song song với backend. API nội bộ thì tắt `/docs` trên production hoặc đặt sau đăng nhập. Để link `/docs` trong README đồ án, nhà tuyển dụng thử được API ngay.

## Testing với Jest và Supertest

### Lý thuyết

Mỗi lần sửa code, ta mở Postman bấm lại từng API. Mười API là mười lần bấm, và sẽ có hôm quên. **Test tự động** là code gọi code: chạy một lệnh, vài giây biết chỗ nào hỏng.

| Loại             | Kiểm cái gì                            | Ví dụ hôm nay         | Tốc độ    |
| ---------------- | -------------------------------------- | --------------------- | --------- |
| Unit test        | một hàm, không cần server hay database | middleware `validate` | rất nhanh |
| Integration test | nhiều phần nối với nhau, có database   | `POST /auth/register` | chậm hơn  |

- **Jest** chạy test, cho `test`, `expect`, và hàm giả `jest.fn()`.
- **Supertest** gửi request thẳng vào `app` của Express, không cần mở cổng.

Ba điều phải nhớ:

- **Test dùng database riêng.** Test xóa sạch bảng trước mỗi ca, chạy nhầm vào database thật là mất dữ liệu.
- **Không gửi email thật khi test**, thay `mailer.js` bằng hàm giả (mock).
- Test xanh chỉ nói rằng **những ca đã viết** là đúng.

### Thực hành

**Bước 1. Sửa bốn chỗ trong code cũ.** Đang bật `npm run dev` thì server báo lỗi cho tới khi xong Bước 2, vì tên hàm đổi từ `errorHanlder` thành `errorHandler`.

`src/middleware/error.js`: bản cũ có `logger.level = "error"`, sau lỗi đầu tiên thì log `info` của cả server bị tắt. Viết lại cả file:

```js
// src/middleware/error.js
import multer from "multer";

export const notFound = (req, res) => {
  res.status(404).json({ message: "Không tìm thấy tài nguyên." });
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status =
    error instanceof multer.MulterError ? 400 : (error.status ?? 500);

  if (status >= 500) {
    req.log.error({ err: error }, "Lỗi server.");
    return res
      .status(500)
      .json({ message: "Có lỗi xảy ra, vui lòng thử lại sau." });
  }

  const message =
    error.code === "LIMIT_FILE_SIZE" ? "File tối đa 2MB" : error.message;
  res.status(status).json({ message });
};
```

`src/env.js`: Jest đặt `NODE_ENV` là `test`, phải cho phép giá trị này.

```js
NODE_ENV: z.enum(["development", "production", "test"]).default("production"),
```

`src/middleware/rate-limit.js`: thêm một dòng vào `options`, không thì test đăng nhập sai vài lần là dính `429`.

```js
skip: () => process.env.NODE_ENV === "test",
```

`src/router/auth.route.js`: gửi email không có `.catch`, thư lỗi là sập cả server. Sửa hai chỗ:

```js
// trong /register
sendWelcomeEmail(user.email).catch((err) =>
  req.log.error({ err }, "Không gửi được email chào mừng"),
);

// trong /forgot-password
sendResetEmail(user.email, token).catch((err) =>
  req.log.error({ err }, "Không gửi được email đặt lại mật khẩu"),
);
```

**Bước 2. Tách `app` khỏi `server`.** Test cần `app` nhưng không cần mở cổng 8080, nên `listen` phải nằm ở file riêng.

```js
// src/app.js
import "dotenv/config";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./docs/openapi.js";
import env from "./env.js";
import { logger } from "./logger.js";
import { errorHandler, notFound } from "./middleware/error.js";
import {
  apiLimiter,
  authLimiter,
  emailLimiter,
} from "./middleware/rate-limit.js";
import authRouter from "./router/auth.route.js";
import productRouter from "./router/product.route.js";

const app = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req: (req) => ({ method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  }),
);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.use(apiLimiter);
app.use(["/auth/login", "/auth/register"], authLimiter);
app.use("/auth/forgot-password", emailLimiter);

app.use("/products", productRouter);
app.use("/auth", authRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
```

```js
// src/server.js
import app from "./app.js";
import env from "./env.js";

app.listen(env.PORT, () => {
  console.log(`Server is running on http://localhost:${env.PORT}`);
});
```

**Bước 3. Tạo database test.** Vào Neon, mở project đang dùng → **SQL Editor**, chạy:

```sql
CREATE DATABASE shop_test;
```

Tạo `.env.test`. `DATABASE_URL` chép từ `.env`, chỉ đổi tên database ở cuối (trước dấu `?`) thành `shop_test`:

```bash
NODE_ENV=test
LOG_LEVEL=error
DATABASE_URL=postgresql://...neon.tech/shop_test?sslmode=require
JWT_SECRET=chuoi-bi-mat-chi-dung-khi-test-1234567890
SMTP_HOST=localhost
SMTP_USER=test
SMTP_PASS=test
```

Thêm `.env.test` vào `.gitignore`.

**Bước 4. Cài và cấu hình Jest.**

```bash
npm install -D jest supertest
```

Sửa `package.json`:

```json
"scripts": {
  "dev": "node --watch ./src/server.js",
  "test": "node --env-file=.env.test --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand",
  "db:migrate:test": "node --env-file=.env.test node_modules/drizzle-kit/bin.js migrate"
},
"jest": {
  "testEnvironment": "node",
  "transform": {},
  "testTimeout": 20000
}
```

- `--env-file=.env.test`: nạp cấu hình test trước, `dotenv` không ghi đè lên biến đã có.
- `--experimental-vm-modules`: project dùng `import`, Jest cần cờ này. Dòng `ExperimentalWarning` hiện ra là bình thường.
- `--runInBand`: chạy lần lượt từng file, tránh hai file cùng xóa một bảng.

```bash
npm run db:migrate:test
```

**Bước 5. Unit test.** Mẫu ba phần: chuẩn bị, chạy, kiểm tra.

```js
// tests/validate.test.js
import { jest } from "@jest/globals";
import { validate } from "../src/middleware/validate.js";
import { registerSchema } from "../validation/schemas.js";

function fakeRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe("validate(registerSchema)", () => {
  test("dữ liệu đúng thì gọi next()", () => {
    const req = { body: { email: "lan@example.com", password: "12345678" } };
    const res = fakeRes();
    const next = jest.fn();

    validate(registerSchema)(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test("mật khẩu ngắn thì trả 400, không gọi next()", () => {
    const req = { body: { email: "lan@example.com", password: "123" } };
    const res = fakeRes();
    const next = jest.fn();

    validate(registerSchema)(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});
```

```bash
npm test
```

Kết quả mong đợi: `2 passed`.

**Bước 6. Integration test.**

```js
// tests/api.test.js
import { jest } from "@jest/globals";
import { eq } from "drizzle-orm";
import request from "supertest";

// thay mailer thật bằng hàm giả, phải đặt trước khi import app
jest.unstable_mockModule("../src/email/mailer.js", () => ({
  sendWelcomeEmail: jest.fn(async () => {}),
  sendResetEmail: jest.fn(async () => {}),
}));

const { default: app } = await import("../src/app.js");
const { default: pool, db } = await import("../src/db.js");
const { products, users } = await import("../src/db/schema.js");
const { sendWelcomeEmail } = await import("../src/email/mailer.js");

const lan = { email: "lan@example.com", password: "12345678" };

beforeEach(async () => {
  if (!new URL(process.env.DATABASE_URL).pathname.includes("test")) {
    throw new Error("DATABASE_URL không phải database test, dừng lại!");
  }
  await db.delete(products);
  await db.delete(users); // refresh_tokens, reset_tokens tự xóa theo
  jest.clearAllMocks();
});

afterAll(async () => {
  await db.$client.end();
  await pool.end();
});

async function login(role = "user") {
  await request(app).post("/auth/register").send(lan);
  await db.update(users).set({ role }).where(eq(users.email, lan.email));
  const res = await request(app).post("/auth/login").send(lan);
  return res.body.data.accessToken;
}

describe("Auth", () => {
  test("đăng ký thành công trả 201 và gửi email chào mừng", async () => {
    const res = await request(app).post("/auth/register").send(lan);

    expect(res.status).toBe(201);
    expect(sendWelcomeEmail).toHaveBeenCalledWith(lan.email);
  });

  test("email đã dùng thì trả 409", async () => {
    await request(app).post("/auth/register").send(lan);
    const res = await request(app).post("/auth/register").send(lan);

    expect(res.status).toBe(409);
  });

  test("sai mật khẩu thì trả 401", async () => {
    await request(app).post("/auth/register").send(lan);
    const res = await request(app)
      .post("/auth/login")
      .send({ ...lan, password: "sai-mat-khau" });

    expect(res.status).toBe(401);
  });

  test("đăng ký LAN@Example.com thì đăng nhập được lan@example.com", async () => {
    await request(app)
      .post("/auth/register")
      .send({ ...lan, email: "LAN@Example.com" });
    const res = await request(app).post("/auth/login").send(lan);

    expect(res.status).toBe(200);
  });
});

describe("POST /products", () => {
  const product = { title: "Bàn phím", price: 500000 };

  test("chưa đăng nhập thì trả 401", async () => {
    const res = await request(app).post("/products").send(product);
    expect(res.status).toBe(401);
  });

  test("user thường thì trả 403", async () => {
    const token = await login("user");
    const res = await request(app)
      .post("/products")
      .set("Authorization", `Bearer ${token}`)
      .send(product);
    expect(res.status).toBe(403);
  });

  test("admin thêm được, sản phẩm có trong danh sách", async () => {
    const token = await login("admin");
    const res = await request(app)
      .post("/products")
      .set("Authorization", `Bearer ${token}`)
      .send(product);
    expect(res.status).toBe(201);

    const list = await request(app).get("/products");
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject(product);
  });
});
```

Chạy `npm test`. Kết quả mong đợi: **1 failed, 8 passed**. Ca đỏ là lỗi thật có sẵn trong code của mình:

```text
● Auth › đăng ký LAN@Example.com thì đăng nhập được lan@example.com
  Expected: 200
  Received: 401
```

**Bước 7. Sửa lỗi test vừa tìm ra.** Zod có `toLowerCase()`, nhưng `validate` chỉ kiểm rồi bỏ `result.data`, route vẫn dùng `req.body` cũ. Cất dữ liệu sạch vào `req.validated` (Express 5 không cho gán lại `req.query`, nên dùng tên mới cho cả ba nguồn):

```js
// src/middleware/validate.js
import * as z from "zod";

export function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const { formErrors, fieldErrors } = z.flattenError(result.error);
      return res.status(400).json({
        message: "Dữ liệu không hợp lệ.",
        formErrors,
        fieldErrors,
      });
    }

    req.validated = { ...req.validated, [source]: result.data };
    next();
  };
}
```

Trong `src/router/auth.route.js`, bốn route `/register`, `/login`, `/forgot-password`, `/reset-password` đổi `req.body` thành `req.validated.body`, ví dụ:

```js
const { email, password } = req.validated.body;
```

Chạy lại `npm test`. Kết quả mong đợi: `9 passed`.

### Áp dụng thực tế

Không cần test hết mọi thứ. Ưu tiên chỗ hỏng là mất tiền hoặc lộ dữ liệu: đăng nhập, phân quyền, thanh toán. Gặp lỗi thật thì viết một test tái hiện lỗi trước, sửa cho xanh, lỗi đó không quay lại mà không ai biết.

## Web bán khóa học bằng Next.js và Neon

### Lý thuyết

Các cách đưa web lên mạng:

| Phần cần deploy        | Dịch vụ hay dùng        | Khi nào dùng                    |
| ---------------------- | ----------------------- | ------------------------------- |
| Trang tĩnh HTML/CSS/JS | Netlify, GitHub Pages   | landing page, portfolio         |
| Next.js                | Vercel                  | web có cả giao diện và API      |
| Server Express         | Render, Railway, Fly.io | server chạy liên tục, WebSocket |
| PostgreSQL             | Neon, Supabase          | dữ liệu dạng bảng               |
| MongoDB                | MongoDB Atlas           | dữ liệu dạng document           |

Hôm nay đi một đường: **Next.js fullstack trên Vercel, database Neon**. Next.js làm được cả hai việc: `page.tsx` là giao diện, `route.ts` là API. Chỉ có một project, một lần deploy, và không phải cấu hình CORS vì giao diện và API cùng một địa chỉ.

```text
Trình duyệt ──► Vercel (Next.js: trang + API) ──► Neon (PostgreSQL)
```

### Thực hành

**Bước 1. Tạo project.**

```bash
npx create-next-app@latest web-khoa-hoc
```

Chọn **Yes, use recommended defaults**. Sau đó:

```bash
cd web-khoa-hoc
npm install @neondatabase/serverless zod
```

Mở `next.config.ts`, phải có dòng `cacheComponents: true`. Thiếu thì thêm vào trong `nextConfig`, code phần sau dựa vào nó.

**Bước 2. Tạo database từ Vercel.** Đăng nhập `vercel.com` bằng GitHub:

1. Menu trái → **Storage** → **Create Storage** → **Neon** → **Continue**.
2. **Region**: chọn **Singapore (Southeast)**, gần Việt Nam nhất. Tắt **Managed Better Auth**. Gói **Free** → **Continue**.
3. **Resource Name**: `web-khoa-hoc-db` → **Create** → **Continue**.
4. Màn hình **Connect a Project**: bấm **Skip**, lát nữa có project rồi nối.
5. Ở trang database, bấm **Open in Neon** → **SQL Editor**, dán nội dung file `db.sql` dưới đây → **Run**.

```sql
-- db.sql
CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  price INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO courses (slug, title, description, price) VALUES
  ('html-css', 'HTML CSS từ số 0', 'Dựng giao diện web đầu tiên của bạn.', 299000),
  ('javascript', 'JavaScript nền tảng', 'Hiểu JavaScript qua ví dụ thực tế.', 499000),
  ('nextjs', 'Next.js Fullstack', 'Xây và đưa một trang web lên Internet.', 899000)
ON CONFLICT (slug) DO NOTHING;
```

Kết quả mong đợi: ba tab `CREATE`, `CREATE`, `INSERT 3`.

**Bước 3. Lấy chuỗi kết nối.** Trong Neon bấm **Connect** → **Copy snippet**, tạo file `.env.local` ở gốc project:

```bash
DATABASE_URL="postgresql://..."
```

`create-next-app` đã đưa `.env*` vào `.gitignore`, file này không lên GitHub.

**Bước 4. Đọc dữ liệu.**

```ts
// app/lib/db.ts
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  throw new Error("Thiếu biến môi trường DATABASE_URL");
}

export const sql = neon(process.env.DATABASE_URL);
```

```ts
// app/lib/courses.ts
import { sql } from "./db";

export type Course = {
  id: number;
  slug: string;
  title: string;
  description: string;
  price: number;
};

export async function getCourses() {
  const rows = await sql`SELECT * FROM courses ORDER BY id`;
  return rows as Course[];
}

export async function getCourse(slug: string) {
  const rows = await sql`SELECT * FROM courses WHERE slug = ${slug}`;
  return rows[0] as Course | undefined;
}

export function formatPrice(price: number) {
  return price.toLocaleString("vi-VN") + "đ";
}
```

**Bước 5. Trang danh sách.**

```tsx
// app/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { formatPrice, getCourses } from "./lib/courses";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="mb-6 text-3xl font-bold">Khóa học lập trình</h1>
      <Suspense fallback={<p>Đang tải khóa học...</p>}>
        <CourseList />
      </Suspense>
    </main>
  );
}

async function CourseList() {
  const courses = await getCourses();

  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {courses.map((course) => (
        <li key={course.id} className="rounded-xl border p-4">
          <h2 className="text-lg font-semibold">{course.title}</h2>
          <p className="my-2 text-sm">{course.description}</p>
          <p className="mb-3 font-bold">{formatPrice(course.price)}</p>
          <Link href={`/courses/${course.slug}`} className="underline">
            Xem khóa học
          </Link>
        </li>
      ))}
    </ul>
  );
}
```

**Bước 6. Trang chi tiết và form mua.** `loading.tsx` là khung chờ hiện ra trong lúc đọc database.

```tsx
// app/courses/[slug]/loading.tsx
export default function Loading() {
  return <p className="p-6">Đang tải khóa học...</p>;
}
```

```tsx
// app/courses/[slug]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice, getCourse } from "@/app/lib/courses";
import OrderForm from "./OrderForm";

export default async function CoursePage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const course = await getCourse(slug);
  if (!course) notFound();

  return (
    <main className="mx-auto max-w-xl p-6">
      <Link href="/" className="underline">
        Tất cả khóa học
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{course.title}</h1>
      <p className="my-3">{course.description}</p>
      <p className="mb-6 text-xl font-bold">{formatPrice(course.price)}</p>
      <OrderForm courseId={course.id} />
    </main>
  );
}
```

```tsx
// app/courses/[slug]/OrderForm.tsx
"use client";

import { useState } from "react";

export default function OrderForm({ courseId }: { courseId: number }) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { name, email } = Object.fromEntries(new FormData(form));

    setSending(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, name, email }),
      });
      const data = await res.json();
      setMessage(data.message);
      if (res.ok) form.reset();
    } catch {
      setMessage("Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <label className="grid gap-1">
        Họ tên
        <input name="name" required className="rounded border p-2" />
      </label>
      <label className="grid gap-1">
        Email
        <input
          name="email"
          type="email"
          required
          className="rounded border p-2"
        />
      </label>
      <button
        disabled={sending}
        className="rounded bg-blue-700 p-3 font-semibold text-white disabled:opacity-50"
      >
        {sending ? "Đang gửi..." : "Đăng ký mua"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
```

**Bước 7. API.**

```ts
// app/api/courses/route.ts
import { getCourses } from "@/app/lib/courses";

export async function GET() {
  return Response.json(await getCourses());
}
```

```ts
// app/api/orders/route.ts
import * as z from "zod";
import { sql } from "@/app/lib/db";

z.config(z.locales.vi());

const orderSchema = z.object({
  courseId: z.number().int().positive(),
  name: z.string().trim().min(1, "Chưa nhập họ tên."),
  email: z.string().trim().toLowerCase().check(z.email("Email không hợp lệ.")),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = orderSchema.safeParse(body);
  if (!result.success) {
    return Response.json(
      { message: result.error.issues[0].message },
      { status: 400 },
    );
  }

  const { courseId, name, email } = result.data;

  // giá lấy từ bảng courses, không tin giá do trình duyệt gửi lên
  const rows = await sql`
    INSERT INTO orders (course_id, name, email, price)
    SELECT id, ${name}, ${email}, price FROM courses WHERE id = ${courseId}
    RETURNING id
  `;
  if (rows.length === 0) {
    return Response.json(
      { message: "Không tìm thấy khóa học." },
      { status: 404 },
    );
  }

  return Response.json(
    { message: `Đã nhận đơn số ${rows[0].id}.` },
    { status: 201 },
  );
}
```

Trong `app/layout.tsx`, đổi `lang="en"` thành `lang="vi"`, `title` thành `"Khóa học lập trình"`.

**Bước 8. Chạy thử.**

```bash
npm run dev
```

1. `http://localhost:3000`: thấy ba khóa học.
2. Mở **Next.js Fullstack**, điền form: "Đã nhận đơn số 1."
3. Nhập họ tên là một dấu cách: "Chưa nhập họ tên."
4. Trong Neon → **Tables** → `orders`: có đơn vừa tạo, giá `899000`.

Chạy `npm run build` trước khi đưa lên mạng. Đây chính là lệnh Vercel sẽ chạy, đỏ ở máy mình thì lên đó cũng đỏ.

### Áp dụng thực tế

Đây là khung của mọi web bán hàng: danh sách, chi tiết, đặt mua. Giá lấy từ bảng `courses` chứ không nhận từ trình duyệt, vì người dùng sửa được mọi thứ họ gửi lên. Muốn bán thật còn cần đăng nhập, thanh toán và trang quản lý đơn.

## Deploy lên Vercel

### Lý thuyết

**Deploy** là đưa code sang một máy luôn bật, có địa chỉ công khai. Vercel làm bốn việc: lấy code từ GitHub, `npm install`, `npm run build`, rồi đưa kết quả lên mạng.

File `.env.local` không lên GitHub, nên Vercel **không biết** `DATABASE_URL`. Biến môi trường phải khai báo riêng trên Vercel, theo từng môi trường:

| Môi trường      | Khi nào dùng                      |
| --------------- | --------------------------------- |
| **Production**  | bản khách hàng thấy, nhánh `main` |
| **Preview**     | bản xem thử của các nhánh khác    |
| **Development** | máy của mình                      |

Biến bắt đầu bằng `NEXT_PUBLIC_` sẽ nằm trong code gửi xuống trình duyệt, ai cũng đọc được. **Không bao giờ** đặt `NEXT_PUBLIC_DATABASE_URL`.

### Thực hành

**Bước 1. Đưa code lên GitHub.** Tạo repo trống tên `web-khoa-hoc` trên GitHub, rồi:

```bash
git init
git add .
git status
```

Nhìn danh sách, chắc chắn **không có** `.env.local`. Rồi:

```bash
git commit -m "feat: course shop"
git branch -M main
git remote add origin https://github.com/<tên-của-bạn>/web-khoa-hoc.git
git push -u origin main
```

**Bước 2. Tạo project trên Vercel.** Mở `vercel.com/new`, chọn repo `web-khoa-hoc` → **Import** → **Create Project**. Không thấy repo thì cấp quyền cho Vercel đọc repo đó trên GitHub. **Chưa bấm Deploy vội.**

**Bước 3. Nối database.** Mở tab mới, **Storage** → `web-khoa-hoc-db` → **Connect to Project**:

- **Project**: bấm chọn `web-khoa-hoc` trong danh sách.
- **Environments**: Production, Preview.
- **Create Database Branch For Deployment**: tích **Preview**. Mỗi bản xem thử có một bản sao database riêng.
- Bấm **Connect Project**.

Vercel tự thêm `DATABASE_URL`, xem ở project → **Environment Variables**.

**Bước 4. Deploy.** Quay lại tab đầu, bấm **Deploy**. Tài khoản bật xác thực hai lớp có thể bị hỏi mã 6 số. Chờ khoảng một phút, web có địa chỉ dạng `web-khoa-hoc-xxx.vercel.app`. Mở bằng điện thoại, đặt mua thử một khóa.

**Khi deploy đỏ:** project → **Deployments** → bấm bản lỗi → đọc **Build Logs** từ dưới lên. Quên bước 3 thì log ghi rõ:

```text
Error: Thiếu biến môi trường DATABASE_URL
Error: Failed to collect page data for /api/courses
```

Thêm hay đổi biến môi trường xong phải **deploy lại** thì bản mới mới nhận.

### Áp dụng thực tế

Lỗi "ở máy em chạy được" khi lên mạng phần lớn do ba thứ: thiếu biến môi trường, tên file sai chữ hoa chữ thường (máy Mac, Windows không phân biệt, Vercel có), và lỗi TypeScript mà `npm run dev` không chặn. Chạy `npm run build` trước khi push là bắt được phần lớn.

## CI/CD với GitHub và Vercel

### Lý thuyết

- **CI** (tích hợp liên tục): mỗi lần push, máy tự kiểm code.
- **CD** (triển khai liên tục): kiểm xong thì tự đưa lên mạng.

Nối Vercel với GitHub là có sẵn cả hai, **không cần viết GitHub Actions**:

| Mình làm            | Vercel tự làm                           |
| ------------------- | --------------------------------------- |
| push lên `main`     | build rồi thay bản production           |
| push lên nhánh khác | build một bản **preview** có link riêng |
| mở Pull Request     | ghi kết quả và link preview vào PR      |
| code lỗi            | báo đỏ, **bản production cũ vẫn chạy**  |

Giới hạn cần biết: Vercel chỉ chạy lệnh `build`. Nó bắt được lỗi TypeScript, **không tự chạy test**. Muốn chạy test thì thêm vào lệnh build (`"build": "npm test && next build"`) hoặc dùng GitHub Actions. Deploy Express lên VPS, hay cần nhiều bước kiểm, thì mới thật sự cần GitHub Actions.

### Thực hành

**Lần 1. Push thẳng `main`.** Trong `app/page.tsx` đổi tiêu đề thành `Khóa học lập trình web`:

```bash
git add .
git commit -m "feat: update heading"
git push
```

Mở **Deployments** trên Vercel: bản mới tự chạy. Chưa đến một phút sau, web đổi tiêu đề.

**Lần 2. Làm trên nhánh, xem thử rồi mới gộp.**

```bash
git switch -c feat/khuyen-mai
```

Đổi tiêu đề thành `Khóa học lập trình web, giảm giá Tết`:

```bash
git add .
git commit -m "feat: Tet sale heading"
git push -u origin feat/khuyen-mai
```

Lên GitHub bấm **Compare & pull request** → **Create pull request**. Chờ Vercel ghi link preview vào PR, mở link:

1. Bản preview có tiêu đề mới, web chính vẫn tiêu đề cũ.
2. Đặt mua thử trên preview. Mở `orders` của nhánh `main` trong Neon: **không có** đơn này, vì preview dùng bản sao database.
3. Gửi link preview cho người chưa đăng nhập Vercel: họ bị đưa tới trang đăng nhập. Mặc định preview không công khai.

**Lần 3. Cố tình làm hỏng.** Vẫn ở nhánh này, thêm vào `app/page.tsx`, ngay dưới các dòng `import`:

```tsx
const loi: number = "abc";
```

Push lên: PR báo **Vercel: failed**, web chính vẫn chạy bình thường. Xóa dòng đó, push lại, PR xanh. Bấm mũi tên cạnh nút merge, chọn **Squash and merge**, web chính tự cập nhật.

```bash
git switch main
git pull
```

**Lỡ đưa bản hỏng lên production:**

```bash
git revert HEAD --no-edit
git push
```

Lệnh này tạo một commit đảo ngược commit cuối, Vercel deploy lại như thường. Nếu lúc nãy chọn **Create a merge commit** thì commit cuối là commit gộp, phải viết `git revert -m 1 HEAD --no-edit`.

### Áp dụng thực tế

Các công ty làm đúng nhịp này: không ai push thẳng `main`, mỗi việc một nhánh, đồng nghiệp xem link preview rồi mới gộp. Đồ án nhóm nên làm vậy ngay, vừa đỡ ghi đè code của nhau vừa có lịch sử PR để cho nhà tuyển dụng xem.

## Tên miền, DNS và HTTPS

### Lý thuyết

Máy tính tìm nhau bằng địa chỉ IP, còn người nhớ tên. **DNS** là danh bạ đổi tên thành địa chỉ.

Có hai vai trò hay bị tưởng là một:

| Vai trò                     | Làm gì                              | Ví dụ             |
| --------------------------- | ----------------------------------- | ----------------- |
| **Nhà đăng ký** (registrar) | bán tên miền, gia hạn hằng năm      | Namecheap, Tenten |
| **Nhà quản lý DNS**         | giữ các bản ghi trỏ tên miền đi đâu | Cloudflare        |

Mua ở đâu thì mặc định quản lý DNS ở đó, nhưng **tách ra được**. Thứ nối hai bên là **name server**: ở nơi mua, ta khai "muốn biết bản ghi thì hỏi Cloudflare". Từ lúc đó mọi bản ghi tạo ở Cloudflare, bản ghi còn lại ở nơi mua không còn tác dụng.

Ví dụ thật là `doteam.me`: mua ở Namecheap, name server là `keanu.ns.cloudflare.com` và `nataly.ns.cloudflare.com`.

```text
Người dùng gõ khoahoc.doteam.me
  └► name server của doteam.me là ai?       → Cloudflare   (khai ở Namecheap / Tenten)
      └► Cloudflare: khoahoc trỏ đi đâu?    → CNAME xxx.vercel-dns-017.com
          └► Vercel: tên này là project nào? → web-khoa-hoc
```

| Bản ghi   | Trỏ tới      | Dùng cho                           |
| --------- | ------------ | ---------------------------------- |
| **A**     | địa chỉ IP   | tên miền gốc `doteam.me`           |
| **CNAME** | một tên khác | tên miền phụ `khoahoc.doteam.me`   |
| **TXT**   | một đoạn chữ | xác minh chủ sở hữu, chống thư giả |

**HTTPS** mã hóa dữ liệu giữa trình duyệt và server, cần **chứng chỉ SSL**. Vercel tự xin và tự gia hạn chứng chỉ, miễn phí, sau khi DNS trỏ đúng.

### Thực hành

Với `doteam.me`, Bước 1 và Bước 2 **đã làm xong từ trước**, chỉ mở ra giảng. Học viên có tên miền mới thì làm đủ năm bước.

Phần này dùng tên miền phụ `khoahoc.doteam.me`, vì `doteam.me` và `www.doteam.me` đang chạy web khác. **Không sửa, không xóa các bản ghi đang có.**

**Bước 1. Thêm tên miền vào Cloudflare.** Đăng nhập `dash.cloudflare.com` → **Domains** → **Onboard a domain** → nhập `doteam.me` → chọn gói **Free**. Tên miền đang chạy web hay email thì so lại danh sách bản ghi Cloudflare quét được với nơi cũ, thiếu thì thêm vào. Cloudflare đưa ra **hai name server**, để nguyên tab này.

**Bước 2. Khai name server ở nơi mua.** Chọn đúng một cách, theo nơi mình mua. Cả hai cách đều phải **tắt DNSSEC** ở nơi mua trước, nếu đang bật. Chép dán name server, đừng gõ tay.

**Cách 1: mua ở Namecheap**

1. Đăng nhập Namecheap → **Domain List** → **Manage** ở dòng tên miền.
2. Mục **Nameservers**: chọn **Custom DNS**.
3. Dán hai name server của Cloudflare vào hai ô.
4. Bấm **dấu tích xanh** để lưu. Quên dấu này là chưa lưu.

**Cách 2: mua ở Tenten**

1. Đăng nhập `id.tenten.vn` → **Quản lý dịch vụ** → **Tên miền**.
2. Cột **Thao tác** ở dòng tên miền → **Cài đặt NS**.
3. Chọn cấu hình name server **bên ngoài hệ thống Tenten**, dán hai name server của Cloudflare.
4. Lưu lại. Tenten ghi thời gian cập nhật là 30 phút đến 1 giờ.

Tên miền đuôi `.vn` cần khai và xác minh thông tin người đăng ký, làm trước buổi demo.

Quay lại Cloudflare chờ tên miền chuyển sang **Active**. Thường mất vài phút đến vài giờ, có khi 24 đến 48 giờ. Kiểm tra từ máy mình (chạy được trên cả Windows và Mac):

```bash
nslookup -type=ns doteam.me
```

Kết quả mong đợi: hai name server có đuôi `ns.cloudflare.com`.

**Bước 3. Khai tên miền ở Vercel.** Project `web-khoa-hoc` → **Domains** → **Add Existing** → nhập `khoahoc.doteam.me` → giữ **Production** → **Add Domain**. Vercel báo **Invalid Configuration**, đúng như dự kiến vì chưa có bản ghi. Bấm vào chữ đó để xem bản ghi cần tạo:

| Type  | Name    | Value                                 | Proxy    |
| ----- | ------- | ------------------------------------- | -------- |
| CNAME | khoahoc | `bc80f8e392a93534.vercel-dns-017.com` | Disabled |

Giá trị này **mỗi project một khác**, chép từ màn hình của mình.

**Bước 4. Tạo bản ghi ở Cloudflare.** Chọn `doteam.me` → **DNS** → **Records** → **Add record**:

- **Type**: `CNAME`
- **Name**: `khoahoc`
- **Target**: giá trị Vercel đưa
- **Proxy status**: **tắt**, đám mây màu xám, chữ **DNS only**
- **Save**

Để đám mây cam thì Cloudflare đứng giữa người dùng và Vercel, dễ gây lỗi chứng chỉ hoặc chuyển hướng vòng lặp.

**Bước 5. Kiểm tra.**

```bash
nslookup khoahoc.doteam.me
```

Quay lại Vercel bấm nút tải lại ở dòng tên miền: chuyển thành **Valid Configuration**. Chờ thêm một chút để Vercel cấp chứng chỉ, rồi mở `https://khoahoc.doteam.me`. Bấm biểu tượng cạnh thanh địa chỉ để xem chứng chỉ. Mở bằng `http://` cũng tự chuyển sang `https://`.

Dùng tên miền gốc thay vì tên miền phụ thì làm y hệt, chỉ khác là Vercel yêu cầu bản ghi **A** với Name là `@`.

### Áp dụng thực tế

Một tên miền dùng cho nhiều project: `doteam.me` đang có `movie`, `www` và giờ thêm `khoahoc`, mỗi tên phụ một bản ghi. Khách đã có tên miền ở Tenten thì không cần chuyển nhà đăng ký, chỉ đổi name server. Quên gia hạn là mất tên miền, nên bật tự động gia hạn và dùng email còn đăng nhập được.

## Performance và monitoring

### Lý thuyết

Web lên mạng rồi thì cần trả lời ba câu: có nhanh không, có đang sống không, lỗi ở đâu.

**Nhanh:**

- **Đặt server gần database.** Mỗi câu SQL là một chuyến đi về. Vercel mặc định chạy ở Mỹ (`iad1`), database của ta ở Singapore.
- **Cache.** Danh sách khóa học cả ngày mới đổi một lần, không cần đọc database mỗi lượt xem. `"use cache"` giữ lại kết quả, `cacheLife` quy định giữ bao lâu.

Đơn hàng, thông tin cá nhân thì **không cache** kiểu này, vì mỗi người một dữ liệu.

**Sống và lỗi:**

| Cần biết                       | Công cụ                                    |
| ------------------------------ | ------------------------------------------ |
| Lỗi gì vừa xảy ra              | **Logs** trên Vercel, `instrumentation.ts` |
| Web và database còn sống       | đường dẫn `/api/health`                    |
| Bao nhiêu người xem            | Vercel **Analytics**                       |
| Người thật thấy nhanh hay chậm | Vercel **Speed Insights**                  |

Log cho máy đọc nên viết dạng JSON. **Không log** mật khẩu, token, chuỗi kết nối.

### Thực hành

**Bước 1. Đo trước.** Mở `/api/courses` trên web thật, DevTools → **Network** → cột **Time**, tải lại năm lần và ghi lại.

**Bước 2. Chuyển server về Singapore.** Tạo `vercel.json` ở gốc project:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "regions": ["sin1"]
}
```

Push lên, đo lại. Trong **Response Headers**, `x-vercel-id` có `sin1` là đúng.

**Bước 3. Cache danh sách khóa học.** Sửa `app/lib/courses.ts`:

```ts
// app/lib/courses.ts
import { cacheLife } from "next/cache";
import { sql } from "./db";

export type Course = {
  id: number;
  slug: string;
  title: string;
  description: string;
  price: number;
};

export async function getCourses() {
  "use cache";
  cacheLife("minutes"); // cứ khoảng 1 phút đọc lại database

  const rows = await sql`SELECT * FROM courses ORDER BY id`;
  return rows as Course[];
}

export async function getCourse(slug: string) {
  const rows = await sql`SELECT * FROM courses WHERE slug = ${slug}`;
  return rows[0] as Course | undefined;
}

export function formatPrice(price: number) {
  return price.toLocaleString("vi-VN") + "đ";
}
```

Chạy `npm run build`: dòng `/` chuyển từ `◐` sang `○`, có cột **Revalidate** `1m`. Push lên, đo lại lần nữa.

Số đo khi chuẩn bị bài, từ Việt Nam, giá trị ở giữa của mỗi lượt đo:

| Bản                 | Thời gian phản hồi |
| ------------------- | ------------------ |
| Server ở Mỹ         | khoảng 0,81 giây   |
| Server ở Singapore  | khoảng 0,42 giây   |
| Singapore, có cache | khoảng 0,15 giây   |

Đổi lại: sửa giá trong database thì khoảng một đến hai phút sau trang danh sách mới đổi. Đơn hàng vẫn lấy giá thật tại lúc mua.

**Bước 4. Health check và theo dõi lỗi.**

```ts
// app/api/health/route.ts
import { connection } from "next/server";
import { sql } from "@/app/lib/db";

export async function GET() {
  await connection(); // chạy lại ở mỗi request, không lấy kết quả lúc build

  try {
    await sql`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check lỗi:", error);
    return Response.json({ status: "error" }, { status: 503 });
  }
}
```

```ts
// instrumentation.ts
import type { Instrumentation } from "next";

// Next.js tự gọi hàm này mỗi khi server có lỗi không ai bắt
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  console.error(
    JSON.stringify({
      event: "server_error",
      message: error instanceof Error ? error.message : String(error),
      method: request.method,
      path: request.path,
      route: context.routePath,
    }),
  );
};
```

Tạo tạm một API luôn lỗi để thử:

```ts
// app/api/thu-loi/route.ts
import { connection } from "next/server";

export async function GET() {
  await connection();
  throw new Error("Lỗi thử để xem log");
}
```

**Bước 5. Analytics và Speed Insights.**

```bash
npm install @vercel/analytics @vercel/speed-insights
```

`app/layout.tsx` hoàn chỉnh:

```tsx
// app/layout.tsx
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "vietnamese"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: "Khóa học lập trình",
  description: "Học lập trình web từ số 0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
```

Trên Vercel, project → **Analytics** → **Enable** → gói **Hobby** → **Enable**. Push code lên rồi kiểm tra:

1. `/api/health`: `{"status":"ok"}`.
2. `/api/thu-loi`: lỗi `500`. Mở **Logs** trên Vercel, tìm `server_error`: thấy thông báo lỗi, method và đường dẫn.
3. Mở vài trang bằng điện thoại, đợi khoảng một phút rồi tải lại trang **Analytics** và **Speed Insights**. Trình chặn quảng cáo có thể chặn số đo.

Xóa thư mục `app/api/thu-loi`, push lần cuối.

### Áp dụng thực tế

Người dùng ít khi báo lỗi, họ chỉ bỏ đi. Web thật nên có thêm dịch vụ gọi `/api/health` vài phút một lần và nhắn khi web chết (UptimeRobot), và dịch vụ gom lỗi có cảnh báo (Sentry), chỉ cần gửi lỗi tới đó trong `onRequestError`. Có web chạy ở tên miền riêng, có HTTPS và có số liệu người xem, đồ án khác hẳn một link GitHub.
