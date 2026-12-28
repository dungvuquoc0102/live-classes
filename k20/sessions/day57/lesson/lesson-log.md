# Buổi 57: Gửi email với Nodemailer, Quên mật khẩu, Rate limit, Helmet, CORS trong Express.js

> Ghi lại từ bản chép lời buổi học 27/12/2026 và `express-api/`.

## Ôn lại

- Middleware `validate`, schema Zod, log bằng Pino, middleware xử lý lỗi

## Gửi email

- SMTP, Nodemailer; thử bằng hộp thư giả hoặc Gmail (xác thực hai bước, mật khẩu ứng dụng); gửi cho khách thật thì dùng dịch vụ như Resend
- Biến môi trường SMTP trong `env.js`, `transporter`, cổng 465 thì `secure`
- `sendWelcomeEmail` sau khi đăng ký

## Quên mật khẩu

- Bảng `reset_tokens`: `userId`, `tokenHash`, `expiresAt`
- `POST /auth/forgot-password`: token ngẫu nhiên, lưu hash, hạn 15 phút, luôn trả cùng một câu
- `POST /auth/reset-password`: tìm theo hash, xóa token (dùng một lần), kiểm hạn, đổi mật khẩu và xóa refresh token trong một transaction
- Trang `reset-password.html` đọc token từ URL

## Rate limit và bảo mật

- Rate limit ở backend theo IP; giới hạn của rate limit trước DDoS
- `express-rate-limit`: `windowMs`, `limit`, `skipSuccessfulRequests`; ba bộ đếm cho API, đăng nhập/đăng ký, quên mật khẩu; middleware có và không có đường dẫn
- `helmet`, header `Content-Security-Policy`
- CORS là luật của trình duyệt, `origin` lấy từ `CLIENT_URL`
- `express.json({ limit: "10kb" })`

## Chưa học

- API Documentation (Swagger), test, dự án đầy đủ và deploy (hẹn buổi sau)
