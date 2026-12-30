// app/api/health/route.ts
import { connection } from "next/server";
import { sql } from "@/app/lib/db";

export async function GET() {
  await connection(); // chạy lại ở mỗi request, không lấy kết quả lúc build

  try {
    await sql`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check lỗi:", error);
    return Response.json({ status: "error" }, { status: 503 });
  }
}
