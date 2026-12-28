import "dotenv/config";
import express from "express";
import productRouter from "./router/product.route.js";
import authRouter from "./router/auth.route.js";
import bcrypt from "bcrypt";
import md5 from "md5";
import cookieParser from "cookie-parser";
import { errorHanlder, notFound } from "./middleware/error.js";
import { pinoHttp } from "pino-http";
import { logger } from "./logger.js";
import env from "./env.js";
import cors from "cors";
import helmet from "helmet";
import {
  apiLimiter,
  authLimiter,
  emailLimiter,
} from "./middleware/rate-limit.js";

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

app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));
app.use(cookieParser());

app.use(apiLimiter);
app.use(["/auth/login", "/auth/register"], authLimiter);
app.use("/auth/forgot-password", emailLimiter);

app.get("/", async (req, res) => {
  // Thêm
  // const { rows } = await pool.query(
  //   `INSERT INTO products (name, price) VALUES ('${"Product 2', 200); DROP DATABASE my-sql; "}', ${200}) RETURNING *`,
  // );
  // const { rows } = await pool.query(
  //   `INSERT INTO products (name, price) VALUES ($1, $2) RETURNING *`,
  //   ["Product 2", 200],
  // );

  // Đọc
  // const { rows } = await pool.query("SELECT * FROM products");

  // Cập nhật
  // const { rows } = await pool.query(
  //   "UPDATE products SET price = $1 WHERE id = $2 RETURNING *",
  //   [150, 1],
  // );

  // Xóa
  // const { rows } = await pool.query(
  //   "DELETE FROM products WHERE id = $1 RETURNING *",
  //   [1],
  // );
  res.send("<h1>Hello World</h1>\n");
});

app.use("/products", productRouter);
app.use("/auth", authRouter);

app.use(notFound);
app.use(errorHanlder);

app.listen(env.PORT, () => {
  console.log("Server is running on http://localhost:8080");
});
