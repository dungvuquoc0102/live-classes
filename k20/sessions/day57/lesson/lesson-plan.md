# Buổi 57: Gửi email, quên mật khẩu, rate limiting, bảo mật và Swagger

## Hoàn thiện validate và error handler

### Lý thuyết

Buổi trước `validate` đã chặn được dữ liệu sai, nhưng route vẫn đọc `req.body` cũ. Vì vậy phần **làm sạch** của Zod chưa có tác dụng: `trim`, `toLowerCase`, đổi chuỗi thành số, bỏ trường lạ đều bị mất.

```js
const result = registerSchema.safeParse({
  email: "  LAN@Example.com ",
  password: "12345678",
  role: "admin",
});

console.log(result.data);
// { email: 'lan@example.com', password: '12345678' }
```

Phải dùng `result.data`. Nhưng không gán `req[source] = result.data` được, vì trong Express 5 `req.query` chỉ đọc. Cách chung cho cả ba nguồn: cất vào một thuộc tính mới, `req.validated`.

Error handler cũng có ba chỗ cần sửa:

| Đang viết                | Vấn đề                                             | Sửa thành            |
| ------------------------ | -------------------------------------------------- | -------------------- |
| `req.headersSent`        | `req` không có thuộc tính này, luôn là `undefined` | `res.headersSent`    |
| `logger.level = "error"` | sau lỗi đầu tiên, log `info` của cả server bị tắt  | xóa dòng này         |
| `.json("Có lỗi...")`     | lúc trả chuỗi, lúc trả object, frontend khó đọc    | `.json({ message })` |

### Thực hành

Tiếp tục project `express-api`.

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

Tên hàm đổi từ `errorHanlder` thành `errorHandler`, nhớ sửa cả chỗ import và `app.use` trong `src/server.js`. Trong file đó xóa luôn bốn dòng `console.log` thử `bcrypt`, `md5` và hai import đi kèm.

Trong `src/router/auth.route.js`, route `/register` và `/login` đổi dòng đầu:

```js
const { email, password } = req.validated.body;
```

Trong `src/router/product.route.js`, route danh sách đổi thành `const { page = 1, limit = 5, q = "" } = req.validated.query;`. Route `PATCH` đang có bốn nhánh `if`, giờ chỉ còn:

```js
router.patch(
  "/:id",
  adminOnly,
  validate(idSchema, "params"),
  validate(productPatchSchema),
  async (req, res) => {
    const [product] = await db
      .update(products)
      .set(req.validated.body)
      .where(eq(products.id, req.validated.params.id))
      .returning();
    if (!product) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    res.json(product);
  },
);
```

Kiểm tra: đăng ký bằng `"  LAN@Example.com "`, rồi đăng nhập bằng `lan@example.com`. Kết quả mong đợi: đăng nhập được.

### Áp dụng thực tế

Đăng ký `Lan@example.com` rồi đăng nhập `lan@example.com` không được là lỗi người dùng gặp thật. Bỏ trường lạ cũng là lớp bảo vệ: gửi thêm `role: "admin"` khi đăng ký không có tác dụng.

## Gửi email với Nodemailer

### Lý thuyết

Server gửi email qua giao thức **SMTP**: ta đưa thư cho một máy chủ gửi thư (Gmail, Resend, SES...), máy chủ đó chuyển tới người nhận. Thư viện **Nodemailer** lo phần kết nối.

Gửi email chậm và có thể thất bại. Đăng ký đã thành công thì **không được báo lỗi chỉ vì thư chưa gửi được**. Vì vậy gọi hàm gửi mà không `await`, và **bắt buộc có `.catch`**: Promise lỗi mà không ai bắt sẽ làm sập server.

| Cách viết               | Người dùng chờ thư gửi xong | Thư lỗi thì sao                 |
| ----------------------- | --------------------------- | ------------------------------- |
| `await sendMail()`      | có                          | API trả 500 dù tài khoản đã tạo |
| `sendMail()`            | không                       | server sập                      |
| `sendMail().catch(...)` | không                       | ghi log, server vẫn chạy        |

Khi học dùng **Ethereal**: hộp thư giả, nhận thư nhưng không gửi tới ai.

### Thực hành

```bash
npm install nodemailer
```

p thư thử, chép thông tin vào `.env`. Tạo thêm `.env.example` có tên biến nhưng không có giá trị thật để đưa lên git:

```bash
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
APP_URL=http://localhost:8080
```

```js
// thêm vào envSchema trong src/env.js
SMTP_HOST: z.string().min(1),
SMTP_PORT: z.coerce.number().int().default(587),
SMTP_USER: z.string().min(1),
SMTP_PASS: z.string().min(1),
MAIL_FROM: z.string().default("Shop <no-reply@example.com>"),
APP_URL: z.url().default("http://localhost:8080"),
```

```js
// src/email/mailer.js
import nodemailer from "nodemailer";
import env from "../env.js";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
Vào `https://ethereal.email/create` tạo hộ
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

export function sendWelcomeEmail(to) {
  return transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: "Chào mừng bạn đến với Shop",
    text: `Tài khoản ${to} đã được tạo thành công.`,
  });
}

export function sendResetEmail(to, token) {
  const link = `${env.APP_URL}/reset-password.html?token=${token}`;
  return transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: "Đặt lại mật khẩu",
    text: `Mở link sau để đặt lại mật khẩu, link có hạn 15 phút:\n${link}`,
    html: `<p>Link có hạn 15 phút:</p><p><a href="${link}">Đặt lại mật khẩu</a></p>`,
  });
}
```

Trong route `/register`, thêm ngay trước `res.status(201)`:

```js
// đầu file: import { sendResetEmail, sendWelcomeEmail } from "../email/mailer.js";
sendWelcomeEmail(user.email).catch((err) =>
  req.log.error({ err }, "Không gửi được email chào mừng"),
);
```

Đăng ký một email mới. Kết quả mong đợi: API trả `201` ngay, thư xuất hiện ở `https://ethereal.email/messages`. Đổi sai `SMTP_PASS`, khởi động lại rồi đăng ký email khác: vẫn `201`, log có dòng lỗi. Nhớ đổi lại cho đúng.

### Áp dụng thực tế

Email chào mừng, xác nhận đơn hàng, hóa đơn đều gửi theo cách này. Dùng thật cần dịch vụ gửi thư và tên miền đã cấu hình SPF, DKIM, không thì thư vào spam. Hệ thống nhiều thư thì đưa vào hàng đợi (queue) để gửi lại khi lỗi.

## Quên mật khẩu

### Lý thuyết

Luồng gồm hai bước:

```text
1. POST /auth/forgot-password  { email }
   Server tạo token ngẫu nhiên, lưu hash, gửi link qua email.

2. POST /auth/reset-password   { token, password }
   Server tìm token, đổi mật khẩu, xóa token, đăng xuất mọi thiết bị.
```

Bốn nguyên tắc:

- **Token ngẫu nhiên, dùng một lần, có hạn.** Lưu dạng hash giống refresh token buổi 54: lộ database cũng không dùng được.
- **Luôn trả cùng một câu** dù email có tồn tại hay không. Trả "email không tồn tại" là giúp người lạ dò được ai có tài khoản.
- **Xóa hết refresh token** khi đổi mật khẩu. Người đổi mật khẩu có thể vì nghi bị lộ, phải đẩy kẻ xấu ra.
- **Không gửi mật khẩu qua email.** Server chỉ có hash, cũng không biết mật khẩu cũ là gì.

### Thực hành

Thêm bảng vào `src/db/schema.js`:

```js
export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
```

```bash
npx drizzle-kit generate --name add-password-resets
npx drizzle-kit migrate
```

Thêm vào `validation/schemas.js`, dùng lại luật đã viết:

```js
export const forgotSchema = registerSchema.pick({ email: true });

export const resetSchema = z.object({
  token: z.string().length(64, "Link không hợp lệ."),
  password: registerSchema.shape.password,
});
```

Thêm vào `src/router/auth.route.js` (import thêm `randomBytes` từ `node:crypto`, `passwordResets`, `forgotSchema`, `resetSchema`):

```js
const RESET_MAX_AGE = 15 * 60 * 1000;

router.post("/forgot-password", validate(forgotSchema), async (req, res) => {
  const { email } = req.validated.body;
  const [user] = await db.select().from(users).where(eq(users.email, email));

  if (user) {
    const token = randomBytes(32).toString("hex");
    await db.delete(passwordResets).where(eq(passwordResets.userId, user.id));
    await db.insert(passwordResets).values({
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
    .delete(passwordResets)
    .where(eq(passwordResets.tokenHash, hashToken(token)))
    .returning();
  if (!reset || reset.expiresAt < new Date()) {
    return res.status(400).json({ message: "Link đã dùng hoặc hết hạn." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, reset.userId));
    await tx
      .delete(refreshTokens)
      .where(eq(refreshTokens.userId, reset.userId));
  });

  res.json({ message: "Đã đổi mật khẩu, mời đăng nhập lại." });
});
```

`transaction` bảo đảm hai việc cùng xong hoặc cùng không: không có chuyện đổi mật khẩu rồi mà thiết bị cũ vẫn đăng nhập.

Trang đặt lại mật khẩu, viết JavaScript ở file riêng (phần bảo mật bên dưới sẽ giải thích vì sao):

```html
<!-- public/reset-password.html -->
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <title>Đặt lại mật khẩu</title>
  </head>
  <body>
    <h1>Đặt lại mật khẩu</h1>
    <form id="form">
      <input id="password" type="password" placeholder="Mật khẩu mới" />
      <button>Đổi mật khẩu</button>
    </form>
    <p id="msg"></p>
    <script src="reset-password.js"></script>
  </body>
</html>
```

```js
// public/reset-password.js
const token = new URLSearchParams(location.search).get("token") ?? "";
const msg = document.querySelector("#msg");

document.querySelector("#form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = document.querySelector("#password").value;

  const res = await fetch("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
  const data = await res.json();

  msg.textContent =
    data.fieldErrors?.password?.[0] ??
    data.fieldErrors?.token?.[0] ??
    data.message;
});
```

Ca thử và kết quả mong đợi:

1. Gọi `forgot-password` với email có thật và email không có: cùng `200`, cùng một câu. Chỉ email thật nhận được thư.
2. Mở link trong thư, nhập `123`: báo mật khẩu ít nhất 8 ký tự.
3. Nhập mật khẩu mới hợp lệ: "Đã đổi mật khẩu". Đăng nhập mật khẩu cũ `401`, mật khẩu mới `200`.
4. Bấm đổi lần nữa bằng link cũ: "Link đã dùng hoặc hết hạn."
5. Gọi `/auth/refresh` bằng cookie của thiết bị đăng nhập từ trước: `401`.

### Áp dụng thực tế

Xác minh email khi đăng ký và mời thành viên vào nhóm dùng đúng luồng này, chỉ khác việc làm sau khi token đúng. Đây cũng là chức năng nhà tuyển dụng hay hỏi, vì trả lời được bốn nguyên tắc trên là hiểu về bảo mật tài khoản.

## Rate limiting và bảo mật

### Lý thuyết

**Rate limiting** giới hạn số request từ một IP trong một khoảng thời gian, quá mức trả `429`. Không có nó, kẻ xấu thử hàng nghìn mật khẩu vào `/auth/login`, hoặc bấm quên mật khẩu liên tục để làm đầy hộp thư người khác.

Các lớp bảo vệ khác:

| Nguy cơ                               | Cách chặn                                         |
| ------------------------------------- | ------------------------------------------------- |
| SQL injection                         | Drizzle / tham số `$1`, không nối chuỗi (buổi 52) |
| Lộ mật khẩu                           | bcrypt, không trả `passwordHash` (buổi 54)        |
| Dữ liệu rác, trường lạ                | Zod, dùng `req.validated`                         |
| Thiếu header bảo mật                  | `helmet`                                          |
| Body quá lớn                          | `express.json({ limit: "10kb" })`                 |
| Trang web khác gọi API từ trình duyệt | `cors` chỉ cho origin của mình                    |
| Thư viện có lỗ hổng                   | `npm audit`, cập nhật định kỳ                     |

**`helmet`** thêm các header bảo mật. Header quan trọng nhất là `Content-Security-Policy`: trình duyệt chỉ chạy file JavaScript từ chính server mình, **không chạy code viết thẳng trong `<script>`**. Vì vậy trang ở trên phải tách `reset-password.js`.

**CORS** là luật của **trình duyệt**, không chặn được `curl`, nên không thay cho đăng nhập và phân quyền.

### Thực hành

```bash
npm install helmet express-rate-limit cors
```

```js
// src/middleware/rate-limit.js
import { rateLimit } from "express-rate-limit";

const options = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Bạn thao tác quá nhiều, thử lại sau 15 phút" },
};

export const apiLimiter = ratLimit({ ...options, limit: 300 });

export const authLimiter = rateLimit({
  ...options,
  limit: 5,
  skipSuccessfulRequests: true, // chỉ đếm lần thất bại
});

// forgot-password luôn trả 200 nên phải đếm cả lần thành công
export const emailLimiter = rateLimit({ ...options, limit: 3 });
```

Thêm `CLIENT_URL: z.url().default("http://localhost:5173"),` vào `envSchema`, rồi sửa `src/server.js`. Thứ tự middleware là điều cần giảng:

```js
// thêm vào src/server.js
import cors from "cors";
import helmet from "helmet";
import {
  apiLimiter,
  authLimiter,
  emailLimiter,
} from "./middleware/rate-limit.js";

// ngay sau pinoHttp
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "10kb" })); // thay express.json() cũ

// trước app.use("/products", ...) và app.use("/auth", ...)
app.use(apiLimiter);
app.use(["/auth/login", "/auth/register"], authLimiter);
app.use("/auth/forgot-password", emailLimiter);
```

Khởi động lại server rồi gọi đăng nhập sai sáu lần:

```bash
for i in 1 2 3 4 5 6; do curl -s -w " %{http_code}\n" -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"email":"lan@example.com","password":"sai"}'; done
```

Kết quả mong đợi: năm lần `401`, lần sáu `429`. Đăng nhập và đăng ký dùng chung một bộ đếm; khởi động lại server là đếm lại từ đầu. Gọi `forgot-password` bốn lần: lần thứ tư `429`.

Xem header: `curl -I http://localhost:8080/products` có `Content-Security-Policy`, `RateLimit`, và không còn `X-Powered-By`.

### Áp dụng thực tế

Bộ đếm mặc định nằm trong bộ nhớ: khởi động lại là mất, chạy nhiều server thì mỗi server đếm riêng, khi đó dùng Redis. Sau proxy (Render, Nginx) cần `app.set("trust proxy", 1)`, không thì mọi người bị tính chung một IP. Frontend ở domain khác muốn hiện ảnh trong `/uploads` thì phải nới `crossOriginResourcePolicy` của `helmet` cho riêng đường dẫn đó.

## API Documentation với Swagger

### Lý thuyết

Người làm frontend cần biết: có API nào, gửi gì, nhận gì, lỗi nào. Hỏi miệng hay viết file Word sẽ lỗi thời ngay.

**OpenAPI** là chuẩn mô tả API bằng một object JSON. **Swagger UI** biến object đó thành trang web đọc được và **bấm gọi thử** được.

Phần mô tả request body không viết tay: Zod 4 có `z.toJSONSchema()` đổi schema đã viết thành JSON Schema. Sửa luật validate là tài liệu đổi theo. Danh sách đường dẫn thì vẫn phải tự khai báo.

### Thực hành

```bash
npm install swagger-ui-express
```

```js
// src/docs/openapi.js
import * as z from "zod";
import {
  forgotSchema,
  loginSchema,
  productSchema,
  registerSchema,
  resetSchema,
} from "../../validation/schemas.js";

const jsonBody = (schema) => ({
  required: true,
  content: {
    "application/json": { schema: z.toJSONSchema(schema, { io: "input" }) },
  },
});

// mô tả nhanh các mã trả về: responses({ 200: "OK", 400: "Dữ liệu sai" })
const responses = (codes) =>
  Object.fromEntries(
    Object.entries(codes).map(([code, description]) => [code, { description }]),
  );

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
        requestBody: jsonBody(registerSchema),
        responses: responses({
          201: "Đã tạo",
          400: "Dữ liệu sai",
          409: "Email đã dùng",
        }),
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Đăng nhập",
        requestBody: jsonBody(loginSchema),
        responses: responses({
          200: "Trả accessToken",
          401: "Sai email hoặc mật khẩu",
          429: "Thử quá nhiều lần",
        }),
      },
    },
    "/auth/forgot-password": {
      post: {
        tags: ["Auth"],
        summary: "Gửi link đặt lại mật khẩu",
        requestBody: jsonBody(forgotSchema),
        responses: responses({ 200: "Luôn trả cùng một câu" }),
      },
    },
    "/auth/reset-password": {
      post: {
        tags: ["Auth"],
        summary: "Đặt lại mật khẩu",
        requestBody: jsonBody(resetSchema),
        responses: responses({ 200: "Đã đổi", 400: "Link sai hoặc hết hạn" }),
      },
    },
    "/products": {
      get: {
        tags: ["Products"],
        summary: "Danh sách sản phẩm",
        parameters: [
          { in: "query", name: "page", schema: { type: "integer" } },
          { in: "query", name: "limit", schema: { type: "integer" } },
          { in: "query", name: "q", schema: { type: "string" } },
        ],
        responses: responses({ 200: "OK" }),
      },
      post: {
        tags: ["Products"],
        summary: "Thêm sản phẩm (admin)",
        security: bearer,
        requestBody: jsonBody(productSchema),
        responses: responses({
          201: "Đã tạo",
          401: "Chưa đăng nhập",
          403: "Không đủ quyền",
        }),
      },
    },
    "/products/{id}/image": {
      post: {
        tags: ["Products"],
        summary: "Tải ảnh sản phẩm (admin)",
        security: bearer,
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "integer" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: { image: { type: "string", format: "binary" } },
              },
            },
          },
        },
        responses: responses({ 200: "OK", 400: "File sai" }),
      },
    },
  },
};
```

`src/server.js` hoàn chỉnh sau cả buổi:

```js
// src/server.js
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

app.listen(env.PORT, () => {
  logger.info(`Server is running on http://localhost:${env.PORT}`);
});
```

Mở `http://localhost:8080/docs/`. Gọi `POST /auth/login` bằng nút **Try it out** với tài khoản admin, chép `accessToken`, bấm **Authorize** dán vào, rồi gọi `POST /products`. Kết quả mong đợi: `201`. Không bấm Authorize: `401`.

Đổi `min(8)` thành `min(10)` trong `registerSchema`, tải lại trang: tài liệu đổi theo (xem tab **Schema**). Nhớ đổi lại.

### Áp dụng thực tế

Đội frontend và mobile đọc `/docs` để làm song song, có thể sinh sẵn kiểu TypeScript từ OpenAPI. API nội bộ thì tắt `/docs` trên production hoặc đặt sau đăng nhập. Đưa link `/docs` vào README của đồ án cũng giúp nhà tuyển dụng thử API ngay, không cần cài Postman.
