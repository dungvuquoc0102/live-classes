# Buổi 47: Mutating Data - Server Actions tạo, sửa và xóa hóa đơn

## Server Actions và tạo hóa đơn

### Lý thuyết

Đến buổi 46, ứng dụng `my-app-2` chỉ đọc dữ liệu (fetch danh sách, tìm kiếm, phân trang). Buổi này ghi dữ liệu: tạo, sửa, xóa hóa đơn. Theo Next.js Learn, Server Action là hàm bất đồng bộ chạy trên server, gọi thẳng từ Client hoặc Server Component mà không cần tự viết route API riêng. Khai báo bằng directive `"use server"`: đặt ở đầu file thì toàn bộ hàm export trong file đó là Server Action; có thể đặt ngay trong thân một async function nếu muốn khai báo tại chỗ, nhưng để dễ quản lý, lớp sẽ gom các action vào một file riêng `app/actions.ts`, song song với `app/data.ts` (vốn chỉ đọc) - giống cách Learn tách `app/lib/actions.ts` khỏi `app/lib/data.ts`.

Cách dùng: truyền action thẳng vào thuộc tính `action` của thẻ `<form>` (`<form action={createInvoice}>`). Khi submit, Next.js tự đóng gói các input thành một `FormData`, truyền cho action; bên trong đọc giá trị bằng `formData.get("ten-field")`. Input `type="number"` vẫn trả về chuỗi, nên cần ép kiểu. Buổi 25 đã học Zod để kiểm tra dữ liệu - tái sử dụng ở đây: định nghĩa schema cho hóa đơn, dùng `z.coerce.number()` để vừa ép kiểu vừa validate trong một bước.

Ghi dữ liệu xong, danh sách hóa đơn hiển thị ở `/dashboard/invoices` phải đổi theo, nhưng trang đó đã được Next.js cache ở Client Router Cache. `revalidatePath(path)` (từ `next/cache`) xóa cache của đúng `path` đó, buộc server render lại với dữ liệu mới ở lần ghé tiếp theo. `redirect(path)` (từ `next/navigation`) điều hướng người dùng về trang danh sách ngay sau khi tạo xong. Hai hàm này luôn đi cùng nhau khi action dẫn người dùng rời khỏi trang hiện tại.

Khác với ví dụ gốc của Learn (lưu USD nên nhân `amount` với 100 để tránh sai số thập phân khi lưu "cents"), dữ liệu `invoices.amount` trong `db.sql` của lớp đã là số nguyên VNĐ - không có phần thập phân cần quy đổi, nên action của lớp lưu thẳng `amount` đã coerce, không nhân 100.

### Thực hành

Cài Zod vào `my-app-2`. Đứng ở gốc project `my-app-2` - nơi có `package.json` - rồi chạy:

```bash
pnpm add zod
```

Không chạy lệnh này từ một thư mục con như `app/dashboard/invoices`: `pnpm add` tạo/cập nhật `package.json` và `node_modules` ngay tại thư mục đang đứng, không tự tìm lên gốc project như một số lệnh khác.

**Bước 1 - Thêm hàm đọc danh sách khách hàng.** Form tạo hóa đơn cần một dropdown khách hàng; `app/data.ts` hiện chưa có hàm này, thêm vào cuối file:

```ts
// app/data.ts
export async function fetchCustomers() {
  const data = await sql`SELECT id, name FROM customers ORDER BY name ASC;`;
  return data;
}
```

**Bước 2 - Tạo `app/actions.ts`:**

```ts
// app/actions.ts
"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";

const sql = neon(`${process.env.DATABASE_URL}`);

const InvoiceSchema = z.object({
  customerId: z.uuid(),
  amount: z.coerce.number().positive(),
  status: z.enum(["pending", "paid"]),
});

export async function createInvoice(formData: FormData) {
  const { customerId, amount, status } = InvoiceSchema.parse({
    customerId: formData.get("customerId"),
    amount: formData.get("amount"),
    status: formData.get("status"),
  });
  const date = new Date().toISOString().split("T")[0];

  await sql`
    INSERT INTO invoices (customer_id, amount, status, date)
    VALUES (${customerId}, ${amount}, ${status}, ${date})
  `;

  revalidatePath("/dashboard/invoices");
  redirect("/dashboard/invoices");
}
```

**Bước 3 - Form dùng chung cho tạo và sửa**, `app/ui/InvoiceForm.tsx` (phần sửa sẽ dùng lại ở phần 2):

```tsx
// app/ui/InvoiceForm.tsx
export default function InvoiceForm({
  customers,
  invoice,
  action,
}: {
  customers: { id: string; name: string }[];
  invoice?: { id: string; customer_id: string; amount: number; status: string };
  action: (formData: FormData) => void;
}) {
  return (
    <form action={action} className="flex flex-col gap-4">
      <select
        name="customerId"
        defaultValue={invoice?.customer_id ?? ""}
        required
      >
        <option value="" disabled>
          Chọn khách hàng
        </option>
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.name}
          </option>
        ))}
      </select>

      <input
        type="number"
        name="amount"
        placeholder="Số tiền (VNĐ)"
        defaultValue={invoice?.amount}
        required
      />

      <div className="flex gap-4">
        <label>
          <input
            type="radio"
            name="status"
            value="pending"
            defaultChecked={!invoice || invoice.status === "pending"}
          />{" "}
          Chưa thanh toán
        </label>
        <label>
          <input
            type="radio"
            name="status"
            value="paid"
            defaultChecked={invoice?.status === "paid"}
          />{" "}
          Đã thanh toán
        </label>
      </div>

      <button type="submit">{invoice ? "Lưu thay đổi" : "Tạo hóa đơn"}</button>
    </form>
  );
}
```

**Bước 4 - Trang tạo hóa đơn**, `app/dashboard/invoices/create/page.tsx`:

```tsx
import { fetchCustomers } from "@/app/data";
import { createInvoice } from "@/app/actions";
import InvoiceForm from "@/app/ui/InvoiceForm";

export default async function Page() {
  const customers = await fetchCustomers();
  return (
    <div>
      <div>Create Invoice</div>
      <InvoiceForm customers={customers} action={createInvoice} />
    </div>
  );
}
```

Thêm link vào `app/dashboard/invoices/page.tsx` (ngay trên `<Search />`):

```tsx
<Link href="/dashboard/invoices/create">+ Tạo hóa đơn</Link>
```

Chạy `pnpm dev`, mở `/dashboard/invoices/create`, chọn khách hàng, nhập số tiền, chọn trạng thái, bấm "Tạo hóa đơn". Kết quả mong đợi: trình duyệt chuyển về `/dashboard/invoices` và dòng mới xuất hiện đầu bảng (do `ORDER BY date DESC`, hóa đơn mới có `date` là hôm nay). Quan trọng: đừng dừng ở việc thấy dòng mới trên UI - mở Neon SQL Editor (hoặc `psql`) chạy `SELECT * FROM invoices ORDER BY date DESC LIMIT 1;` để xác nhận bản ghi đã nằm thật trong Postgres, không phải chỉ render tạm ở client.

**Lỗi dễ gặp:**

- Để nguyên `z.string().uuid()` kiểu Zod v3 trong khi project cài Zod v4 (buổi 25 đã dùng `z.email()` kiểu v4) sẽ báo lỗi hoặc cảnh báo deprecated; dùng `z.uuid()`.
- Quên import `redirect`/`revalidatePath` đúng module (`next/navigation` và `next/cache`) - nhầm hai module này là lỗi hay gặp nhất.
- `formData.get("customerId")` trả `null` khi học viên quên đặt `name` cho `<select>`: Zod báo lỗi "Invalid input" ngay tại dòng `parse`.
- Gọi `InvoiceSchema.parse` thay vì `safeParse` nên lỗi validation sẽ ném exception làm action crash; buổi này tạm chấp nhận (Learn cũng xử lý lỗi ở chương sau), nói rõ với học viên đây là điểm sẽ hoàn thiện tiếp, không phải đã xong.

### Áp dụng thực tế

Trong phần quản trị bán hàng, nhân viên chốt đơn cho khách bằng đúng form này: chọn khách hàng có sẵn, nhập số tiền, chọn trạng thái thanh toán. Kiến thức vừa thực hành nằm ở bước submit - server action nhận `FormData`, validate rồi `INSERT` thẳng vào Postgres. Phần `createInvoice` hiện dùng được thật vì đã ghi vào database thật, nhưng để vận hành thật cần thêm: kiểm tra người gọi action có đăng nhập và có quyền tạo hóa đơn hay không (hiện ai mở được URL cũng tạo được), và trả lỗi hiển thị trên form khi Zod từ chối dữ liệu thay vì để action crash.

## Cập nhật và xóa hóa đơn

### Lý thuyết

Sửa và xóa đều cần biết hóa đơn nào - tức cần `id`, nhưng `<form action={...}>` chỉ nhận một hàm có đúng kiểu `(formData: FormData) => void`, không thể gọi `<form action={updateInvoice(id)}>` để "truyền thêm tham số" vì đó gọi hàm ngay lúc render, không đợi submit. Next.js Learn dùng `Function.prototype.bind`: `updateInvoice.bind(null, id)` tạo ra một hàm mới đã "khóa cứng" `id` ở tham số đầu, phần còn lại (`formData`) vẫn chờ submit mới có. Hàm action vì vậy có thêm tham số đứng trước `formData`: `updateInvoice(id: string, formData: FormData)`. Cách khác là thêm `<input type="hidden" name="id" value={id} />`, nhưng Learn lưu ý giá trị đó sẽ lộ ra trong mã HTML - `bind` không để `id` xuất hiện ở DOM.

Trang sửa dùng route động: `app/dashboard/invoices/[id]/edit/page.tsx`. Từ buổi 46, lớp đã biết `searchParams` ở Next 16 là Promise phải `await`; `params` của route động cũng vậy: `params: Promise<{ id: string }>` rồi `const { id } = await props.params`.

Xóa khác tạo/sửa ở một điểm: xóa xong người dùng vẫn đang ở đúng `/dashboard/invoices` (bảng đang hiển thị), nên chỉ cần `revalidatePath("/dashboard/invoices")` để Next.js render lại bảng với dữ liệu mới - không cần `redirect` vì không cần chuyển trang.

### Thực hành

**Bước 1 - Thêm hàm đọc một hóa đơn theo id**, vào `app/data.ts`:

```ts
// app/data.ts
export async function fetchInvoiceById(id: string) {
  const data =
    await sql`SELECT id, customer_id, amount, status FROM invoices WHERE id = ${id};`;
  return data[0];
}
```

**Bước 2 - Thêm `updateInvoice` và `deleteInvoice` vào `app/actions.ts`:**

```ts
// app/actions.ts
export async function updateInvoice(id: string, formData: FormData) {
  const { customerId, amount, status } = InvoiceSchema.parse({
    customerId: formData.get("customerId"),
    amount: formData.get("amount"),
    status: formData.get("status"),
  });

  await sql`
    UPDATE invoices
    SET customer_id = ${customerId}, amount = ${amount}, status = ${status}
    WHERE id = ${id}
  `;

  revalidatePath("/dashboard/invoices");
  redirect("/dashboard/invoices");
}

export async function deleteInvoice(id: string) {
  await sql`DELETE FROM invoices WHERE id = ${id}`;
  revalidatePath("/dashboard/invoices");
}
```

**Bước 3 - Trang sửa**, `app/dashboard/invoices/[id]/edit/page.tsx`:

```tsx
import { fetchCustomers, fetchInvoiceById } from "@/app/data";
import { updateInvoice } from "@/app/actions";
import InvoiceForm from "@/app/ui/InvoiceForm";

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const [customers, invoice] = await Promise.all([
    fetchCustomers(),
    fetchInvoiceById(id),
  ]);
  const updateInvoiceWithId = updateInvoice.bind(null, id);

  return (
    <div>
      <div>Edit Invoice</div>
      <InvoiceForm
        customers={customers}
        invoice={invoice}
        action={updateInvoiceWithId}
      />
    </div>
  );
}
```

**Bước 4 - Nút Sửa/Xóa trên từng dòng**, sửa `app/ui/InvoiceList.tsx`:

```tsx
import Link from "next/link";
import { deleteInvoice } from "../actions";
import { fetchInvoices } from "../data";

export default async function InvoiceList({
  data,
}: {
  data: Awaited<ReturnType<typeof fetchInvoices>>;
}) {
  return (
    <table className="border border-collapse">
      <caption>Latest Invoices</caption>
      <thead>
        <tr>
          <th>ID</th>
          <th>Customer</th>
          <th>Amount</th>
          <th>Status</th>
          <th>Date</th>
          <th>Hành động</th>
        </tr>
      </thead>
      <tbody>
        {data.map((invoice) => {
          const deleteInvoiceWithId = deleteInvoice.bind(null, invoice.id);
          return (
            <tr key={invoice.id}>
              <td>{invoice.id}</td>
              <td>{invoice.name}</td>
              <td>{invoice.amount}</td>
              <td>{invoice.status}</td>
              <td>{new Date(invoice.date).toLocaleDateString("vi-VN")}</td>
              <td className="flex gap-2">
                <Link href={`/dashboard/invoices/${invoice.id}/edit`}>Sửa</Link>
                <form action={deleteInvoiceWithId}>
                  <button type="submit">Xóa</button>
                </form>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
```

Chạy thử: mở `/dashboard/invoices`, bấm "Sửa" trên một dòng - form hiện đúng khách hàng, số tiền, trạng thái của hóa đơn đó (do `defaultValue`/`defaultChecked` lấy từ `invoice`). Đổi trạng thái rồi lưu, quan sát bảng cập nhật đúng dòng đó. Bấm "Xóa" ở một dòng khác, quan sát dòng biến mất khỏi bảng mà trang không chuyển hướng (vẫn ở `/dashboard/invoices`). Kiểm tra lại bằng Neon SQL Editor: `SELECT COUNT(*) FROM invoices;` trước và sau khi xóa để thấy số dòng thật đã giảm, không chỉ UI ẩn đi.

**Lỗi dễ gặp:**

- Viết `updateInvoice(id)` (gọi hàm) thay vì `updateInvoice.bind(null, id)` (tạo hàm mới) trong `action={...}`: React báo lỗi vì `action` nhận giá trị trả về của `updateInvoice(id)` (một Promise), không phải một hàm.
- Quên `await props.params` ở trang `[id]/edit`, dùng `props.params.id` trực tiếp: TypeScript báo lỗi vì `params` là `Promise`, không có field `id`.
- Trộn thứ tự tham số: `deleteInvoice(formData, id)` khi hàm thực định nghĩa là `deleteInvoice(id, formData)` - `bind` gán tham số theo đúng thứ tự khai báo.
- `fetchInvoiceById` không tìm thấy `id` (gõ sai URL) trả về `undefined`; trang sẽ crash khi đọc `invoice.customer_id`. Buổi này chưa xử lý, chỉ nhắc học viên đây là giới hạn hiện tại.

### Áp dụng thực tế

Người quản lý mở lại một hóa đơn đã lập để sửa số tiền do nhập nhầm, hoặc xóa hẳn một hóa đơn trùng. Kiến thức nằm ở hai nút "Sửa"/"Xóa" trên danh sách: nút Sửa điều hướng sang route động mang theo `id` trong đường dẫn, nút Xóa gọi server action đã khóa `id` qua `bind` mà không cần rời trang. Phần này ghi/xóa thật trong Postgres nên dùng được trực tiếp cho luồng chỉnh sửa đơn giản; để dùng trong sản phẩm thật cần thêm: hộp thoại xác nhận trước khi xóa (tránh bấm nhầm mất dữ liệu), và kiểm tra quyền chỉnh sửa/xóa theo vai trò người dùng - ví dụ nhân viên thường không nên xóa được hóa đơn đã "paid".
