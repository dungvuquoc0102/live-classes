"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export default function Pagination({ totalPages }: { totalPages: number }) {
  const pathname = usePathname();
  const params = useSearchParams();

  const newParams = new URLSearchParams(params);
  const currentPage = params.get("page") || "1"; // Lấy trang hiện tại từ URL, mặc định là 1 nếu không có

  newParams.delete("page");

  return (
    <div>
      <ul className="flex text-blue-400 gap-2">
        {Array(totalPages)
          .fill(null)
          .map((_, i) => (
            <li key={i}>
              <Link
                className={currentPage === String(i + 1) ? "font-bold" : ""}
                href={`${pathname}?${newParams.size ? "page=" + (i + 1) + "&" + newParams : "page=" + (i + 1)}`}
              >
                {i + 1}
              </Link>
            </li>
          ))}
      </ul>
    </div>
  );
}
