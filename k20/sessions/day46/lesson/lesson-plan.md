# Day 46: Thực hành Xây dựng ứng dụng Dashboard, Search & pagination trong Next.js

## Thực hành Xây dựng ứng dụng Dashboard

- Khởi tạo ứng dụng Next.js `my-app-2` với App Router; dùng Tailwind CSS có sẵn và bổ sung style cho bảng trong `app/styles.css`.
- Cấu hình font Inter bằng `next/font/google` trong `app/fonts.ts`, áp dụng tại root layout. Trang chủ dùng `next/image` để hiển thị ảnh `slide-2.png` từ `public/`.
- Tạo các route bằng thư mục `app/`: `/`, `/dashboard`, `/dashboard/invoices`, `/dashboard/customers`. Dùng `app/dashboard/layout.tsx` để chia sẻ thanh điều hướng cho các trang dashboard.
- Tạo menu bằng `Link` của Next.js; dùng `usePathname` trong Client Component để làm nổi bật mục đang mở.
- Tạo bảng hóa đơn với các cột ID, khách hàng, số tiền, trạng thái và ngày. Source đọc dữ liệu từ Neon Postgres bằng các hàm trong `app/data.ts`, gồm danh sách hóa đơn mới nhất, danh sách theo từ khóa và trang, tổng số trang. Trang tổng quan dùng `Suspense` khi tải danh sách mới nhất; route hóa đơn có `loading.tsx`.

## Search & pagination

**Mục tiêu quan sát được:** học viên gõ vào ô tìm kiếm thì URL đổi thành `?query=...&page=1`; sao chép URL sang tab khác vẫn ra đúng kết quả.

**Giải thích.** Tình huống: "Anh gửi link danh sách đã lọc cho đồng nghiệp thì link phải hiện đúng kết quả." Ba lợi ích của URL params (theo Learn): link lưu/chia sẻ được; Server Component đọc trực tiếp để render; dễ theo dõi hành vi người dùng. Ba hook: `useSearchParams` (đọc params), `usePathname` (đường dẫn hiện tại), `useRouter` (đổi URL bằng `replace`). Luồng: người dùng gõ -> URL đổi -> server fetch lại -> bảng render lại ở server.

**Các bước demo.**

1. Tạo `Search.tsx` (Client Component). Bước đầu chỉ `console.log(term)` trong `handleSearch` để học viên thấy sự kiện `onChange`.
2. Dùng `URLSearchParams` + `replace` để đổi URL; thêm `defaultValue={searchParams.get("query")}` để ô nhập đồng bộ với URL khi mở link.
3. Cho `ProductTable` nhận `searchParams` và gọi `getProducts(query, page)`.
4. Debounce: tạm thêm `console.log("Searching...", term)` khi chưa debounce, gõ "Product" để thấy log mỗi phím; sau đó bọc `useDebouncedCallback(..., 300)`.
5. Phân trang: `Pagination.tsx` dùng `createPageURL`; API đã trả `totalPages` nên không cần hàm đếm trang riêng như Learn.
6. Trong `handleSearch` đặt `params.set("page", "1")` khi đổi từ khóa.

`app/dashboard/products/Search.tsx`:

```tsx
"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";

export default function Search() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", "1");
    if (term) {
      params.set("query", term);
    } else {
      params.delete("query");
    }
    replace(`${pathname}?${params.toString()}`);
  }, 300);

  return (
    <div>
      <label htmlFor="query">Tìm sản phẩm</label>{" "}
      <input
        id="query"
        type="search"
        placeholder="Nhập tên sản phẩm..."
        defaultValue={searchParams.get("query") ?? ""}
        onChange={(event) => handleSearch(event.target.value)}
      />
    </div>
  );
}
```

`app/dashboard/products/Pagination.tsx`:

```tsx
"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export default function Pagination({ totalPages }: { totalPages: number }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams.get("page")) || 1;

  function createPageURL(pageNumber: number) {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(pageNumber));
    return `${pathname}?${params.toString()}`;
  }

  return (
    <nav aria-label="Phân trang sản phẩm">
      {currentPage > 1 && (
        <Link href={createPageURL(currentPage - 1)}>Trước</Link>
      )}{" "}
      <span>
        Trang {currentPage}/{totalPages}
      </span>{" "}
      {currentPage < totalPages && (
        <Link href={createPageURL(currentPage + 1)}>Sau</Link>
      )}
    </nav>
  );
}
```

`app/dashboard/products/page.tsx` (thay bản nền):

```tsx
import { Suspense } from "react";
import { getProducts } from "@/app/lib/products";
import Pagination from "./Pagination";
import Search from "./Search";

type SearchParams = Promise<{ query?: string; page?: string }>;

async function ProductTable({ searchParams }: { searchParams: SearchParams }) {
  const { query = "", page } = await searchParams;
  const currentPage = Number(page) || 1;
  const result = await getProducts(query, currentPage);

  return (
    <>
      {result.items.length === 0 ? (
        <p>Không có sản phẩm phù hợp.</p>
      ) : (
        <table border={1} cellPadding={6}>
          <thead>
            <tr>
              <th scope="col">Tên</th>
              <th scope="col">Giá</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((product) => (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{product.price.toLocaleString("vi-VN")} đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p>Có {result.total} sản phẩm.</p>
      <Pagination totalPages={result.totalPages} />
    </>
  );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section>
      <h2>Danh sách sản phẩm</h2>
      <Suspense>
        <Search />
      </Suspense>
      <Suspense fallback={<p>Đang tải danh sách...</p>}>
        <ProductTable searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
```

**Dự đoán:**

- "Gõ `Product 7` rồi nhìn thanh địa chỉ: URL sẽ như thế nào? Có tải lại trang không?" (Đáp án: `?query=Product+7&page=1`; không tải lại, chuyển trang phía client).
- "Vì sao `Search` phải là Client Component còn `ProductTable` thì không?" (Cần `onChange`/hook của trình duyệt; bảng chỉ cần đọc `searchParams` trên server).
- "Đang ở trang 2 mà gõ từ khóa mới, nếu không đặt lại `page=1` thì chuyện gì xảy ra?" (Đọc code API: API tự kéo về trang hợp lệ, nhưng số trang trong URL có thể vẫn sai; chưa chạy riêng.)

**Lỗi dễ gặp:**

- Quên `await` với `searchParams` (từ Next 15 nó là Promise).
- Quên bọc `<Search />` trong `<Suspense>` (component dùng `useSearchParams()`): _đã chạy thử_, `pnpm build` báo `Next.js encountered URL data useSearchParams() in a Client Component outside of <Suspense>`.
- `await searchParams` ngay trong `Page` như Learn: build báo lỗi như đã nêu ở mục "Chuẩn bị" (do `cacheComponents`).
- `useDebouncedCallback` import từ `use-debounce`, quên cài thư viện.
- Dùng `value=` thay vì `defaultValue=` làm ô nhập thành controlled mà không có state.

**Thực hành (7 phút).** Bắt buộc: gõ tìm kiếm và đi qua 2 trang, kiểm tra nút "Trước/Sau" giữ nguyên `query`. Gợi ý khi vướng: in `searchParams.toString()` ra console để xem. Mở rộng: thêm tham số `pageSize` hoặc nút về trang 1 (làm bằng URL, không dùng state).

**Kiểm tra:** _đã chạy_ (build + trình duyệt thật, bản hoàn chỉnh): gõ "Product 7" -> `?query=Product+7&page=1`, bảng còn 1 dòng; mở `?query=product&page=2` hiển thị đúng trang 2. Mô phỏng sự kiện nhập kèm debounce 300ms đã chạy ở bản dựng sạch (xem cuối giáo án). _Chỉ đọc code:_ các bước trung gian có `console.log`.
