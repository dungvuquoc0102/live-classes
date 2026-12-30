// app/lib/courses.ts
import { cacheLife } from "next/cache";
import { sql } from "./db";

export type Course = {
  id: number;
  slug: string;
  title: string;
  description: string;
  price: number;
};

export async function getCourses() {
  "use cache";
  cacheLife("minutes"); // cứ khoảng 1 phút đọc lại database

  const rows = await sql`SELECT * FROM courses ORDER BY id`;
  return rows as Course[];
}

export async function getCourse(slug: string) {
  const rows = await sql`SELECT * FROM courses WHERE slug = ${slug}`;
  return rows[0] as Course | undefined;
}

export function formatPrice(price: number) {
  return price.toLocaleString("vi-VN") + "đ";
}
