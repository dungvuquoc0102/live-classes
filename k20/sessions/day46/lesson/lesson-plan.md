# Day 46: Search & Pagination, Mutating Data, Error, Accessibility, Authentication, Metadata trong Next.js

## Chương 10 — Adding Search and Pagination

**Mục tiêu quan sát được:** học viên gõ vào ô tìm kiếm thì URL đổi thành `?query=...&page=1`; sao chép URL sang tab khác vẫn ra đúng kết quả.

**Giải thích.** Tình huống: "Anh gửi link danh sách đã lọc cho đồng nghiệp thì link phải hiện đúng kết quả." Ba lợi ích của URL params (theo Learn): link lưu/chia sẻ được; Server Component đọc trực tiếp để render; dễ theo dõi hành vi người dùng. Ba hook: `useSearchParams` (đọc params), `usePathname` (đường dẫn hiện tại), `useRouter` (đổi URL bằng `replace`). Luồng: người dùng gõ → URL đổi → server fetch lại → bảng render lại ở server.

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

**Kiểm tra:** _đã chạy_ (build + trình duyệt thật, bản hoàn chỉnh): gõ "Product 7" → `?query=Product+7&page=1`, bảng còn 1 dòng; mở `?query=product&page=2` hiển thị đúng trang 2. Mô phỏng sự kiện nhập kèm debounce 300ms đã chạy ở bản dựng sạch (xem cuối giáo án). _Chỉ đọc code:_ các bước trung gian có `console.log`.

---

## Chương 11 — Mutating Data

**Mục tiêu quan sát được:** thêm, sửa, xóa sản phẩm xong thì quay lại danh sách và thấy thay đổi, không cần viết route API riêng trong Next.

**Giải thích .** Server Action là hàm async chạy trên server, gọi từ `<form action={...}>`; không phải tự viết endpoint (Next tạo POST endpoint phía sau). Form gửi `FormData`. Luồng của project: **form → Server Action → `fetch` tới Express API → `revalidatePath` → `redirect`**. Lưu ý bảo mật ngắn: Server Action cũng là một endpoint công khai nên luôn kiểm tra dữ liệu ở server (chương 13 làm kỹ hơn) và xác thực người dùng (chương 14).

**Các bước demo (tạo mới).**

1. Tạo route `create/page.tsx` và `ProductForm.tsx` (lúc này là Server Component, form thuần HTML).
2. Tạo `app/lib/actions.ts` với `"use server"`. Bước đầu chỉ `console.log` các giá trị `formData.get(...)`, nhấn gửi và nhìn **terminal chạy `pnpm dev`** (không phải console trình duyệt). Cho học viên in `typeof price` để thấy là `string`.
3. Thêm Zod: `z.coerce.number()` đổi chuỗi thành số.
4. Gọi `createProduct`, rồi `revalidatePath` (danh sách và tổng quan) và `redirect`.

**Sửa:** route động `[id]/edit`, đọc `params`, lấy sản phẩm bằng `getProductById`, đổ vào `defaultValue`; truyền `id` bằng `updateProductAction.bind(null, id)` (không viết `action={update(id)}`).

**Xóa:** bọc nút trong `<form action={deleteProductAction.bind(null, product.id)}>`; vì đang ở đúng trang danh sách nên chỉ cần `revalidatePath`, không cần `redirect`.

`app/lib/actions.ts` (chương 11):

```ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "@/app/lib/products";

const ProductSchema = z.object({
  name: z.string().trim().min(1),
  price: z.coerce.number().gt(0),
});

export async function createProductAction(formData: FormData) {
  const { name, price } = ProductSchema.parse({
    name: formData.get("name"),
    price: formData.get("price"),
  });

  await createProduct({ name, price });

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products");
}

export async function updateProductAction(id: number, formData: FormData) {
  const { name, price } = ProductSchema.parse({
    name: formData.get("name"),
    price: formData.get("price"),
  });

  await updateProduct(id, { name, price });

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products");
}

export async function deleteProductAction(id: number) {
  await deleteProduct(id);

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
}
```

`app/dashboard/products/ProductForm.tsx` (Server Component, dùng chung cho thêm và sửa):

```tsx
import type { Product } from "@/app/lib/products";

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  product?: Product | null;
};

export default function ProductForm({ action, product }: Props) {
  return (
    <form action={action}>
      <p>
        <label htmlFor="name">Tên sản phẩm</label>
        <br />
        <input id="name" name="name" defaultValue={product?.name ?? ""} />
      </p>
      <p>
        <label htmlFor="price">Giá (đồng)</label>
        <br />
        <input
          id="price"
          name="price"
          type="number"
          defaultValue={product?.price ?? ""}
        />
      </p>
      <button type="submit">
        {product ? "Lưu thay đổi" : "Thêm sản phẩm"}
      </button>
    </form>
  );
}
```

`app/dashboard/products/create/page.tsx`:

```tsx
import { createProductAction } from "@/app/lib/actions";
import ProductForm from "../ProductForm";

export default function Page() {
  return (
    <section>
      <h2>Thêm sản phẩm</h2>
      <ProductForm action={createProductAction} />
    </section>
  );
}
```

`app/dashboard/products/[id]/edit/page.tsx` (chưa xử lý không tìm thấy, chương 12 làm tiếp):

```tsx
import { Suspense } from "react";
import { updateProductAction } from "@/app/lib/actions";
import { getProductById } from "@/app/lib/products";
import ProductForm from "../../ProductForm";

type Props = { params: Promise<{ id: string }> };

async function EditForm({ params }: Props) {
  const id = Number((await params).id);
  const product = await getProductById(id);

  return (
    <ProductForm
      product={product}
      action={updateProductAction.bind(null, id)}
    />
  );
}

export default function Page({ params }: Props) {
  return (
    <section>
      <h2>Sửa sản phẩm</h2>
      <Suspense fallback={<p>Đang tải...</p>}>
        <EditForm params={params} />
      </Suspense>
    </section>
  );
}
```

`app/dashboard/products/page.tsx` (thêm liên kết "Thêm sản phẩm", cột "Hành động" có Sửa và Xóa):

```tsx
import Link from "next/link";
import { Suspense } from "react";
import { deleteProductAction } from "@/app/lib/actions";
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
              <th scope="col">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((product) => (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{product.price.toLocaleString("vi-VN")} đ</td>
                <td>
                  <Link href={`/dashboard/products/${product.id}/edit`}>
                    Sửa
                  </Link>
                  <form action={deleteProductAction.bind(null, product.id)}>
                    <button type="submit" aria-label={`Xóa ${product.name}`}>
                      Xóa
                    </button>
                  </form>
                </td>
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
      <p>
        <Link href="/dashboard/products/create">Thêm sản phẩm</Link>
      </p>
      <Suspense fallback={<p>Đang tải danh sách...</p>}>
        <ProductTable searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
```

**Điểm dừng:**

- "Gửi form xong, `console.log` hiện ở đâu: terminal hay DevTools? Vì sao?" (Terminal: action chạy trên server).
- "Ô giá `type=number` mà `typeof` ra gì?" (`string`; vì vậy cần `z.coerce`).
- "Vì sao không viết `action={updateProductAction(id)}` mà dùng `bind`?" (Viết như vậy sẽ gọi hàm ngay lúc render; `bind` tạo hàm mới nhận sẵn `id`).
- "Thử xóa dòng `revalidatePath` rồi thêm sản phẩm. Quan sát và so sánh với khi có." (Kết quả để học viên tự quan sát; giáo án này **chưa kiểm chứng** hành vi khi bỏ dòng đó.)

**Lỗi dễ gặp:** thiếu `"use server"` ở đầu `actions.ts`; viết `redirect` trước `revalidatePath`; truyền sai thứ tự tham số `(id, formData)` khi dùng `bind`; quên `name=` trên input nên `formData.get` trả `null`.

**Thực hành.** Bắt buộc: thêm 1 sản phẩm, sửa giá, xóa nó. Gợi ý: kiểm tra terminal có in dữ liệu form không. Mở rộng: thêm trường `Mô tả` (cần sửa cả API nên chỉ khuyến khích nếu còn thời gian) hoặc đổi nhãn nút xóa.

**Kiểm tra:** _đã chạy_ thêm, sửa, xóa qua trình duyệt thật (kết quả: sau thêm về `/dashboard/products`; sửa giá 250.000 → 199.000 đã thấy trong bảng; xóa xong bảng không còn dòng). _Chỉ đọc code:_ các bước `console.log` đầu tiên và hành vi khi bỏ `revalidatePath`.

---

## Chương 12 — Handling Errors

**Mục tiêu quan sát được:** (a) khi action ném lỗi, người dùng thấy giao diện thân thiện có nút "Thử lại"; (b) mở `/dashboard/products/99999/edit` thấy trang 404 riêng của sản phẩm.

**Giải thích.** Hai loại lỗi: lỗi bất ngờ (API sập, bug) → `error.tsx`; tài nguyên không tồn tại → `notFound()` + `not-found.tsx`. `notFound` được ưu tiên hơn `error.tsx`. `error.tsx` bắt buộc là Client Component, nhận `error` và `reset`.

**Các bước demo.**

1. Thêm `try/catch` quanh lệnh gọi API trong `createProductAction` và `updateProductAction`, trả về `{ message }`. **Gọi `redirect` bên ngoài `try/catch`** vì `redirect` hoạt động bằng cách ném một lỗi đặc biệt, đặt trong `try` sẽ bị `catch` nuốt mất. Lúc này `{ message }` chưa hiện lên giao diện; chương 13 mới hiển thị. Vì kiểu của `<form action>` không nhận giá trị trả về nên `ProductForm` tạm ép kiểu, chương 13 bỏ ép kiểu này.
2. `deleteProductAction` cố ý **không** có `try/catch` để lỗi nổi lên cho `error.tsx` bắt.
3. Tạo `products/error.tsx`. Để thấy được, tạm thêm `throw new Error("Failed to Delete Product");` ở đầu `deleteProductAction`, bấm Xóa, thấy UI lỗi và nút "Thử lại". **Xóa dòng `throw` sau khi thử.** Lưu ý: "Thử lại" chỉ render lại phân đoạn lỗi, **không chạy lại action**; nên nếu dòng `throw` còn đó mà bấm "Thử lại", danh sách vẫn hiện lại bình thường (đã quan sát). Chỉ khi bấm Xóa lần nữa mới lỗi lại.
4. Mở `/dashboard/products/99999/edit` ở bản chương 11: vì `getProductById` trả `null`, form sẽ hiện trống chứ không báo gì (_chỉ đọc code, chưa chạy riêng ở mốc này_). Sau đó thêm `notFound()` vào trang sửa và tạo `[id]/edit/not-found.tsx`.
5. Giải thích vì sao `getProductById` trong `products.ts` trả `null` cho 404 (đó là chỗ để `notFound()` hoạt động).

`app/lib/actions.ts` (chương 12):

```ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "@/app/lib/products";

const ProductSchema = z.object({
  name: z.string().trim().min(1),
  price: z.coerce.number().gt(0),
});

export async function createProductAction(formData: FormData) {
  const { name, price } = ProductSchema.parse({
    name: formData.get("name"),
    price: formData.get("price"),
  });

  try {
    await createProduct({ name, price });
  } catch {
    return { message: "Lỗi API: không thể thêm sản phẩm." };
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products"); // redirect phải nằm NGOÀI try/catch
}

export async function updateProductAction(id: number, formData: FormData) {
  const { name, price } = ProductSchema.parse({
    name: formData.get("name"),
    price: formData.get("price"),
  });

  try {
    await updateProduct(id, { name, price });
  } catch {
    return { message: "Lỗi API: không thể cập nhật sản phẩm." };
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products");
}

export async function deleteProductAction(id: number) {
  await deleteProduct(id); // không bắt lỗi: để error.tsx xử lý

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
}
```

`app/dashboard/products/ProductForm.tsx` (chương 12, có ép kiểu tạm):

```tsx
import type { Product } from "@/app/lib/products";

type Props = {
  action: (formData: FormData) => void | Promise<void | { message: string }>;
  product?: Product | null;
};

export default function ProductForm({ action, product }: Props) {
  return (
    <form action={action as (formData: FormData) => void | Promise<void>}>
      <p>
        <label htmlFor="name">Tên sản phẩm</label>
        <br />
        <input id="name" name="name" defaultValue={product?.name ?? ""} />
      </p>
      <p>
        <label htmlFor="price">Giá (đồng)</label>
        <br />
        <input
          id="price"
          name="price"
          type="number"
          defaultValue={product?.price ?? ""}
        />
      </p>
      <button type="submit">
        {product ? "Lưu thay đổi" : "Thêm sản phẩm"}
      </button>
    </form>
  );
}
```

`app/dashboard/products/error.tsx`:

```tsx
"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main>
      <h2>Đã có lỗi xảy ra!</h2>
      <button onClick={() => reset()}>Thử lại</button>
    </main>
  );
}
```

`app/dashboard/products/[id]/edit/page.tsx` (thêm `notFound`):

```tsx
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updateProductAction } from "@/app/lib/actions";
import { getProductById } from "@/app/lib/products";
import ProductForm from "../../ProductForm";

type Props = { params: Promise<{ id: string }> };

async function EditForm({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const product = await getProductById(id);
  if (!product) notFound();

  return (
    <ProductForm
      product={product}
      action={updateProductAction.bind(null, id)}
    />
  );
}

export default function Page({ params }: Props) {
  return (
    <section>
      <h2>Sửa sản phẩm</h2>
      <Suspense fallback={<p>Đang tải...</p>}>
        <EditForm params={params} />
      </Suspense>
    </section>
  );
}
```

`app/dashboard/products/[id]/edit/not-found.tsx`:

```tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h2>404 - Không tìm thấy</h2>
      <p>Không tìm thấy sản phẩm bạn yêu cầu.</p>
      <Link href="/dashboard/products">Quay lại danh sách</Link>
    </main>
  );
}
```

**Điểm dừng hỏi học viên:**

- "Nếu `redirect()` đặt trong `try`, chuyện gì xảy ra?" (Bị `catch` bắt, người dùng không được chuyển trang.)
- "`error.tsx` đặt ở `products/` thì bắt lỗi của những route nào?" (Tất cả route con, kể cả `[id]/edit`.)
- "Trang 404 và `error.tsx` cùng có thể hiện, cái nào thắng?" (`notFound`.)

**Ghi chú kỹ thuật cần biết trước:** vì trang dùng streaming (`<Suspense>`), khi `notFound()` chạy sau khi phản hồi đã bắt đầu gửi thì giao diện là trang 404 nhưng **mã HTTP vẫn là 200** (đã đo trên bản dựng sạch, chưa đo lại trên bản sao project buổi 44). Nếu học viên hỏi về SEO, trả lời đây là hệ quả của streaming; không đi sâu.

**Thực hành.** Bắt buộc: gây lỗi ở `deleteProductAction`, xem UI, bấm "Thử lại" sau khi gỡ dòng `throw`. Mở rộng: tạo `not-found.tsx` chung cho cả `products/`.

**Kiểm tra:** _đã chạy (bản dựng sạch):_ ném lỗi trong `deleteProductAction` → hiện "Đã có lỗi xảy ra!" + "Thử lại", header vẫn còn; bấm "Thử lại" (lúc đó dòng `throw` vẫn còn) → danh sách hiện lại vì action không chạy lại; Riêng `/dashboard/products/99999/edit` → trang 404 tùy biến đã chạy trên bản sao project buổi 44. Mã HTTP của trang 404 là 200 (nêu ở trên).

---

## Chương 13 — Improving Accessibility

**Mục tiêu quan sát được:** gửi form thêm sản phẩm khi để trống thì dưới mỗi ô xuất hiện thông báo lỗi tiếng Việt, và `pnpm lint` cảnh báo khi ảnh thiếu `alt`.

**Giải thích.** Accessibility = ai cũng dùng được (bàn phím, trình đọc màn hình...). Ba thứ form của project đã làm đúng: HTML có ngữ nghĩa (`<label>`, `<input>`, `<table>` với `scope="col"`), nhãn gắn bằng `htmlFor`, vòng focus mặc định của trình duyệt. Chương này thêm: lint tự động bằng `eslint-plugin-jsx-a11y` (có sẵn trong `eslint-config-next`), và kiểm tra dữ liệu ở server để hiển thị lỗi. Kiểm tra phía client (`required`) tiện nhưng có thể bị qua mặt; kiểm tra ở server là "nguồn sự thật duy nhất".

**Các bước demo.**

1. Chạy `pnpm lint`. Trên project buổi 44 **đang có 2 cảnh báo (0 lỗi)** ở `app/layout.tsx`: `'geistSans' is assigned a value but never used` và `'geistMono' ...` (hai font khai báo mà không dùng). Dùng luôn cảnh báo này để giới thiệu lint, rồi xóa hai khai báo thừa hoặc bỏ qua. (Trên bản dựng sạch không có file `layout.tsx` cũ nên lint không in gì.) Tạo file tạm `app/dashboard/products/A11yDemo.tsx` có `<Image src="/product.svg" width={40} height={40} />` (thiếu `alt`) → lint cảnh báo `jsx-a11y/alt-text`. Thêm `alt` → hết cảnh báo. **Xóa file tạm.**
2. Gửi form rỗng ở bản chương 12: `parse` trong action ném `ZodError`, người dùng chỉ thấy giao diện `error.tsx` chung, không biết sai ở đâu (_chỉ đọc code, chưa chạy riêng ở mốc này_).
3. Đổi sang `safeParse`, thêm `type State`, trả `{ errors, message }` khi không hợp lệ.
4. Chuyển `ProductForm` thành Client Component, dùng `useActionState(action, initialState)` để lấy `[state, formAction, isPending]`. Bỏ ép kiểu `action as ...` của chương 12.
5. Hiển thị lỗi dưới từng ô với `aria-describedby` trỏ tới vùng chứa lỗi có `aria-live="polite"`.

`app/lib/actions.ts` (chương 13; Zod 4):

```ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "@/app/lib/products";

const ProductSchema = z.object({
  name: z
    .string({ error: "Vui lòng nhập tên sản phẩm." })
    .trim()
    .min(1, "Vui lòng nhập tên sản phẩm."),
  price: z.coerce
    .number({ error: "Giá phải là số." })
    .gt(0, "Giá phải lớn hơn 0."),
});

export type State = {
  errors?: { name?: string[]; price?: string[] };
  message?: string | null;
};

export async function createProductAction(
  prevState: State,
  formData: FormData,
): Promise<State> {
  const validated = ProductSchema.safeParse({
    name: formData.get("name"),
    price: formData.get("price"),
  });
  if (!validated.success) {
    return {
      errors: z.flattenError(validated.error).fieldErrors,
      message: "Thiếu hoặc sai dữ liệu. Không thể thêm sản phẩm.",
    };
  }

  try {
    await createProduct(validated.data);
  } catch {
    return { message: "Lỗi API: không thể thêm sản phẩm." };
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products");
}

export async function updateProductAction(
  id: number,
  prevState: State,
  formData: FormData,
): Promise<State> {
  const validated = ProductSchema.safeParse({
    name: formData.get("name"),
    price: formData.get("price"),
  });
  if (!validated.success) {
    return {
      errors: z.flattenError(validated.error).fieldErrors,
      message: "Thiếu hoặc sai dữ liệu. Không thể cập nhật sản phẩm.",
    };
  }

  try {
    await updateProduct(id, validated.data);
  } catch {
    return { message: "Lỗi API: không thể cập nhật sản phẩm." };
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products");
}

export async function deleteProductAction(id: number) {
  await deleteProduct(id);

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
}
```

`app/dashboard/products/ProductForm.tsx` (chương 13, Client Component):

```tsx
"use client";

import { useActionState } from "react";
import type { State } from "@/app/lib/actions";
import type { Product } from "@/app/lib/products";

type Props = {
  action: (prevState: State, formData: FormData) => Promise<State>;
  product?: Product | null;
};

export default function ProductForm({ action, product }: Props) {
  const initialState: State = { message: null, errors: {} };
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction}>
      <p>
        <label htmlFor="name">Tên sản phẩm</label>
        <br />
        <input
          id="name"
          name="name"
          defaultValue={product?.name ?? ""}
          aria-describedby="name-error"
        />
      </p>
      <div id="name-error" aria-live="polite" aria-atomic="true">
        {state.errors?.name?.map((error) => (
          <p key={error}>{error}</p>
        ))}
      </div>

      <p>
        <label htmlFor="price">Giá (đồng)</label>
        <br />
        <input
          id="price"
          name="price"
          type="number"
          defaultValue={product?.price ?? ""}
          aria-describedby="price-error"
        />
      </p>
      <div id="price-error" aria-live="polite" aria-atomic="true">
        {state.errors?.price?.map((error) => (
          <p key={error}>{error}</p>
        ))}
      </div>

      <button type="submit" aria-disabled={isPending}>
        {product ? "Lưu thay đổi" : "Thêm sản phẩm"}
      </button>
      <div aria-live="polite" aria-atomic="true">
        {state.message && <p>{state.message}</p>}
      </div>
    </form>
  );
}
```

Hai file `create/page.tsx` và `[id]/edit/page.tsx` giữ nguyên như chương 12: `createProductAction` và `updateProductAction.bind(null, id)` vẫn truyền vào `action` của `ProductForm`; nay chữ ký của chúng là `(prevState, formData)` nên cần `bind(null, id)` khớp với tham số đầu tiên là `id`.

**Điểm dừng hỏi học viên:**

- "Vì sao action phải nhận thêm tham số `prevState` đầu tiên?" (Đó là quy ước của `useActionState`.)
- "`aria-live="polite"` để làm gì?" (Trình đọc màn hình đọc thông báo khi nội dung đổi, không ngắt lời người dùng.)
- "Nếu chỉ dùng `required` của trình duyệt thì ai vẫn gửi được dữ liệu sai?" (Ai gọi thẳng Server Action/API.)

**Lỗi/điều cần biết:**

- Chạy `pnpm lint` ở thư mục gốc project, không phải trong `api/`.
- **Form bị làm mới sau khi action trả lỗi** (React 19 đặt lại ô nhập về `defaultValue`). Đã quan sát: nhập `-1` vào giá và gửi → thông báo lỗi hiện nhưng ô giá quay về giá trị ban đầu. Người dùng phải nhập lại. Nếu học viên hỏi, giải thích đây là hành vi của React; cách khắc phục (trả lại giá trị đã nhập trong `State` và dùng làm `defaultValue`) nêu như phần mở rộng, không bắt buộc.

**Thực hành (10 phút).** Bắt buộc: kiểm tra form thêm bằng cách gửi trống, nhập giá `0`, nhập giá âm; xác nhận form sửa cũng hiện lỗi giá. Gợi ý khi vướng: `console.log(state)` trong component. Mở rộng: giữ lại giá trị đã nhập sau khi lỗi; thêm kiểm tra tên không trùng.

**Kiểm tra:** _đã chạy:_ lỗi lint `jsx-a11y/alt-text` xuất hiện rồi biến mất sau khi thêm `alt`; gửi trống ra đúng 2 thông báo "Vui lòng nhập tên sản phẩm." và "Giá phải lớn hơn 0."; giá `-1` → "Giá phải lớn hơn 0."; form sửa hiện lỗi giá; hành vi form bị reset (nêu trên). _Chỉ đọc code:_ không có.

---

## Chương 14 — Adding Authentication (35 phút)

**Mục tiêu quan sát được:** vào `/dashboard/products` khi chưa đăng nhập thì bị chuyển sang `/login`; đăng nhập đúng quay về trang đã định; sai mật khẩu hiện thông báo; bấm "Đăng xuất" thì về trang chủ và không vào lại được `/dashboard`.

**Giải thích (8 phút).** Authentication (bạn là ai) khác authorization (bạn được làm gì). Auth.js (NextAuth) lo session, đăng nhập, đăng xuất. Ta dùng **Credentials provider** (email + mật khẩu). `proxy.ts` chạy trước khi trang render, nên trang được bảo vệ không bắt đầu render nếu chưa đăng nhập. Mật khẩu luôn lưu dạng băm (bcrypt), so sánh bằng `bcrypt.compare`. Ở lớp, người dùng nằm trong mảng cố định ở `app/lib/users.ts`; thực tế lấy từ database (nói rõ khác biệt với Learn dùng Postgres).

**Các bước demo.**

1. Tạo `.env.local` với `AUTH_SECRET` sinh bằng `openssl rand -base64 32` (không dùng chuỗi mẫu bên dưới) và `AUTH_TRUST_HOST=true`.
2. `app/login/page.tsx` + `LoginForm.tsx` (Client Component, `useActionState(authenticate, undefined)` có `isPending`).
3. `auth.config.ts`: `pages.signIn`, callback `authorized` quyết định ai được vào `/dashboard`.
4. `proxy.ts`: `export default NextAuth(authConfig).auth` và `matcher`.
5. `app/lib/users.ts`: sinh mã băm bằng `node -e "console.log(require('bcryptjs').hashSync('123456',10))"` rồi dán vào file. Tài khoản demo: `admin@example.com` / `123456` (chỉ dùng chạy thử trên máy).
6. `auth.ts`: `Credentials({ authorize })` validate bằng Zod, `getUser`, `bcrypt.compare`.
7. Thêm action `authenticate` vào `actions.ts` (bắt `AuthError`, **`throw error` lại** với lỗi khác vì redirect sau đăng nhập cũng là lỗi được ném ra).
8. Thêm nút đăng xuất vào `dashboard/layout.tsx` bằng Server Action nội tuyến gọi `signOut`.

`.env.local`:

```bash
AUTH_SECRET=thay-bang-chuoi-sinh-tu-openssl-rand-base64-32
AUTH_TRUST_HOST=true
```

`auth.config.ts`:

```ts
import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: { signIn: "/login" },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isOnDashboard = nextUrl.pathname.startsWith("/dashboard");
      if (isOnDashboard) {
        return isLoggedIn; // false => chuyển về trang /login
      } else if (isLoggedIn && nextUrl.pathname === "/login") {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }
      return true;
    },
  },
  providers: [], // thêm provider ở auth.ts
} satisfies NextAuthConfig;
```

`auth.ts`:

```ts
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { getUser } from "@/app/lib/users";

export const { auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsedCredentials = z
          .object({ email: z.email(), password: z.string().min(6) })
          .safeParse(credentials);

        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;
          const user = await getUser(email);
          if (!user) return null;
          const passwordsMatch = await bcrypt.compare(password, user.password);
          if (passwordsMatch) return user;
        }
        return null;
      },
    }),
  ],
});
```

`proxy.ts`:

```ts
import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.png$).*)"],
};
```

`app/lib/users.ts`:

```ts
export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
};

// Demo: dữ liệu người dùng cố định, mật khẩu đã băm bằng bcrypt (mật khẩu gốc: 123456)
const users: User[] = [
  {
    id: "1",
    name: "Admin",
    email: "admin@example.com",
    password: "$2b$10$4p2L8aOpdRy0IZuDhB2DIuP.KR8w5fsz6aZFSR83tMuDZDcmCHnEm",
  },
];

export async function getUser(email: string) {
  return users.find((user) => user.email === email);
}
```

`app/lib/actions.ts` (chương 14, toàn bộ file gồm cả phần từ chương 13 + `authenticate`):

```ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn } from "@/auth";
import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "@/app/lib/products";

const ProductSchema = z.object({
  name: z
    .string({ error: "Vui lòng nhập tên sản phẩm." })
    .trim()
    .min(1, "Vui lòng nhập tên sản phẩm."),
  price: z.coerce
    .number({ error: "Giá phải là số." })
    .gt(0, "Giá phải lớn hơn 0."),
});

export type State = {
  errors?: { name?: string[]; price?: string[] };
  message?: string | null;
};

export async function createProductAction(
  prevState: State,
  formData: FormData,
): Promise<State> {
  const validated = ProductSchema.safeParse({
    name: formData.get("name"),
    price: formData.get("price"),
  });
  if (!validated.success) {
    return {
      errors: z.flattenError(validated.error).fieldErrors,
      message: "Thiếu hoặc sai dữ liệu. Không thể thêm sản phẩm.",
    };
  }

  try {
    await createProduct(validated.data);
  } catch {
    return { message: "Lỗi API: không thể thêm sản phẩm." };
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products");
}

export async function updateProductAction(
  id: number,
  prevState: State,
  formData: FormData,
): Promise<State> {
  const validated = ProductSchema.safeParse({
    name: formData.get("name"),
    price: formData.get("price"),
  });
  if (!validated.success) {
    return {
      errors: z.flattenError(validated.error).fieldErrors,
      message: "Thiếu hoặc sai dữ liệu. Không thể cập nhật sản phẩm.",
    };
  }

  try {
    await updateProduct(id, validated.data);
  } catch {
    return { message: "Lỗi API: không thể cập nhật sản phẩm." };
  }

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
  redirect("/dashboard/products");
}

export async function deleteProductAction(id: number) {
  await deleteProduct(id);

  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard");
}

export async function authenticate(
  prevState: string | undefined,
  formData: FormData,
) {
  try {
    await signIn("credentials", formData);
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return "Email hoặc mật khẩu không đúng.";
        default:
          return "Đã có lỗi xảy ra.";
      }
    }
    throw error; // quan trọng: redirect sau khi đăng nhập thành công cũng là một "lỗi" được ném ra
  }
}
```

`app/login/page.tsx`:

```tsx
import { Suspense } from "react";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <main>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
```

`app/login/LoginForm.tsx`:

```tsx
"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { authenticate } from "@/app/lib/actions";

export default function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const [errorMessage, formAction, isPending] = useActionState(
    authenticate,
    undefined,
  );

  return (
    <form action={formAction}>
      <h1>Đăng nhập để tiếp tục</h1>
      <p>
        <label htmlFor="email">Email</label>
        <br />
        <input id="email" name="email" type="email" required />
      </p>
      <p>
        <label htmlFor="password">Mật khẩu</label>
        <br />
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
        />
      </p>
      <input type="hidden" name="redirectTo" value={callbackUrl} />
      <button type="submit" aria-disabled={isPending}>
        Đăng nhập
      </button>
      <div aria-live="polite" aria-atomic="true">
        {errorMessage && <p>{errorMessage}</p>}
      </div>
    </form>
  );
}
```

`app/dashboard/layout.tsx` (thêm nút Đăng xuất):

```tsx
import Link from "next/link";
import { signOut } from "@/auth";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header>
        <h1>Quản lý sản phẩm</h1>
        <nav aria-label="Menu chính">
          <Link href="/">Trang chủ</Link> |{" "}
          <Link href="/dashboard">Tổng quan</Link> |{" "}
          <Link href="/dashboard/products">Sản phẩm</Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button type="submit">Đăng xuất</button>
          </form>
        </nav>
      </header>
      <main>{children}</main>
    </>
  );
}
```

**Điểm dừng hỏi học viên:**

- "Vì sao `proxy.ts` mà không kiểm tra đăng nhập trong từng `page.tsx`?" (Chặn sớm trước khi render, một chỗ duy nhất.)
- "Đã đăng nhập mà gõ `/login` thì sao?" (Về `/dashboard`.)
- "Vì sao lưu mật khẩu đã băm chứ không lưu `123456`?" (Lộ dữ liệu vẫn không biết mật khẩu gốc.)
- "Authentication hay authorization: việc chỉ cho tài khoản admin xóa sản phẩm?" (Authorization; project chưa làm, nêu như hướng mở rộng.)

**Lỗi dễ gặp:**

- Chạy `pnpm build && pnpm start` mà thiếu `AUTH_TRUST_HOST=true` → log báo `UntrustedHost: Host must be trusted`; _đã thử_: bấm đăng nhập với đúng tài khoản thì trình duyệt dừng ở `/api/auth/callback/credentials`, không vào được `/dashboard`. `pnpm dev` thì không bị. Lúc dạy dùng `pnpm dev`; nếu demo bản build thì giữ dòng `AUTH_TRUST_HOST=true`. Chưa kiểm tra cấu hình khi triển khai thật (ví dụ Vercel); đọc tài liệu Auth.js trước khi đặt `AUTH_TRUST_HOST` ở production.
- Quên `throw error` trong `authenticate` → đăng nhập đúng mà không được chuyển trang.
- Thiếu `AUTH_SECRET`.
- Sau khi đăng nhập sai, **ô email bị làm mới thành rỗng** (cùng cơ chế reset form ở chương 13). Học viên cần nhập lại email.
- Thêm `.env.local` vào `.gitignore` (project mặc định đã bỏ qua file `.env*`; kiểm tra trước khi đẩy lên GitHub).

**Thực hành (10 phút).** Bắt buộc: đăng nhập sai (kỳ vọng thấy "Email hoặc mật khẩu không đúng."), đăng nhập đúng, đăng xuất, thử vào lại `/dashboard`. Mở rộng: hiển thị tên người dùng ở header (cần `auth()` đặt trong `<Suspense>`); thêm người dùng thứ hai.

**Kiểm tra:** _đã chạy_ trên project buổi 44 (dev và production có `AUTH_TRUST_HOST=true`): chưa đăng nhập → `/login?callbackUrl=...`; sai mật khẩu → "Email hoặc mật khẩu không đúng."; đúng → về `/dashboard/products`; đăng nhập rồi vào `/login` → `/dashboard`; đăng xuất → `/`; vào lại `/dashboard` → `/login`. `UntrustedHost` xuất hiện trên bản `pnpm start` khi thiếu `AUTH_TRUST_HOST`.

---

## Chương 15 — Adding Metadata (20 phút)

**Mục tiêu quan sát được:** tab trình duyệt hiện "Sản phẩm | Quản lý sản phẩm", "Thêm sản phẩm | Quản lý sản phẩm"..., có favicon, và `<head>` (xem bằng View Source) có `<title>` và `<meta name="description">`.

**Giải thích (6 phút).** Metadata là dữ liệu mô tả trang nằm trong `<head>` (title, description, Open Graph, favicon) giúp SEO và hiển thị khi chia sẻ link. Hai cách trong Next: _config-based_ (export `metadata` hoặc `generateMetadata` trong `layout.tsx`/`page.tsx`) và _file-based_ (`favicon.ico`, `icon.*`, `opengraph-image.*`, `robots.txt`, `sitemap.xml`). Metadata của trang con ghi đè trang cha.

**Các bước demo.**

1. Ở `app/layout.tsx` thay `metadata` mặc định ("Create Next App") bằng `title.template` + `default` + `description`. Giữ nguyên các phần khác của file (font, `className`).
2. Thêm `export const metadata = { title: "Sản phẩm" }` vào các trang; template tự thành "Sản phẩm | Quản lý sản phẩm".
3. Trang sửa: `generateMetadata` lấy tên sản phẩm (phần mở rộng ngoài Learn).
4. Thêm `app/icon.svg`: Next tự thêm `<link rel="icon">` vào `<head>`.

`app/layout.tsx` (chỉ thay khối `metadata`, giữ phần còn lại):

```tsx
export const metadata: Metadata = {
  title: {
    template: "%s | Quản lý sản phẩm",
    default: "Quản lý sản phẩm",
  },
  description: "Dashboard quản lý sản phẩm viết bằng Next.js App Router.",
};
```

`app/dashboard/page.tsx` (thêm 2 dòng: import `Metadata` và export `metadata`):

```tsx
import type { Metadata } from "next";
// ...
export const metadata: Metadata = { title: "Tổng quan" };
```

`app/dashboard/products/page.tsx` (thêm tương tự):

```tsx
export const metadata: Metadata = { title: "Sản phẩm" };
```

`app/dashboard/products/create/page.tsx`:

```tsx
import type { Metadata } from "next";
import { createProductAction } from "@/app/lib/actions";
import ProductForm from "../ProductForm";

export const metadata: Metadata = { title: "Thêm sản phẩm" };

export default function Page() {
  return (
    <section>
      <h2>Thêm sản phẩm</h2>
      <ProductForm action={createProductAction} />
    </section>
  );
}
```

`app/dashboard/products/[id]/edit/page.tsx` (thêm `generateMetadata`):

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updateProductAction } from "@/app/lib/actions";
import { getProductById } from "@/app/lib/products";
import ProductForm from "../../ProductForm";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductById(Number((await params).id));
  return { title: product ? `Sửa ${product.name}` : "Không tìm thấy sản phẩm" };
}

async function EditForm({ params }: Props) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const product = await getProductById(id);
  if (!product) notFound();

  return (
    <ProductForm
      product={product}
      action={updateProductAction.bind(null, id)}
    />
  );
}

export default function Page({ params }: Props) {
  return (
    <section>
      <h2>Sửa sản phẩm</h2>
      <Suspense fallback={<p>Đang tải...</p>}>
        <EditForm params={params} />
      </Suspense>
    </section>
  );
}
```

`app/login/page.tsx`:

```tsx
import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function LoginPage() {
  return (
    <main>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
```

`app/icon.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#2563eb"/><text x="16" y="23" font-size="20" text-anchor="middle" fill="#fff" font-family="sans-serif">P</text></svg>
```

**Điểm dừng hỏi học viên:**

- "Nếu không có `title.template`, đổi tên ứng dụng thì phải sửa bao nhiêu file?" (Tất cả các trang.)
- "Mở View Source trang `/login`: thẻ `<title>` hiện gì?" (`Đăng nhập | Quản lý sản phẩm`.)
- "Trang sửa sản phẩm lấy tên từ đâu để đặt title?" (Từ API, qua `generateMetadata`.)

**Lỗi dễ gặp:** export `metadata` trong Client Component (không được; chỉ ở Server Component); trùng lặp tên app ở từng trang vì không dùng `template`.

**Thực hành (8 phút).** Bắt buộc: đặt title cho `/login`, `/dashboard`, `/dashboard/products/create`, trang sửa sản phẩm (đúng 4 trang mà Learn nêu). Mở rộng: thêm `keywords` hoặc `openGraph` (title, description) trong `metadata` gốc; file `opengraph-image.png` (giáo án này **không dựng và không chạy thử** ảnh Open Graph).

**Kiểm tra:** _đã chạy:_ `<title>` "Đăng nhập | Quản lý sản phẩm", "Sản phẩm | Quản lý sản phẩm", "Thêm sản phẩm | Quản lý sản phẩm", "Sửa <tên sản phẩm> | Quản lý sản phẩm", "Tổng quan | Quản lý sản phẩm"; thẻ `<meta name="description">`; `<link rel="icon" href="/icon.svg?...">`. _Chưa chạy:_ Open Graph image.

---
