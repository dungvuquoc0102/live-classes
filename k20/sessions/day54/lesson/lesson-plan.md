# Buổi 54: Authentication & Authorization trong Express.js

## Đăng ký và băm mật khẩu bằng bcrypt

### Lý thuyết

Hai khái niệm đi suốt buổi:

- **Authentication (xác thực)**: "Bạn là ai?". Kiểm tra email và mật khẩu, hoặc kiểm tra token. Sai thì trả `401`.
- **Authorization (phân quyền)**: "Bạn được làm gì?". Đã biết là ai, nhưng không đủ quyền thì trả `403`.

Luồng cả buổi: đăng ký → đăng nhập → nhận token → gửi token khi gọi API → server kiểm tra token và quyền → token hết hạn thì xin token mới → đăng xuất.

**Không bao giờ lưu mật khẩu dạng chữ thường (plain text).** Database bị lộ là mọi tài khoản bị lộ, kể cả tài khoản ở trang khác nếu người dùng đặt trùng mật khẩu. Server chỉ lưu **hash** (mã băm):

- Băm là một chiều: từ hash không tính ngược ra mật khẩu. Khác với mã hóa (encrypt), thứ có khóa để giải ra.
- **Salt** là chuỗi ngẫu nhiên trộn vào trước khi băm, nên hai người cùng mật khẩu `123456` vẫn có hai hash khác nhau. bcrypt tự tạo salt và lưu luôn trong chuỗi hash.
- **Cost** (ví dụ `10`) quyết định băm chậm cỡ nào: tăng 1 đơn vị là chậm gấp đôi. Cố ý chậm để kẻ dò mật khẩu không thử được hàng tỷ lần.

Dùng `bcrypt.hash(password, 10)` khi đăng ký và `bcrypt.compare(password, hash)` khi đăng nhập. Không băm lại rồi so sánh hai chuỗi, vì mỗi lần băm ra một kết quả khác. bcrypt chỉ dùng 72 byte đầu của mật khẩu, nên ta giới hạn độ dài.

Buổi 48 đã dùng `bcryptjs` trong Next.js để so mật khẩu có sẵn. Hôm nay tự viết cả phần đăng ký, không nhờ framework.

### Thực hành

Làm trong project mới `auth-api`, cấu trúc giống `express-api` buổi 52. Dùng **một database Neon mới, còn trống** để migration không đụng bảng cũ.

```bash
mkdir auth-api && cd auth-api
npm init -y
npm pkg set type=module scripts.dev="node --watch src/server.js"
npm install express dotenv pg drizzle-orm@rc bcrypt jsonwebtoken cookie-parser
npm install -D drizzle-kit@rc
mkdir -p src/db src/router src/middleware src/auth
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

File `.env` (chuỗi vừa in ra dán vào `JWT_SECRET`), thêm `.env` và `node_modules` vào `.gitignore`:

```bash
DATABASE_URL=postgresql://...
JWT_SECRET=chuoi-ngau-nhien-vua-tao
```

```js
// drizzle.config.js
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.js",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL },
});
```

Khai báo đủ ba bảng ngay từ đầu:

```js
// src/db/schema.js
import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const refreshTokens = pgTable("refresh_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

```js
// src/db.js
import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";

export const db = drizzle(process.env.DATABASE_URL);
```

```js
// src/router/auth.route.js
import bcrypt from "bcrypt";
import express from "express";
import { db } from "../db.js";
import { users } from "../db/schema.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ message: "Email không hợp lệ" });
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return res.status(400).json({ message: "Mật khẩu từ 8 đến 72 ký tự" });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [user] = await db
    .insert(users)
    .values({ email: email.trim().toLowerCase(), passwordHash })
    .onConflictDoNothing()
    .returning({ id: users.id, email: users.email, role: users.role });

  if (!user) return res.status(409).json({ message: "Email đã được dùng" });
  res.status(201).json(user);
});

export default router;
```

```js
// src/server.js
import "dotenv/config";
import cookieParser from "cookie-parser";
import express from "express";
import authRouter from "./router/auth.route.js";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use("/auth", authRouter);

app.listen(8080, () => {
  console.log("Server is running on http://localhost:8080");
});
```

Tạo bảng rồi chạy:

```bash
npx drizzle-kit generate --name init-auth
npx drizzle-kit migrate
npm run dev
```

Thử đăng ký:

```bash
curl -i -X POST http://localhost:8080/auth/register -H "Content-Type: application/json" -d '{"email":"lan@example.com","password":"matkhau123"}'
```

Kết quả mong đợi: `201` và `id`, `email`, `role`, **không có** `passwordHash`. Gọi lại lần nữa nhận `409`. Mở Neon xem cột `password_hash` bắt đầu bằng `$2b$10$`. Đăng ký thêm `nam@example.com` cùng mật khẩu để lớp thấy hai hash khác nhau.

### Áp dụng thực tế

Đây là phần sau của form "Tạo tài khoản". `.returning()` chọn đúng cột được trả về để không lộ hash. `role` không lấy từ `req.body`: nếu lấy, ai cũng tự đăng ký làm `admin` được. Dùng thật còn cần kiểm tra bằng Zod, xác minh email và giới hạn số lần gọi (rate limit).

## Đăng nhập và JWT

### Lý thuyết

HTTP không nhớ gì giữa hai request. Đăng nhập xong, request sau vẫn phải tự chứng minh mình là ai. Có hai cách phổ biến:

| Cách        | Server lưu gì                                                  | Ưu                          | Nhược                    |
| ----------- | -------------------------------------------------------------- | --------------------------- | ------------------------ |
| Session     | Phiên đăng nhập trong database hoặc Redis, client giữ mã phiên | Thu hồi ngay được           | Mỗi request phải tra cứu |
| Token (JWT) | Không lưu, chỉ giữ khóa bí mật                                 | Kiểm tra không cần database | Khó thu hồi trước hạn    |

**JWT** gồm ba phần cách nhau bởi dấu chấm: `header.payload.signature`.

- `header`: thuật toán ký, ví dụ `HS256`.
- `payload`: dữ liệu như `sub` (id người dùng), `role`, `exp` (thời điểm hết hạn).
- `signature`: chữ ký tạo từ hai phần trên và `JWT_SECRET`. Sửa payload là chữ ký sai.

Điểm hay hiểu nhầm: **JWT được ký, không được mã hóa**. Ai cầm token đều đọc được payload, nên không để mật khẩu hay thông tin nhạy cảm trong đó.

Khi đăng nhập sai, chỉ trả một câu chung "Email hoặc mật khẩu không đúng". Nói rõ "email không tồn tại" là giúp người lạ dò xem ai đã có tài khoản.

### Thực hành

```js
// src/auth/tokens.js
import jwt from "jsonwebtoken";

if (!process.env.JWT_SECRET) {
  throw new Error("Thiếu JWT_SECRET trong file .env");
}

export function signAccessToken(user) {
  return jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: "15m",
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
}
```

```js
// thêm vào src/router/auth.route.js
import { eq } from "drizzle-orm";
import { signAccessToken } from "../auth/tokens.js";

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ message: "Thiếu email hoặc mật khẩu" });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()));

  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) {
    return res.status(401).json({ message: "Email hoặc mật khẩu không đúng" });
  }

  res.json({ accessToken: signAccessToken(user) });
});
```

```bash
curl -i -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"email":"lan@example.com","password":"matkhau123"}'
```

Kết quả mong đợi: `200` kèm `accessToken`. Dán token vào jwt.io để lớp đọc được `sub`, `role`, `exp`. Chỉ dán token của bài học, không dán token thật của sản phẩm. Thử sai mật khẩu và email lạ: cả hai cùng `401`, cùng một câu.

### Áp dụng thực tế

Frontend gửi form đăng nhập, nhận `accessToken` rồi đính vào các request sau. Dùng thật còn cần HTTPS (không thì mật khẩu và token đi trần trên mạng) và rate limit cho `/auth/login` để chặn dò mật khẩu.

## Protected routes: middleware xác thực

### Lý thuyết

Route cần đăng nhập gọi là **protected route**. Thay vì viết đoạn kiểm tra trong từng route, ta viết một middleware (đã học buổi 50) đứng trước.

Client gửi token trong header theo dạng:

```
Authorization: Bearer <accessToken>
```

Middleware làm bốn việc: đọc header → tách token → `verify` chữ ký và hạn → gắn thông tin vào `req.user` rồi gọi `next()`. Hỏng ở bước nào thì trả `401`.

`jwt.verify` khác `jwt.decode`: `decode` chỉ đọc, **không kiểm tra chữ ký**, dùng nó để xác thực là ai cũng giả mạo được.

### Thực hành

```js
// src/middleware/auth.js
import { verifyAccessToken } from "../auth/tokens.js";

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get("Authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Bạn chưa đăng nhập" });
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: Number(payload.sub), role: payload.role };
  } catch {
    return res
      .status(401)
      .json({ message: "Token không hợp lệ hoặc đã hết hạn" });
  }

  next();
}
```

```js
// thêm vào src/router/auth.route.js
import { requireAuth } from "../middleware/auth.js";

router.get("/me", requireAuth, async (req, res) => {
  const [user] = await db
    .select({ id: users.id, email: users.email, role: users.role })
    .from(users)
    .where(eq(users.id, req.user.id));
  if (!user) {
    return res.status(404).json({ message: "Không tìm thấy người dùng" });
  }
  res.json(user);
});
```

```bash
curl -i http://localhost:8080/auth/me
curl -i http://localhost:8080/auth/me -H "Authorization: Bearer DAN_TOKEN_VAO_DAY"
```

Kết quả mong đợi: không có token nhận `401`, có token đúng nhận thông tin của `lan`. Đổi một ký tự ở giữa token rồi gọi lại: `401`. Đổi `expiresIn` thành `"10s"`, đăng nhập lại, chờ quá 10 giây rồi gọi: `401`. Nhớ đổi về `"15m"`.

### Áp dụng thực tế

`/auth/me` là API frontend gọi khi mở trang để biết đang đăng nhập bằng tài khoản nào. Cùng middleware đó bảo vệ giỏ hàng, đơn hàng, trang cá nhân. Luôn lấy id người dùng từ `req.user`, không lấy từ body hay query do client gửi.

## Authorization: phân quyền theo vai trò

### Lý thuyết

Đăng nhập rồi chưa có nghĩa là được làm mọi thứ. Cách đơn giản nhất là **RBAC** (role-based access control): mỗi người dùng có một `role`, mỗi route quy định role nào được gọi.

| Route                  | Khách | `user` | `admin` |
| ---------------------- | ----- | ------ | ------- |
| `GET /products`        | được  | được   | được    |
| `POST /products`       | `401` | `403`  | được    |
| `DELETE /products/:id` | `401` | `403`  | được    |

Middleware phân quyền luôn đứng **sau** `requireAuth`, vì nó cần `req.user`.

Ngoài role còn có kiểm tra **quyền sở hữu**: `user` chỉ được sửa đơn hàng của chính mình. Cách làm là thêm điều kiện `userId = req.user.id` ngay trong câu truy vấn. Quên bước này thì đổi id trên URL là xem được dữ liệu của người khác (lỗi IDOR).

Ẩn nút trên giao diện không phải là phân quyền: người ta gọi API bằng `curl` được. Server phải tự kiểm tra.

### Thực hành

```js
// thêm vào src/middleware/auth.js
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Bạn không có quyền" });
    }
    next();
  };
}
```

```js
// src/router/product.route.js
import { eq } from "drizzle-orm";
import express from "express";
import { db } from "../db.js";
import { products } from "../db/schema.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();
const adminOnly = [requireAuth, requireRole("admin")];

router.get("/", async (req, res) => {
  res.json(await db.select().from(products));
});

router.post("/", adminOnly, async (req, res) => {
  const { name, price } = req.body ?? {};
  if (typeof name !== "string" || !name.trim() || !Number.isInteger(price)) {
    return res.status(400).json({ message: "name hoặc price không hợp lệ" });
  }
  const [product] = await db
    .insert(products)
    .values({ name: name.trim(), price })
    .returning();
  res.status(201).json(product);
});

router.delete("/:id", adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: "id phải là số nguyên" });
  }
  const [product] = await db
    .delete(products)
    .where(eq(products.id, id))
    .returning();
  if (!product) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  res.status(204).send();
});

export default router;
```

```js
// thêm vào src/server.js
import productRouter from "./router/product.route.js";

app.use("/products", productRouter);
```

```bash
curl -i -X POST http://localhost:8080/products -H "Content-Type: application/json" -d '{"name":"Chuột","price":200000}'
curl -i -X POST http://localhost:8080/products -H "Authorization: Bearer TOKEN_CUA_LAN" -H "Content-Type: application/json" -d '{"name":"Chuột","price":200000}'
```

Router này rút gọn cho bài phân quyền; nếu ghép vào `express-api` buổi 52 thì gắn `adminOnly` cả vào `PUT` và `PATCH`.

Kết quả mong đợi: lần một `401`, lần hai `403`. Nâng `lan` thành admin trong SQL Editor của Neon:

```sql
UPDATE users SET role = 'admin' WHERE email = 'lan@example.com';
```

Gọi lại bằng **token cũ** vẫn `403`, vì role nằm trong token đã ký. Đăng nhập lại lấy token mới rồi gọi: `201`.

### Áp dụng thực tế

Trang bán hàng: khách xem sản phẩm, người mua quản lý đơn của mình, nhân viên quản lý kho. Khi số vai trò và hành động nhiều lên, người ta tách thành bảng `roles` và `permissions` thay vì ghi tên role trong code.

## Refresh token và đăng xuất

### Lý thuyết

Access token sống ngắn (15 phút) để lỡ bị lộ thì thiệt hại ít. Nhưng bắt đăng nhập lại mỗi 15 phút thì không ai chịu được. Giải pháp là cấp hai token:

|            | Access token              | Refresh token                  |
| ---------- | ------------------------- | ------------------------------ |
| Dùng để    | Gọi API                   | Xin access token mới           |
| Sống       | 15 phút                   | 7 ngày                         |
| Gửi khi    | Mọi request cần đăng nhập | Chỉ khi làm mới hoặc đăng xuất |
| Ở client   | Biến trong bộ nhớ         | Cookie `httpOnly`              |
| Server lưu | Không                     | Có, dạng hash                  |

Cookie `httpOnly` (buổi 49): JavaScript không đọc được, giảm nguy cơ bị mã độc trên trang (XSS) lấy mất. `sameSite: "lax"` hạn chế trang khác gửi kèm cookie (CSRF). `secure` chỉ gửi qua HTTPS.

**Xoay vòng (rotation)**: mỗi refresh token chỉ dùng một lần. Làm mới là xóa cái cũ, cấp cái mới. Token cũ bị dùng lại sẽ bị từ chối.

Refresh token ở đây là chuỗi ngẫu nhiên, không cần là JWT, vì đằng nào server cũng tra database. Nhờ lưu database mà đăng xuất thu hồi được. Access token đã cấp thì vẫn dùng được đến khi hết hạn: đó là cái giá của cách không lưu trạng thái.

### Thực hành

```js
// src/auth/session.js
import { createHash, randomBytes } from "node:crypto";
import { db } from "../db.js";
import { refreshTokens } from "../db/schema.js";

const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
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
  res.cookie("refreshToken", token, { ...cookieOptions, maxAge: MAX_AGE });
}
```

Trong route `/login`, thêm một dòng **ngay trước** `res.json({ accessToken: ... })`:

```js
await startSession(res, user.id);
```

Rồi thêm hai route:

```js
// thêm vào src/router/auth.route.js
import { cookieOptions, hashToken, startSession } from "../auth/session.js";
import { refreshTokens } from "../db/schema.js";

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
```

`curl` lưu cookie vào file bằng `-c` và gửi lại bằng `-b`:

```bash
curl -i -c cookies.txt -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"email":"lan@example.com","password":"matkhau123"}'
cp cookies.txt cookies-cu.txt
curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:8080/auth/refresh
curl -i -b cookies-cu.txt -X POST http://localhost:8080/auth/refresh
curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:8080/auth/logout
curl -i -b cookies.txt -X POST http://localhost:8080/auth/refresh
```

Kết quả mong đợi theo thứ tự: `200` kèm header `Set-Cookie`; `200` với token mới; token cũ nhận `401`; đăng xuất `204`; làm mới sau đăng xuất `401`. Mở bảng `refresh_tokens` trên Neon: chỉ thấy hash, không thấy token.

### Áp dụng thực tế

Frontend gọi API, nhận `401` thì gọi `/auth/refresh` một lần rồi gửi lại request; vẫn lỗi thì đưa về trang đăng nhập. Nếu nhiều request cùng nhận `401`, chỉ được gọi refresh một lần rồi cho các request khác chờ, vì token cũ chỉ dùng được một lần. Frontend khác origin cần cấu hình CORS có `credentials` và `fetch` với `credentials: "include"`. Dùng thật còn cần: dọn token hết hạn, "đăng xuất mọi thiết bị" (xóa theo `user_id`), và thu hồi cả phiên khi phát hiện token cũ bị dùng lại.

## Frontend: dùng cookie refresh token trên trình duyệt

### Lý thuyết

Phần trên ta thử bằng `curl`. Giờ làm giao diện nhỏ nhất để thấy cookie chạy trong trình duyệt. Frontend chỉ làm ba việc:

- **Access token để trong biến JavaScript**, không để `localStorage`. Mã độc đọc `localStorage` được, còn biến trong bộ nhớ thì khó hơn nhiều. Cái giá: tải lại trang là mất biến.
- **Refresh token là cookie `httpOnly`**: JavaScript không thấy, trình duyệt tự gửi kèm mỗi request tới `/auth`. Frontend không cần (và không thể) tự gửi nó.
- **Khôi phục đăng nhập khi mở trang**: biến đã mất thì gọi `/auth/refresh`. Cookie còn hạn thì lấy được access token mới, người dùng không phải đăng nhập lại.

Để khỏi phải cấu hình CORS, cho Express phục vụ luôn file giao diện: trang và API cùng origin `http://localhost:8080`, `fetch` tự gửi và nhận cookie.

### Thực hành

Thêm một dòng vào `src/server.js`, **trước** các `app.use` của router:

```js
// thêm vào src/server.js, sau app.use(cookieParser())
app.use(express.static("public"));
```

Tạo thư mục `public` với hai file. Giao diện chỉ có form, một dòng chào và danh sách sản phẩm:

```bash
mkdir public
```

```html
<!-- public/index.html -->
<!DOCTYPE html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <title>Auth demo</title>
  </head>
  <body>
    <h1>Auth demo</h1>
    <p id="msg"></p>

    <form id="auth-form">
      <input id="email" type="email" placeholder="Email" required />
      <input id="password" type="password" placeholder="Mật khẩu" required />
      <button type="submit">Đăng nhập</button>
      <button type="button" id="register">Đăng ký</button>
    </form>

    <section id="user-box" hidden>
      <p>Xin chào <b id="user-email"></b> (<span id="user-role"></span>)</p>
      <button id="reload-me">Gọi lại /auth/me</button>
      <button id="logout">Đăng xuất</button>
      <h2>Sản phẩm</h2>
      <ul id="products"></ul>
    </section>

    <script src="app.js"></script>
  </body>
</html>
```

http://127.0.0.1:5500/class-management/live-classes/k20/sessions/day54/lesson/express-api/public/index.html

http://localhost:8080

```js
// public/app.js
let accessToken = null; // chỉ nằm trong bộ nhớ, tải lại trang là mất
let refreshing = null;

const $ = (id) => document.getElementById(id);
const say = (text) => ($("msg").textContent = text);

function postJson(url, body) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Nhiều request cùng 401 thì chỉ gọi refresh một lần, các request khác chờ chung kết quả
function refresh() {
  refreshing ??= fetch("/auth/refresh", { method: "POST" })
    .then(async (res) => {
      accessToken = res.ok ? (await res.json()).accessToken : null;
      return res.ok;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

// fetch có đính access token; gặp 401 thì refresh một lần rồi gửi lại
async function api(url, options = {}) {
  const send = () =>
    fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
    });

  let res = await send();
  if (res.status === 401 && (await refresh())) res = await send();
  return res;
}

function render(user) {
  $("auth-form").hidden = Boolean(user);
  $("user-box").hidden = !user;
  if (user) {
    $("user-email").textContent = user.email;
    $("user-role").textContent = user.role;
  }
}

async function loadProducts() {
  const products = await (await fetch("/products")).json();
  $("products").replaceChildren(
    ...products.map((p) => {
      const li = document.createElement("li");
      li.textContent = `${p.name} - ${p.price}`; // textContent, không dùng innerHTML
      return li;
    }),
  );
}

async function load() {
  const res = await api("/auth/me");
  render(res.ok ? await res.json() : null);
  if (res.ok) loadProducts();
}

$("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await postJson("/auth/login", {
    email: $("email").value,
    password: $("password").value,
  });
  const data = await res.json();
  if (!res.ok) return say(data.message);
  accessToken = data.accessToken;
  say("");
  load();
});

$("register").addEventListener("click", async () => {
  const res = await postJson("/auth/register", {
    email: $("email").value,
    password: $("password").value,
  });
  say(res.ok ? "Đăng ký xong, bấm Đăng nhập" : (await res.json()).message);
});

$("reload-me").addEventListener("click", load);

$("logout").addEventListener("click", async () => {
  await fetch("/auth/logout", { method: "POST" });
  accessToken = null;
  render(null);
});

load(); // mở trang: chưa có token thì /auth/me trả 401, api() tự refresh bằng cookie
```

Chạy `npm run dev`, mở `http://localhost:8080` và thử lần lượt:

1. Đăng nhập bằng `lan@example.com`. Tên và vai trò hiện ra.
2. Mở DevTools → **Application** → **Cookies** → `http://localhost:8080`: có `refreshToken`, cột **HttpOnly** được tích. Gõ `document.cookie` trong Console: không thấy nó.
3. Tải lại trang (F5): vẫn đăng nhập. Trong tab **Network** thấy `/auth/me` trả `401`, rồi `/auth/refresh` trả `200`, rồi `/auth/me` lại `200`. Cookie đổi giá trị sau mỗi lần làm mới (xoay vòng).
4. Đổi `expiresIn` thành `"10s"`, đăng nhập lại, chờ quá 10 giây rồi bấm **Gọi lại /auth/me**: vẫn ra tên, Network có cùng chuỗi `401 → refresh → 200`. Nhớ đổi về `"15m"`.
5. Bấm **Đăng xuất** rồi F5: về form đăng nhập, cookie biến mất.

### Áp dụng thực tế

Đây đúng là khung của mọi trang có đăng nhập: giữ access token trong bộ nhớ, bọc `fetch` một lần trong `api()` để mọi chỗ khác không phải nghĩ tới token hết hạn. Khi dùng React hay Next.js thì `api()` và `refresh()` giữ nguyên, chỉ thay `render` bằng state. Nếu frontend chạy ở origin khác (ví dụ Vite ở `localhost:5173`), server cần `cors({ origin: "http://localhost:5173", credentials: true })` và mọi `fetch` thêm `credentials: "include"`. Khi lên production, cookie cần `secure: true`, tức là phải có HTTPS.
