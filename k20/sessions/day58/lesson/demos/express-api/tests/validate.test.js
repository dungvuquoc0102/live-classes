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
