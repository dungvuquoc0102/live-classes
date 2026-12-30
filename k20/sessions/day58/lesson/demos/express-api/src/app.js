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
