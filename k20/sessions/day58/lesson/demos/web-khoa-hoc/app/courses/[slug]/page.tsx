// app/courses/[slug]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice, getCourse } from "@/app/lib/courses";
import OrderForm from "./OrderForm";

export default async function CoursePage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const course = await getCourse(slug);
  if (!course) notFound();

  return (
    <main className="mx-auto max-w-xl p-6">
      <Link href="/" className="underline">
        Tất cả khóa học
      </Link>
      <h1 className="mt-4 text-3xl font-bold">{course.title}</h1>
      <p className="my-3">{course.description}</p>
      <p className="mb-6 text-xl font-bold">{formatPrice(course.price)}</p>
      <OrderForm courseId={course.id} />
    </main>
  );
}
