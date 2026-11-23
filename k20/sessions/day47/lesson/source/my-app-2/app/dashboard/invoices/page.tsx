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

// http://localhost:3000/dashboard/invoices
// Next có toàn bộ mã nguồn trên server sẽ là:
// - HTML: 2 trang HTML: dashboard, invoices
// - JS:        function dashboard, function invoices (3 function con bên trong)
// Next lắng nghe request rồi trả về: trang HTML invoices, 2 function Search và Pagination
// JS ở trình duyệt chạy và làm cho các phần đó có tương tác

// http://localhost:3000/dashboard/invoices
// React thuần có toàn bộ mã nguồn trên server sẽ là:
// - HTML: div rỗng
// - JS: các component(function dashboard, function invoices)
// Nginx Server lắng request rồi trả về toàn bộ mã nguồn
// JS ở trình duyệt đọc đường dẫn "/dashboard/invoices" và biết cần lấy function invoices ra chạy

// 1. Client/Trình duyệt
// 2. Server

// Client component có URL state
// Đổi state -> gọi lại request âm thầm -> nhận về page mới -> so sánh page cũ -> phần nào khác thì cập nhật

/*
Các bước để thêm mới 1 hóa đơn:
1. Tạo form lấy dữ liệu người dùng
2. Tạo Server Action và gọi khi submit form
3. Trong Server Action lấy thông tin từ form ở Client
4. Validate dữ liệu trong Server Action
5. Thêm dữ liệu vào DB và xử lý lỗi nếu có
6. Vô hiệu hóa dữ liệu cũ và quay trở lại danh sách hóa đơn
*/
