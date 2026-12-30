// app/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { formatPrice, getCourses } from "./lib/courses";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="mb-6 text-3xl font-bold">
        Khóa học lập trình web, giảm giá Tết
      </h1>
      <Suspense fallback={<p>Đang tải khóa học...</p>}>
        <CourseList />
      </Suspense>
    </main>
  );
}

async function CourseList() {
  const courses = await getCourses();

  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {courses.map((course) => (
        <li key={course.id} className="rounded-xl border p-4">
          <h2 className="text-lg font-semibold">{course.title}</h2>
          <p className="my-2 text-sm">{course.description}</p>
          <p className="mb-3 font-bold">{formatPrice(course.price)}</p>
          <Link href={`/courses/${course.slug}`} className="underline">
            Xem khóa học
          </Link>
        </li>
      ))}
    </ul>
  );
}
