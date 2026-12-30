// app/api/orders/route.ts
import * as z from "zod";
import { sql } from "@/app/lib/db";

z.config(z.locales.vi());

const orderSchema = z.object({
  courseId: z.number().int().positive(),
  name: z.string().trim().min(1, "Chưa nhập họ tên."),
  email: z.string().trim().toLowerCase().check(z.email("Email không hợp lệ.")),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = orderSchema.safeParse(body);
  if (!result.success) {
    return Response.json(
      { message: result.error.issues[0].message },
      { status: 400 },
    );
  }

  const { courseId, name, email } = result.data;

  // giá lấy từ bảng courses, không tin giá do trình duyệt gửi lên
  const rows = await sql`
    INSERT INTO orders (course_id, name, email, price)
    SELECT id, ${name}, ${email}, price FROM courses WHERE id = ${courseId}
    RETURNING id
  `;
  if (rows.length === 0) {
    return Response.json(
      { message: "Không tìm thấy khóa học." },
      { status: 404 },
    );
  }

  return Response.json(
    { message: `Đã nhận đơn số ${rows[0].id}.` },
    { status: 201 },
  );
}
