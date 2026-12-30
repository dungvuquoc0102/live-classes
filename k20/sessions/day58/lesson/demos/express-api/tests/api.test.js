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
