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
