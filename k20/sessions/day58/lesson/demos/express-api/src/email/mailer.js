import nodemailer from "nodemailer";
import env from "../env.js";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

export async function sendWelcomeEmail(to) {
  return await transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: "Chào mừng bạn đến với Shop",
    html: `<a href="https://f8.edu.vn">Tài khoản ${to} đã được tạo thành công.</a>`,
  });
}

export async function sendResetEmail(to, token) {
  const link = `${env.APP_URL}/reset-password.html?token=${token}`;
  return transporter.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: "Đặt lại mật khẩu",
    text: `Mở link sau để đặt lại mật khẩu, link có hạn 15 phút:\n${link}`,
    html: `<p>Link có hạn 15 phút:</p><p><a href="${link}">Đặt lại mật khẩu</a></p>`,
  });
}
