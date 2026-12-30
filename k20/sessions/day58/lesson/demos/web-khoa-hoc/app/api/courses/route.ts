// app/api/courses/route.ts
import { getCourses } from "@/app/lib/courses";

export async function GET() {
  return Response.json(await getCourses());
}
