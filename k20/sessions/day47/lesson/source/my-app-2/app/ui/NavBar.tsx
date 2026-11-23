"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavBar() {
  const pathname = usePathname();
  return (
    <ul className="flex text-blue-400 gap-2">
      <li>
        <Link
          className={pathname === "/dashboard" ? "font-bold" : ""}
          href="/dashboard"
        >
          Dashboard
        </Link>
      </li>
      <li>
        <Link
          className={pathname === "/dashboard/invoices" ? "font-bold" : ""}
          href="/dashboard/invoices"
        >
          Invoices
        </Link>
      </li>
      <li>
        <Link
          className={pathname === "/dashboard/customers" ? "font-bold" : ""}
          href="/dashboard/customers"
        >
          Customers
        </Link>
      </li>
    </ul>
  );
}
