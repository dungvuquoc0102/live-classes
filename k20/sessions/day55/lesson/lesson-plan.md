# Buổi 55: Advanced Backend với Express.js

## Validation với Zod

### Lý thuyết

Buổi 54 API đã biết **ai** đang gọi (authentication) và **được làm gì** (authorization). Còn thiếu một câu hỏi: **dữ liệu gửi lên có đúng không?** Hiện tại gửi `price: "abc"` là database báo lỗi và server trả `500`, gửi thiếu `password` là `bcrypt` văng lỗi.

Nguyên tắc: **không tin bất cứ thứ gì từ client** (`body`, `query`, `params`). Kiểm tra ở frontend chỉ giúp người dùng đỡ gõ sai, ai cũng gọi thẳng API bằng `curl` được.

**Zod** cho ta mô tả dữ liệu hợp lệ bằng một **schema**:

- `safeParse(data)` không ném lỗi, trả `{ success, data }` hoặc `{ success, error }`.
- `data` là dữ liệu **đã làm sạch**: trường lạ bị bỏ đi (gửi thêm `id: 999` không có tác dụng), chuỗi đã `trim`. Phải dùng `data`, không dùng lại `req.body`.
- `z.coerce.number()` đổi chuỗi thành số, cần cho `query` và `params` vì chúng luôn là chuỗi.

Viết một middleware `validate` dùng chung, route chỉ việc khai báo schema. Trong Express 5, `req.query` chỉ đọc được, nên ta đặt kết quả vào `res.locals`.

### Thực hành

Tiếp tục project `express-api` buổi 54. Sửa ba chỗ trước khi chạy:

1. `src/router/auth.route.js` đang import `startSession` hai lần: xóa dòng `import { startSession } from "../auth/session.js";`.
2. `src/auth/session.js`: sửa `from "../db"` thành `from "../db.js"` (ES Modules bắt buộc có đuôi file).
3. Cài `cookie-parser`, trong `src/server.js` thêm `import cookieParser from "cookie-parser";` và `app.use(cookieParser());` trước các router.

```bash
npm install cookie-parser zod
```

```js
// src/validation/schemas.js
import { z } from "zod";

z.config(z.locales.vi()); // thông báo lỗi mặc định bằng tiếng Việt

const email = z
  .string()
  .trim()
  .toLowerCase()
  .check(z.email("Email không hợp lệ"));

export const registerSchema = z.object({
  email,
  password: z
    .string()
    .min(8, "Mật khẩu ít nhất 8 ký tự")
    .refine((value) => Buffer.byteLength(value) <= 72, "Mật khẩu quá dài"),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Thiếu mật khẩu"),
});

export const productSchema = z.object({
  title: z.string().trim().min(1, "Thiếu tên sản phẩm").max(200),
  price: z.number().int("Giá phải là số nguyên").positive("Giá phải lớn hơn 0"),
});

export const productPatchSchema = productSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Cần ít nhất một trường");

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(5),
  q: z.string().max(100).default(""),
});

export const idSchema = z.object({
  id: z.coerce.number().int().positive(),
});
```

```js
// src/middleware/validate.js
import { z } from "zod";

export function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const { formErrors, fieldErrors } = z.flattenError(result.error);
      return res
        .status(400)
        .json({ message: "Dữ liệu không hợp lệ", formErrors, fieldErrors });
    }
    res.locals[source] = result.data;
    next();
  };
}
```

Gắn vào `/register` và `/login`, chỉ đổi hai dòng đầu của mỗi route:

```js
// src/router/auth.route.js
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../validation/schemas.js";

router.post("/register", validate(registerSchema), async (req, res) => {
  const { email, password } = res.locals.body;
  // ...phần còn lại giữ nguyên
});

router.post("/login", validate(loginSchema), async (req, res) => {
  const { email, password } = res.locals.body;
  // ...phần còn lại giữ nguyên
});
```

Thay ba route `GET /`, `POST /`, `PATCH /:id` của sản phẩm. `PATCH` từ bốn nhánh `if` còn một câu lệnh:

```js
// src/router/product.route.js
import { validate } from "../middleware/validate.js";
import {
  idSchema,
  listQuerySchema,
  productPatchSchema,
  productSchema,
} from "../validation/schemas.js";

router.get("/", validate(listQuerySchema, "query"), async (req, res) => {
  const { page, limit, q } = res.locals.query;
  const result = await db
    .select({ title: products.title, price: products.price })
    .from(products)
    .where(ilike(products.title, `%${q}%`))
    .limit(limit)
    .offset((page - 1) * limit);
  res.json(result);
});

router.post("/", adminOnly, validate(productSchema), async (req, res) => {
  const result = await db.insert(products).values(res.locals.body).returning();
  res.status(201).json(result);
});

router.patch(
  "/:id",
  adminOnly,
  validate(idSchema, "params"),
  validate(productPatchSchema),
  async (req, res) => {
    const result = await db
      .update(products)
      .set(res.locals.body)
      .where(eq(products.id, res.locals.params.id))
      .returning();
    res.json(result);
  },
);
```

Thử:

```bash
curl -i -X POST http://localhost:8080/auth/register -H "Content-Type: application/json" -d '{"email":"sai","password":"1"}'
curl -i "http://localhost:8080/products?limit=1000"
```

Kết quả mong đợi: cả hai trả `400`, `fieldErrors` chỉ đúng trường sai. Đăng nhập admin (tài khoản đã nâng quyền ở buổi 54), lấy `data.accessToken`, gọi `POST /products` với `"price":"abc"` nhận `400`, sửa thành số nhận `201`.

### Áp dụng thực tế

Form thêm sản phẩm ở trang quản trị đọc `fieldErrors.price` để hiện lỗi ngay dưới ô giá. Schema là nơi duy nhất ghi luật dữ liệu, cuối buổi ta dùng lại nó để sinh tài liệu API. `PUT`, `DELETE`, `GET /:id` cũng nên gắn `validate(idSchema, "params")`. Zod chỉ kiểm tra hình dạng dữ liệu, luật cần tra database (email đã tồn tại) vẫn nằm trong route.

## Logging và xử lý lỗi

### Lý thuyết

Server chạy trên máy chủ thì không ai ngồi nhìn terminal. **Log** là thứ duy nhất kể lại chuyện đã xảy ra: request nào, trả mã gì, mất bao lâu, lỗi ở đâu.

`console.log` thiếu thời gian, mức độ và khó lọc. **Pino** ghi mỗi sự kiện thành một dòng JSON, có các mức `debug` < `info` < `warn` < `error`. `pino-http` tự ghi một dòng cho mỗi request và thêm `req.log` để log trong route.

**Không ghi vào log**: mật khẩu, token, cookie. Log thường được nhiều người đọc và lưu lâu. Vì thế ta chỉ ghi `method`, `url`, `statusCode`, và bật `redact` để che các trường nhạy cảm nếu lỡ tay.

Đi kèm là **error handler**: middleware có đúng bốn tham số `(err, req, res, next)`, đặt sau cùng. Express 5 tự chuyển lỗi trong hàm `async` tới đây. Chi tiết lỗi ghi vào log, client chỉ nhận một câu chung.

### Thực hành

```bash
npm install pino pino-http
npm install -D pino-pretty
```

```js
// src/logger.js
import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: ["password", "*.password", "token", "*.token"],
});
```

```js
// src/middleware/error.js
export function notFound(req, res) {
  res.status(404).json({ message: "Không tìm thấy đường dẫn" });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const status = err.status ?? 500;
  if (status >= 500) {
    req.log.error({ err }, "Lỗi server");
    return res.status(500).json({ message: "Có lỗi xảy ra, thử lại sau" });
  }
  res.status(status).json({ message: err.message });
}
```

```js
// thêm vào src/server.js
import pinoHttp from "pino-http";
import { logger } from "./logger.js";
import { errorHandler, notFound } from "./middleware/error.js";

// đặt đầu tiên, trước mọi middleware khác
app.use(
  pinoHttp({
    logger,
    serializers: {
      req: (req) => ({ method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  }),
);

// đặt cuối cùng, sau các router
app.use(notFound);
app.use(errorHandler);
```

```bash
npm run dev | npx pino-pretty
```

Thử: gọi một đường dẫn không tồn tại, thấy `404` trên terminal. Gửi JSON hỏng (`-d '{bad'`) nhận `400`. Thêm tạm `router.get("/loi", () => { throw new Error("thử lỗi"); });` **trước** route `/:id`, gọi `/products/loi`: client chỉ thấy câu chung, terminal có đầy đủ stack trace. Xóa route thử sau đó. Thêm `req.log.info({ password: "123" }, "thử che");` vào một route để thấy `[Redacted]`.

### Áp dụng thực tế

Khách báo "bấm đặt hàng bị lỗi lúc 9 giờ": mở log lọc theo giờ và `level` lỗi là thấy. Dùng thật còn cần gom log về một nơi (Better Stack, Grafana Loki, hoặc log sẵn của Render/Railway), đặt thời hạn lưu và cảnh báo khi lỗi `500` tăng. `pino-pretty` chỉ dùng khi dev, production giữ JSON.

## Biến môi trường với dotenv

### Lý thuyết

Buổi trước đã dùng `.env` cho `DATABASE_URL` và `JWT_SECRET`. **Biến môi trường** tách cấu hình khỏi code: cùng một code, máy dev và production khác giá trị.

Ba quy tắc:

1. `.env` chứa bí mật nên **không commit**. Commit `.env.example` chỉ có tên biến để người khác biết cần gì. Lỡ commit thì phải đổi khóa, xóa file ở commit sau là chưa đủ.
2. **Kiểm tra lúc khởi động**: thiếu biến thì dừng ngay với thông báo rõ, không để đến khi người dùng đăng nhập mới lỗi.
3. Giá trị trong `process.env` luôn là **chuỗi**: `"false"` vẫn là truthy. Dùng Zod để đổi kiểu.

### Thực hành

```js
// src/env.js
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production"]).default("development"),
  PORT: z.coerce.number().int().default(8080),
  DATABASE_URL: z.string().startsWith("postgres"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET cần ít nhất 32 ký tự"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  console.error(
    "Cấu hình .env không hợp lệ:\n" + z.prettifyError(result.error),
  );
  process.exit(1);
}

export const env = result.data;
```

Trong `src/server.js`, thay `import "dotenv/config";` bằng `import { env } from "./env.js";` ở **dòng đầu tiên**, và dùng `app.listen(env.PORT, ...)`. Trong `src/logger.js` đổi `level` thành `env.LOG_LEVEL` và thêm `import { env } from "./env.js";`.

```bash
# .env.example
DATABASE_URL=postgresql://user:pass@host/db
JWT_SECRET=
PORT=8080
LOG_LEVEL=info
```

Thử: đổi tạm `JWT_SECRET=ngan` rồi chạy. Kết quả mong đợi: server không khởi động, in `JWT_SECRET cần ít nhất 32 ký tự`. Tạo lại khóa:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

### Áp dụng thực tế

Deploy lên Render hay Railway không mang theo file `.env`: nhập biến trong trang quản trị của dịch vụ. Mỗi môi trường dùng database và khóa riêng, tuyệt đối không để máy dev trỏ vào database thật.

## Upload file với Multer

### Lý thuyết

`express.json()` không đọc được file. Trình duyệt gửi file bằng `multipart/form-data`, **Multer** đọc định dạng này, lưu file và đặt thông tin vào `req.file`.

Upload là chỗ dễ bị lợi dụng, cần:

- **Giới hạn dung lượng** để không bị đổ đầy ổ đĩa.
- **Chỉ nhận loại file cho phép**.
- **Tự đặt tên file**, không dùng tên client gửi (trùng tên, hoặc chứa `../`).
- Kiểm tra quyền **trước** khi nhận file: `adminOnly` đứng trước `upload`.

`mimetype` là do client khai, có thể giả. Muốn chắc chắn phải đọc nội dung file để kiểm tra.

Database **không lưu file**, chỉ lưu đường dẫn.

### Thực hành

```bash
npm install multer
```

Thêm cột vào `products` trong `src/db/schema.js`:

```js
imageUrl: text("image_url"),
```

```bash
npx drizzle-kit generate --name add-product-image
npx drizzle-kit migrate
```

```js
// src/middleware/upload.js
import { randomUUID } from "node:crypto";
import multer from "multer";

const TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export const upload = multer({
  storage: multer.diskStorage({
    destination: "uploads", // Multer tự tạo thư mục
    filename: (req, file, cb) => cb(null, randomUUID() + TYPES[file.mimetype]),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (Object.hasOwn(TYPES, file.mimetype)) return cb(null, true);
    const error = new Error("Chỉ nhận ảnh JPG, PNG hoặc WebP");
    error.status = 400;
    cb(error);
  },
});
```

```js
// thêm vào src/router/product.route.js
import { unlink } from "node:fs/promises";
import { upload } from "../middleware/upload.js";

router.post(
  "/:id/image",
  adminOnly,
  validate(idSchema, "params"),
  upload.single("image"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "Thiếu file ở trường image" });
    }
    const [product] = await db
      .update(products)
      .set({ imageUrl: `/uploads/${req.file.filename}` })
      .where(eq(products.id, res.locals.params.id))
      .returning();
    if (!product) {
      await unlink(req.file.path); // không có sản phẩm thì xóa file vừa lưu
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    res.json(product);
  },
);
```

Trong `GET /products`, thêm `imageUrl: products.imageUrl` vào `select`. Sửa error handler để lỗi của Multer trả `400`:

```js
// src/middleware/error.js
import multer from "multer";

// trong errorHandler, thay dòng khai báo status
const status = err instanceof multer.MulterError ? 400 : (err.status ?? 500);

// và thay dòng res.status(status) cuối hàm
const message =
  err.code === "LIMIT_FILE_SIZE" ? "File tối đa 2MB" : err.message;
res.status(status).json({ message });
```

```js
// thêm vào src/server.js
app.use("/uploads", express.static("uploads"));
```

Thêm `uploads` vào `.gitignore`. Chuẩn bị một ảnh `anh.png` rồi gọi (thay `TOKEN` và `1`):

```bash
curl -i -X POST http://localhost:8080/products/1/image -H "Authorization: Bearer TOKEN" -F image=@anh.png
```

Kết quả mong đợi: `200` kèm `imageUrl`, mở `http://localhost:8080` + `imageUrl` thấy ảnh. Thử file `.txt` và ảnh lớn hơn 2MB: `400`. Không có token: `401`.

### Áp dụng thực tế

Ảnh sản phẩm, ảnh đại diện, hóa đơn đính kèm đều đi theo luồng này. Dùng thật thì **không lưu trên ổ đĩa của server**: nhiều dịch vụ deploy xóa ổ đĩa sau mỗi lần khởi động lại. Đẩy file lên Cloudinary, AWS S3 hoặc Cloudflare R2 rồi lưu URL. Đổi ảnh mới thì xóa ảnh cũ.

## Gửi email

### Lý thuyết

Server gửi email qua giao thức **SMTP**: ta đưa thư cho một máy chủ gửi thư (Gmail, Resend, SES...), máy chủ đó chuyển đi. Thư viện **Nodemailer** lo phần kết nối.

Gửi email chậm và có thể thất bại. Đăng ký thành công thì **không được báo lỗi chỉ vì thư chưa gửi được**: gọi hàm gửi, không `await`, và **bắt buộc có `.catch`** (không bắt thì lỗi làm sập process).

Khi học dùng **Ethereal**: hộp thư giả, nhận thư nhưng không gửi tới ai.

### Thực hành

```bash
npm install nodemailer
```

Vào `https://ethereal.email/create` tạo hộp thư thử, chép thông tin vào `.env` (thêm tên biến vào `.env.example`):

```bash
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
```

```js
// thêm vào envSchema trong src/env.js
SMTP_HOST: z.string().min(1),
SMTP_PORT: z.coerce.number().int().default(587),
SMTP_USER: z.string().min(1),
SMTP_PASS: z.string().min(1),
MAIL_FROM: z.string().default("Shop <no-reply@example.com>"),
```

```js
// src/email/mailer.js
import nodemailer from "nodemailer";
import { env } from "../env.js";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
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
```

Trong route `/register`, thêm ngay trước `res.status(201)`:

```js
// đầu file: import { sendWelcomeEmail } from "../email/mailer.js";
sendWelcomeEmail(user.email).catch((err) =>
  req.log.error({ err }, "Không gửi được email chào mừng"),
);
```

Đăng ký một email mới. Kết quả mong đợi: API trả `201` ngay, thư xuất hiện ở `https://ethereal.email/messages`. Đổi sai `SMTP_PASS` rồi đăng ký email khác: vẫn `201`, log có lỗi.

### Áp dụng thực tế

Xác minh email, quên mật khẩu, xác nhận đơn hàng. Link đặt lại mật khẩu cần một token ngẫu nhiên dùng một lần, có hạn, lưu dạng hash (giống refresh token buổi 54). Dùng thật cần dịch vụ gửi thư với tên miền đã cấu hình SPF, DKIM để thư không vào spam, và hàng đợi (queue) để gửi lại khi lỗi.

## Rate limiting và bảo mật

### Lý thuyết

**Rate limiting** giới hạn số request từ một IP trong một khoảng thời gian, quá mức trả `429`. Không có nó, kẻ xấu thử hàng nghìn mật khẩu vào `/auth/login` hoặc spam đăng ký để gửi thư rác. Đăng nhập cần giới hạn chặt hơn các API khác.

Các lớp bảo vệ khác:

| Nguy cơ                         | Cách chặn                                         |
| ------------------------------- | ------------------------------------------------- |
| SQL injection                   | Drizzle / tham số `$1`, không nối chuỗi (buổi 52) |
| Lộ mật khẩu                     | bcrypt, không trả `passwordHash` (buổi 54)        |
| Dữ liệu rác, trường lạ          | Zod                                               |
| Thiếu header bảo mật            | `helmet`                                          |
| Body quá lớn                    | `express.json({ limit: "10kb" })`                 |
| Trang web lạ gọi API từ browser | `cors` chỉ cho origin của mình                    |
| Thư viện có lỗ hổng             | `npm audit`, cập nhật định kỳ                     |

CORS là luật của **trình duyệt**, không chặn được `curl`, nên không thay cho đăng nhập và phân quyền.

### Thực hành

```bash
npm install helmet express-rate-limit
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

export const apiLimiter = rateLimit({ ...options, limit: 300 });

export const authLimiter = rateLimit({
  ...options,
  limit: 5,
  skipSuccessfulRequests: true, // chỉ đếm lần thất bại
});
```

```js
// thêm vào src/server.js
import helmet from "helmet";
import { apiLimiter, authLimiter } from "./middleware/rate-limit.js";

app.use(helmet());
app.use(express.json({ limit: "10kb" })); // thay express.json() cũ

// đặt trước app.use("/auth", authRouter)
app.use(apiLimiter);
app.use(["/auth/login", "/auth/register"], authLimiter);
```

Khởi động lại server rồi gọi đăng nhập sai sáu lần:

```bash
for i in 1 2 3 4 5 6; do curl -s -w " %{http_code}\n" -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"email":"lan@example.com","password":"sai"}'; done
```

Kết quả mong đợi: năm lần `401`, lần sáu `429`. Đăng nhập và đăng ký dùng chung một bộ đếm, nên lần lỗi nào trước đó (kể cả `400`) cũng tính vào 5 lần; khởi động lại server là đếm lại từ đầu. Xem header: `curl -I http://localhost:8080/products` có `Content-Security-Policy`, `RateLimit`, và không còn `X-Powered-By`.

### Áp dụng thực tế

Bộ đếm mặc định nằm trong bộ nhớ: khởi động lại là mất, chạy nhiều server thì mỗi server đếm riêng, khi đó dùng Redis. Sau proxy (Render, Nginx) cần `app.set("trust proxy", 1)`, không thì mọi người bị tính chung một IP. Frontend khác origin thì cài `cors` và khai báo đúng origin kèm `credentials: true`, không dùng `*`.

## API Documentation với Swagger

### Lý thuyết

Người làm frontend cần biết: có API nào, gửi gì, nhận gì, lỗi nào. Hỏi miệng hay file Word sẽ lỗi thời ngay.

**OpenAPI** là chuẩn mô tả API bằng một object JSON. **Swagger UI** biến object đó thành trang web đọc được và **bấm gọi thử** được.

Phần mô tả request body không viết tay: Zod 4 có `z.toJSONSchema()` đổi schema đã viết thành JSON Schema. Sửa luật validate là tài liệu đổi theo. Danh sách đường dẫn thì vẫn phải tự khai báo.

### Thực hành

```bash
npm install swagger-ui-express
```

```js
// src/docs/openapi.js
import { z } from "zod";
import {
  loginSchema,
  productSchema,
  registerSchema,
} from "../validation/schemas.js";

const jsonBody = (schema) => ({
  required: true,
  content: {
    "application/json": { schema: z.toJSONSchema(schema, { io: "input" }) },
  },
});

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
        summary: "Đăng ký",
        requestBody: jsonBody(registerSchema),
        responses: {
          201: { description: "Đã tạo" },
          400: { description: "Dữ liệu sai" },
          409: { description: "Email đã dùng" },
        },
      },
    },
    "/auth/login": {
      post: {
        summary: "Đăng nhập",
        requestBody: jsonBody(loginSchema),
        responses: {
          200: { description: "Trả accessToken" },
          401: { description: "Sai email hoặc mật khẩu" },
        },
      },
    },
    "/products": {
      get: {
        summary: "Danh sách sản phẩm",
        parameters: [
          { in: "query", name: "page", schema: { type: "integer" } },
          { in: "query", name: "limit", schema: { type: "integer" } },
          { in: "query", name: "q", schema: { type: "string" } },
        ],
        responses: { 200: { description: "OK" } },
      },
      post: {
        summary: "Thêm sản phẩm (admin)",
        security: [{ bearerAuth: [] }],
        requestBody: jsonBody(productSchema),
        responses: {
          201: { description: "Đã tạo" },
          401: { description: "Chưa đăng nhập" },
          403: { description: "Không đủ quyền" },
        },
      },
    },
    "/products/{id}/image": {
      post: {
        summary: "Tải ảnh sản phẩm (admin)",
        security: [{ bearerAuth: [] }],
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
        responses: {
          200: { description: "OK" },
          400: { description: "File sai" },
        },
      },
    },
  },
};
```

`src/server.js` hoàn chỉnh sau cả buổi. Thứ tự middleware là điều cần giảng:

```js
// src/server.js
import { env } from "./env.js";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./docs/openapi.js";
import { logger } from "./logger.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { apiLimiter, authLimiter } from "./middleware/rate-limit.js";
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
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(express.static("public")); // giao diện thử cookie buổi 54, nếu đã làm
app.use("/uploads", express.static("uploads"));
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.use(apiLimiter);
app.use(["/auth/login", "/auth/register"], authLimiter);
app.use("/auth", authRouter);
app.use("/products", productRouter);
app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
  logger.info(`Server is running on http://localhost:${env.PORT}`);
});
```

Mở `http://localhost:8080/docs`. Gọi `POST /auth/login` bằng nút **Try it out**, chép `accessToken`, bấm **Authorize** dán vào, rồi gọi `POST /products`. Kết quả mong đợi: `201`. Đổi `min(8)` thành `min(10)` trong schema, tải lại trang: tài liệu đổi theo (xem tab **Schema**). Nhớ đổi lại.

### Áp dụng thực tế

Đội frontend và mobile đọc `/docs` để làm song song, có thể sinh sẵn kiểu TypeScript từ OpenAPI. API nội bộ thì tắt `/docs` trên production hoặc đặt sau đăng nhập. Project lớn dùng thư viện sinh cả phần đường dẫn từ code để không quên cập nhật.
