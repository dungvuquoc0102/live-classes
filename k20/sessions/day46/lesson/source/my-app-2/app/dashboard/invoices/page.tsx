import { fetchInvoices, fetchTotalPages } from "@/app/data";
import InvoiceList from "@/app/ui/InvoiceList";
import Pagination from "@/app/ui/Pagination";
import Search from "@/app/ui/Search";
import { Suspense } from "react";

export default async function Page(props: {
  searchParams?: Promise<{ search?: string; page?: string }>;
}) {
  const params = await props.searchParams;
  const search = params?.search || "";
  const currentPage = parseInt(params?.page || "1", 10);
  const totalPages = await fetchTotalPages();
  const data = await fetchInvoices(search, currentPage);
  return (
    <div>
      <div>Invoices</div>
      <div>
        <Search placeholder="Search invoices..." />
        <Suspense fallback={<div>Loading...</div>}>
          <InvoiceList data={data} />
        </Suspense>
        <Pagination totalPages={totalPages} />
      </div>
    </div>
  );
}
