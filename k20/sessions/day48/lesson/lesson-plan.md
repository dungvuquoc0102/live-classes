# Buổi 48: Handling Errors, Accessibility, Authentication, Metadata (Next.js Learn) & Node.js Fundamentals

## Hoàn thiện Sửa/Xóa hóa đơn và xử lý lỗi (Handling Errors)

### Lý thuyết

Đến buổi 47, `my-app-2` chỉ có `createInvoice` (`app/action.ts`) và trang tạo hóa đơn. Trước khi xử lý lỗi, project cần có một hóa đơn đã tồn tại để sửa/xóa, nên buổi này hoàn thiện `updateInvoice`/`deleteInvoice` rồi mới xử lý lỗi trên chính các action đó - đúng thứ tự Next.js Learn dùng ở chương Mutating Data rồi mới qua chương Handling Errors.

Next.js phân hai loại lỗi khác nhau, xử lý bằng hai quy ước file khác nhau:

- **Tài nguyên không tồn tại** (sửa một hóa đơn đã bị xóa, gõ sai `id` trên URL): gọi `notFound()` từ `next/navigation`. Next.js render `not-found.tsx` gần nhất trong cây route.
- **Lỗi runtime bất ngờ** (mất kết nối DB, lỗi logic): để exception tự ném ra. Next.js bắt bằng React Error Boundary và render `error.tsx` gần nhất. File này bắt buộc là Client Component (`"use client"`).

Từ Next.js 16.3.0, `error.tsx` nhận prop `retry()` (bản trước đó dùng tên `reset()`) - gọi `retry()` sẽ render lại đúng phần cây đang lỗi mà không tải lại cả trang.

### Thực hành

**Bước 1 - Thêm các hàm còn thiếu vào `app/data.ts`** (đọc một hóa đơn theo id, cập nhật, xóa):

```ts
// app/data.ts - thêm vào cuối file, sau fetchCustomers()
export type Invoice = {
  id: string;
  customer_id: string;
  amount: number;
  status: "pending" | "paid";
};

export async function fetchInvoiceById(
  id: string,
): Promise<Invoice | undefined> {
  const data =
    await sql`SELECT id, customer_id, amount, status FROM invoices WHERE id = ${id};`;
  return data[0] as Invoice | undefined;
}

export async function updateInvoiceById(
  id: string,
  {
    customerId,
    amount,
    status,
  }: { customerId: string; amount: number; status: "pending" | "paid" },
) {
  await sql`
    UPDATE invoices
    SET customer_id = ${customerId}, amount = ${amount}, status = ${status}
    WHERE id = ${id};
  `;
}

export async function deleteInvoiceById(id: string) {
  await sql`DELETE FROM invoices WHERE id = ${id};`;
}
```

Cũng thêm `export type Customer = { id: string; name: string };` ngay trên `fetchCustomers()` và cho hàm đó trả về `Promise<Customer[]>` (ép kiểu `data as Customer[]`) - driver `@neondatabase/serverless` trả `Record<string, any>[]`, không tự khớp với kiểu `Customer`/`Invoice` TypeScript cần ở bước sau.

**Bước 2 - Thêm `updateInvoice`/`deleteInvoice` vào `app/action.ts`**, đồng thời đổi `createInvoice` sang nhận `(prevState, formData)` để trả lỗi về cho form (dùng chung với phần Accessibility ngay sau):

```ts
// app/action.ts
"use server";

import { makeInvoice, updateInvoiceById, deleteInvoiceById } from "./data";
import * as z from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

const FormSchema = z.object({
  id: z.string(),
  customerId: z.string({ error: "Vui lòng chọn khách hàng." }),
  amount: z.coerce.number().positive({ error: "Số tiền phải lớn hơn 0." }),
  status: z.enum(["pending", "paid"], {
    error: "Vui lòng chọn trạng thái hóa đơn.",
  }),
  date: z.iso.date(),
});

const InvoiceSchema = FormSchema.omit({ id: true, date: true });

export type InvoiceFormState = {
  errors?: { customerId?: string[]; amount?: string[]; status?: string[] };
  message?: string | null;
};

export async function createInvoice(
  _prevState: InvoiceFormState,
  formData: FormData,
): Promise<InvoiceFormState> {
  const result = InvoiceSchema.safeParse({
    customerId: formData.get("customerId"),
    amount: formData.get("amount"),
    status: formData.get("status"),
  });

  if (!result.success) {
    return {
      errors: result.error.flatten().fieldErrors,
      message: "Thiếu hoặc sai dữ liệu. Không tạo được hóa đơn.",
    };
  }

  const date = new Date().toISOString().split("T")[0];
  const { customerId, amount, status } = result.data;

  try {
    await makeInvoice({ customerId, amount, status, date });
  } catch {
    return { message: "Lỗi cơ sở dữ liệu: không tạo được hóa đơn." };
  }

  revalidatePath("/dashboard/invoices");
  redirect("/dashboard/invoices");
}

export async function updateInvoice(
  id: string,
  _prevState: InvoiceFormState,
  formData: FormData,
): Promise<InvoiceFormState> {
  const result = InvoiceSchema.safeParse({
    customerId: formData.get("customerId"),
    amount: formData.get("amount"),
    status: formData.get("status"),
  });

  if (!result.success) {
    return {
      errors: result.error.flatten().fieldErrors,
      message: "Thiếu hoặc sai dữ liệu. Không cập nhật được hóa đơn.",
    };
  }

  try {
    await updateInvoiceById(id, result.data);
  } catch {
    return { message: "Lỗi cơ sở dữ liệu: không cập nhật được hóa đơn." };
  }

  revalidatePath("/dashboard/invoices");
  redirect("/dashboard/invoices");
}

export async function deleteInvoice(id: string) {
  await deleteInvoiceById(id);
  revalidatePath("/dashboard/invoices");
}
```

> Trước đây `createInvoice(formData)` nhận một tham số; `<form action={...}>` của React vẫn gọi được hàm hai tham số kiểu `(prevState, formData)` miễn bọc qua `useActionState` ở Client Component - xem phần Accessibility.

**Bước 3 - Trang sửa hóa đơn**, `app/dashboard/invoices/[id]/edit/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { fetchCustomers, fetchInvoiceById } from "@/app/data";
import { updateInvoice } from "@/app/action";
import InvoiceForm from "@/app/ui/InvoiceForm";

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const [customers, invoice] = await Promise.all([
    fetchCustomers(),
    fetchInvoiceById(id),
  ]);

  if (!invoice) notFound();

  const updateInvoiceWithId = updateInvoice.bind(null, id);

  return (
    <div>
      <h1 className="text-2xl">Sửa hóa đơn</h1>
      <InvoiceForm
        customers={customers}
        invoice={invoice}
        action={updateInvoiceWithId}
      />
    </div>
  );
}
```

`app/dashboard/invoices/[id]/edit/not-found.tsx`:

```tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <h2>Không tìm thấy hóa đơn</h2>
      <Link href="/dashboard/invoices">Về danh sách hóa đơn</Link>
    </div>
  );
}
```

**Bước 4 - `app/dashboard/error.tsx`** (bắt lỗi runtime cho mọi route con của dashboard):

```tsx
"use client";

import { useEffect } from "react";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert">
      <h2>Đã có lỗi xảy ra</h2>
      <button type="button" onClick={() => retry()}>
        Thử lại
      </button>
    </div>
  );
}
```

**Bước 5 - Nút Sửa/Xóa trong `app/ui/InvoiceList.tsx`** (toàn bộ file, thay cho bản chỉ list ở buổi 46):

```tsx
import Link from "next/link";
import { deleteInvoice } from "../action";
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
          <th scope="col">ID</th>
          <th scope="col">Customer</th>
          <th scope="col">Amount</th>
          <th scope="col">Status</th>
          <th scope="col">Date</th>
          <th scope="col">Hành động</th>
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
                  <button
                    type="submit"
                    aria-label={`Xóa hóa đơn của ${invoice.name}`}
                  >
                    Xóa
                  </button>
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

Chạy `pnpm dev`. Thử ba ca: (1) mở `/dashboard/invoices/<id-có-thật>/edit` - form hiện đúng dữ liệu cũ; (2) mở một UUID hợp lệ nhưng không có trong bảng `invoices` (ví dụ `/dashboard/invoices/00000000-0000-0000-0000-000000000000/edit`) - phải ra `not-found.tsx`, không phải `error.tsx`; (3) tạm sửa `fetchInvoiceById` để ném lỗi (`throw new Error("test")` ngay đầu hàm), mở lại trang sửa - phải ra `error.tsx` của `dashboard` kèm nút "Thử lại", sau đó xóa dòng `throw` vừa thêm. Xóa một hóa đơn và xác nhận bằng Neon SQL Editor (`SELECT COUNT(*) FROM invoices;` trước/sau) rằng dòng đã mất thật trong Postgres, không chỉ ẩn trên UI.

**Lỗi dễ gặp:** Quên `"use client"` ở `error.tsx` - Next.js báo lỗi build ngay. Đặt `not-found.tsx` ở `app/dashboard/` (quá cao) khiến nó bắt luôn các route khác không liên quan tới hóa đơn. Viết `updateInvoice(id)` (gọi hàm) thay vì `updateInvoice.bind(null, id)` (tạo hàm mới) trong `action={...}` của `InvoiceForm`. Gõ một chuỗi không phải UUID vào URL (ví dụ `/dashboard/invoices/abc/edit`): cột `id` trong Postgres là kiểu `UUID`, Postgres báo lỗi cú pháp ngay khi so sánh `WHERE id = 'abc'`, hàm `fetchInvoiceById` ném lỗi chứ không trả về rỗng - trang này ra `error.tsx`, không ra `not-found.tsx` như ca (2).

### Áp dụng thực tế

Nhân viên mở lại một hóa đơn đã lập để sửa số tiền nhập nhầm, hoặc xóa một hóa đơn trùng; nếu gõ sai `id` hoặc hóa đơn đã bị người khác xóa trước đó, trang phải báo "không tìm thấy" rõ ràng thay vì crash trắng trang. Phần này ghi/xóa thật trong Postgres nên dùng được trực tiếp cho luồng chỉnh sửa đơn giản; để vận hành thật còn cần: hộp thoại xác nhận trước khi xóa, và kiểm tra quyền sửa/xóa theo vai trò người dùng (phần Adding Authentication ngay sau mới thêm được lớp đăng nhập, chưa có phân quyền theo vai trò).

## Improving Accessibility - biểu mẫu có ngữ nghĩa và báo lỗi đúng vị trí

### Lý thuyết

`useActionState` (React) không chỉ cho biết form đang `pending` - nó còn giữ lại giá trị action trả về giữa các lần submit, nên dùng để hiển thị `state.errors` theo từng field. Gắn `aria-describedby="<field>-error"` vào input và đặt khối lỗi tương ứng trong `<div id="<field>-error" aria-live="polite">`: trình đọc màn hình đọc đúng lỗi của đúng ô, không chỉ đọc một thông báo chung ở đầu form. `aria-live="polite"` để trình đọc màn hình tự thông báo khi nội dung đó xuất hiện sau khi submit, không cần người dùng dời focus tới đó.

`InvoiceSchema.safeParse` (đã viết ở phần trước) trả `error.flatten().fieldErrors` đúng hình dạng `{ customerId?: string[]; amount?: string[]; status?: string[] }` - khớp luôn với `InvoiceFormState.errors`, không cần chuyển đổi thêm.

### Thực hành

Gộp `CreateForm.tsx` cũ thành một component dùng chung cho cả tạo và sửa, `app/ui/InvoiceForm.tsx` (xóa `app/ui/CreateForm.tsx` sau khi tạo file này):

```tsx
"use client";

import { useActionState } from "react";
import type { InvoiceFormState } from "../action";
import type { Customer, Invoice } from "../data";

export default function InvoiceForm({
  customers,
  invoice,
  action,
}: {
  customers: Customer[];
  invoice?: Invoice;
  action: (
    state: InvoiceFormState,
    formData: FormData,
  ) => Promise<InvoiceFormState>;
}) {
  const initialState: InvoiceFormState = { message: null, errors: {} };
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-2 border p-2 rounded-md max-w-100"
    >
      <label htmlFor="customerId">Khách hàng</label>
      <select
        id="customerId"
        name="customerId"
        defaultValue={invoice?.customer_id ?? ""}
        aria-describedby="customerId-error"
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
      <div id="customerId-error" aria-live="polite">
        {state.errors?.customerId?.map((error) => (
          <p key={error} role="alert">
            {error}
          </p>
        ))}
      </div>

      <label htmlFor="amount">Số tiền (VNĐ)</label>
      <input
        id="amount"
        type="number"
        name="amount"
        placeholder="Nhập số tiền..."
        defaultValue={invoice?.amount}
        aria-describedby="amount-error"
      />
      <div id="amount-error" aria-live="polite">
        {state.errors?.amount?.map((error) => (
          <p key={error} role="alert">
            {error}
          </p>
        ))}
      </div>

      <fieldset>
        <legend>Trạng thái</legend>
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
      </fieldset>
      <div id="status-error" aria-live="polite">
        {state.errors?.status?.map((error) => (
          <p key={error} role="alert">
            {error}
          </p>
        ))}
      </div>

      {state.message && <p role="alert">{state.message}</p>}

      <button
        className="px-3 py-1 bg-blue-400 rounded-md disabled:opacity-60"
        type="submit"
        disabled={pending}
      >
        {pending ? "Đang lưu..." : invoice ? "Lưu thay đổi" : "Tạo hóa đơn"}
      </button>
    </form>
  );
}
```

Cập nhật hai trang gọi component này:

```tsx
// app/dashboard/invoices/create/page.tsx
import { fetchCustomers } from "@/app/data";
import { createInvoice } from "@/app/action";
import InvoiceForm from "@/app/ui/InvoiceForm";

export default async function Page() {
  const customers = await fetchCustomers();
  return (
    <div>
      <h1 className="text-2xl">Tạo hóa đơn</h1>
      <InvoiceForm customers={customers} action={createInvoice} />
    </div>
  );
}
```

Trang sửa (`[id]/edit/page.tsx`) đã truyền `invoice`/`action={updateInvoiceWithId}` ở phần trước, không cần đổi thêm.

Chạy thử: để trống "Số tiền" rồi bấm "Tạo hóa đơn" - lỗi phải hiện ngay dưới ô "Số tiền" (không phải đầu form). Dùng phím `Tab` đi từ đầu tới cuối form tạo hóa đơn, không dùng chuột - phải tới được select, input, cả hai radio, rồi nút submit theo đúng thứ tự.

**Lỗi dễ gặp:** `aria-describedby` trỏ `id` sai field (copy-paste quên đổi). Quên `aria-live="polite"` khiến trình đọc màn hình không tự đọc lỗi mới xuất hiện. Để `InvoiceForm` thiếu `"use client"` thì `useActionState` báo lỗi ngay khi build.

### Áp dụng thực tế

Người dùng dùng Tab hoặc trình đọc màn hình để nhập liệu (phổ biến với người khiếm thị hoặc gõ nhanh bằng bàn phím) cần biết chính xác ô nào sai và vì sao, ngay khi lỗi xảy ra, không phải dò cả form. Phần này đã validate thật ở server (Zod) và hiện lỗi đúng vị trí; còn thiếu: label/mô tả cho trạng thái tải (`aria-busy` khi `pending`), và kiểm tra bằng trình đọc màn hình thật (VoiceOver/NVDA) - buổi học chỉ kiểm tra bằng Tab và đọc code, chưa chạy qua trình đọc màn hình thật.

## Adding Authentication - đăng nhập bảo vệ dashboard

### Lý thuyết

Next.js 16 đổi tên quy ước `middleware.ts` thành `proxy.ts` (file gốc project, cùng cấp `package.json`; `middleware.ts` vẫn chạy được nhưng đã deprecated) - chạy trước mọi request, trên Node.js runtime (từ bản 16 là mặc định, các bản cũ hơn chạy Edge runtime hạn chế hơn). Dù driver DB chạy được ở đây, tài liệu Next.js khuyên **không** tự truy vấn Postgres trong Proxy vì nó chạy trên mọi request kể cả request prefetch (tải trước khi người dùng thật sự bấm vào link) nên cần nhanh và rẻ; việc xác thực đầy đủ nên để lại gần nguồn dữ liệu (Server Action/Server Component), Proxy chỉ làm bước lọc nhanh ("optimistic check"). Vì vậy auth ở đây dùng session dạng cookie đã ký (stateless session, theo tài liệu Next.js hiện hành): server tạo một JWT nhỏ chứa `userId`, ký bằng khóa bí mật, lưu vào cookie `httpOnly`; Proxy chỉ giải mã cookie đó để lọc nhanh, không hỏi DB.

Ba phần tách biệt: (1) `signInAction` kiểm tra email/mật khẩu so với bảng `users` (mật khẩu đã hash sẵn bằng bcrypt trong `db.sql` - buổi 47 seed data đã có); (2) `app/lib/session.ts` tạo/đọc/xóa cookie session bằng thư viện `jose`; (3) `proxy.ts` đọc cookie đó để chặn truy cập `/dashboard/*` khi chưa đăng nhập.

### Thực hành

Cài thêm 3 package cần dùng (đứng ở gốc `my-app-2`):

```bash
pnpm add bcryptjs jose server-only
pnpm add -D @types/bcryptjs
```

**Bước 1 - `app/lib/session.ts`:**

```ts
import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const secretKey = process.env.SESSION_SECRET;
const encodedKey = new TextEncoder().encode(secretKey);

type SessionPayload = { userId: string; expiresAt: Date };

export async function encrypt(payload: SessionPayload) {
  return new SignJWT({ userId: payload.userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(encodedKey);
}

export async function decrypt(session: string | undefined = "") {
  try {
    const { payload } = await jwtVerify(session, encodedKey, {
      algorithms: ["HS256"],
    });
    return payload as { userId: string };
  } catch {
    return null;
  }
}

export async function createSession(userId: string) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const session = await encrypt({ userId, expiresAt });
  const cookieStore = await cookies();
  cookieStore.set("session", session, {
    httpOnly: true,
    secure: true,
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}
```

Thêm vào `.env.local` (không đẩy file này lên Git - đã có trong `.gitignore` từ đầu project):

```bash
# tạo chuỗi ngẫu nhiên bằng: openssl rand -base64 32
SESSION_SECRET=<dán chuỗi vừa tạo ở đây>
```

**Bước 2 - Thêm `signInAction`/`logout` vào `app/action.ts`:**

```ts
// app/action.ts - thêm vào cuối file (giữ nguyên các export cũ)
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import { createSession, deleteSession } from "./lib/session";

const sqlForAuth = neon(`${process.env.DATABASE_URL}`);

export type LoginFormState = { message?: string } | undefined;

export async function signInAction(
  _prevState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const [user] =
    await sqlForAuth`SELECT id, password FROM users WHERE email = ${email};`;
  if (!user) return { message: "Email hoặc mật khẩu không đúng." };

  const passwordsMatch = await bcrypt.compare(password, user.password);
  if (!passwordsMatch) return { message: "Email hoặc mật khẩu không đúng." };

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
```

> `db.sql` đã seed sẵn một user mẫu (`user@nextmail.com`, mật khẩu đã hash bằng bcrypt) - dùng để đăng nhập thử, không cần tự hash tay.

**Bước 3 - Trang đăng nhập**, `app/login/page.tsx` + `app/ui/LoginForm.tsx`:

```tsx
// app/ui/LoginForm.tsx
"use client";

import { useActionState } from "react";
import { signInAction } from "@/app/action";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(signInAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-2 max-w-80">
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required />

      <label htmlFor="password">Mật khẩu</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        minLength={6}
      />

      {state?.message && <p role="alert">{state.message}</p>}

      <button type="submit" disabled={pending}>
        {pending ? "Đang đăng nhập..." : "Đăng nhập"}
      </button>
    </form>
  );
}
```

```tsx
// app/login/page.tsx
import LoginForm from "@/app/ui/LoginForm";

export default function Page() {
  return (
    <div>
      <h1 className="text-2xl">Đăng nhập</h1>
      <LoginForm />
    </div>
  );
}
```

**Bước 4 - `proxy.ts`** (tạo ở gốc project, cùng cấp `package.json` - **không** đặt trong `app/`):

```ts
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { decrypt } from "@/app/lib/session";

const protectedRoutes = ["/dashboard"];
const publicRoutes = ["/login"];

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtectedRoute = protectedRoutes.some((route) =>
    path.startsWith(route),
  );
  const isPublicRoute = publicRoutes.includes(path);

  const cookie = (await cookies()).get("session")?.value;
  const session = await decrypt(cookie);

  if (isProtectedRoute && !session?.userId) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  if (isPublicRoute && session?.userId) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\.png$).*)"],
};
```

**Bước 5 - Nút đăng xuất trong `app/ui/NavBar.tsx`** (file đã là Client Component sẵn, chỉ thêm form ở cuối `<ul>`):

```tsx
import { logout } from "../action";

// ...thêm cuối <ul>:
<li>
  <form action={logout}>
    <button type="submit">Đăng xuất</button>
  </form>
</li>;
```

Chạy `pnpm dev`. Thử: mở `/dashboard/invoices` ở tab ẩn danh (chưa có cookie `session`) - phải bị chuyển hướng sang `/login`. Đăng nhập bằng user mẫu trong `db.sql` - chuyển vào `/dashboard` thành công. Bấm "Đăng xuất" rồi thử mở lại `/dashboard/invoices` - lại bị chuyển về `/login`.

**Lỗi dễ gặp:** Đặt `proxy.ts` trong `app/` (sai vị trí - phải ở gốc project). Quên `SESSION_SECRET` trong `.env.local` khiến `encrypt`/`decrypt` dùng khóa `undefined`. So sánh mật khẩu bằng `===` thay vì `bcrypt.compare` (mật khẩu trong DB đã hash, không so sánh trực tiếp được). Để `signInAction` quên `redirect` khi đăng nhập thành công, trang đứng im sau khi bấm nút.

### Áp dụng thực tế

Mọi trang trong `/dashboard` hiện ai cũng mở được nếu biết URL - sau buổi này chỉ người đã đăng nhập mới vào được. Kiến thức nằm ở `proxy.ts` (chặn ở tầng request, trước khi route render) và `createSession`/`decrypt` (ký và xác minh cookie). Để dùng thật còn cần: phân quyền theo vai trò (nhân viên thường không nên xóa được hóa đơn đã "paid" - hiện ai đăng nhập cũng xóa được mọi hóa đơn), giới hạn số lần đăng nhập sai (hiện chưa có rate limiting, sẽ học ở Module 10 phần "Rate limiting & Security"), và kiểm tra lại quyền ngay trong từng Server Action (`createInvoice`/`updateInvoice`/`deleteInvoice` hiện chưa gọi `verifySession()` - ai gọi thẳng action cũng chạy được, không chỉ người đã đăng nhập qua `proxy.ts`).

## Adding Metadata - tiêu đề và mô tả trang

### Lý thuyết

Metadata giúp tab trình duyệt và kết quả tìm kiếm hiển thị đúng tên/nội dung trang, không ảnh hưởng UI trong trang. Next.js đọc object `metadata` export từ `layout.tsx`/`page.tsx` (Server Component, không dùng được trong Client Component hay trong `error.tsx`/`global-error.tsx`). `title.template` ở layout gốc áp dụng cho mọi page con chưa tự khai báo `title`: page khai báo `title: "Invoices"` sẽ hiển thị thành `"Invoices | Acme Dashboard"` theo mẫu `%s | Acme Dashboard`; page không khai báo gì dùng `title.default`.

### Thực hành

`app/layout.tsx` hiện có `metadata` mặc định do `create-next-app` sinh ra (`title: "Create Next App"`) - thay bằng:

```ts
// app/layout.tsx - chỉ đổi phần metadata, giữ nguyên import/RootLayout
export const metadata: Metadata = {
  title: {
    template: "%s | Acme Dashboard",
    default: "Acme Dashboard",
  },
  description: "Ứng dụng quản lý hóa đơn học buổi 46-48 - Next.js Learn.",
};
```

Thêm metadata riêng cho trang danh sách hóa đơn, `app/dashboard/invoices/page.tsx`:

```tsx
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Invoices" };
```

Chạy `pnpm dev`, mở `/dashboard/invoices`, xem tiêu đề tab trình duyệt phải là "Invoices | Acme Dashboard". Mở `/dashboard` (trang chưa khai báo `title` riêng) - tiêu đề tab phải là "Acme Dashboard" (giá trị `default`).

**Lỗi dễ gặp:** Khai báo `metadata` trong `app/ui/NavBar.tsx` (Client Component) - Next.js không đọc export này, tiêu đề không đổi và không báo lỗi rõ ràng.

### Áp dụng thực tế

Khi chia sẻ link `/dashboard/invoices` hoặc xem nhiều tab cùng lúc, tiêu đề tab đúng giúp người dùng phân biệt nhanh đang ở trang nào mà không cần nhìn vào nội dung. Ví dụ hiện tại mới đặt tiêu đề tĩnh cho một trang; muốn tiêu đề theo tên khách hàng trên trang chi tiết hóa đơn cần tìm hiểu thêm `generateMetadata()` (hàm async đọc `params` để trả về `Metadata` động) - buổi này chưa thực hành phần đó.

## Node.js Runtime, Module System và NPM - nền tảng trước khi code

### Lý thuyết

Mọi phần Server Action/Server Component vừa làm ở trên đều chạy trên Node.js - Next.js chỉ là lớp framework phía trên. Phần này bỏ framework ra, nhìn thẳng Node.js trần để hiểu Express (buổi sau) thêm gì vào đó.

Trình duyệt chạy JS trong tab, có `window`/DOM. Node.js chạy JS ngoài trình duyệt, dùng chung V8 engine với Chrome nhưng thay `window`/DOM bằng API hệ thống: `fs`, `path`, `process`, `events`... Kiểm tra nhanh: `node -e "console.log(typeof window, typeof process)"` in ra `undefined object`.

Hai hệ thống module cùng tồn tại trong Node.js:

|          | CommonJS (mặc định cũ)     | ES Modules (chuẩn hiện đại, đã dùng từ React/Next.js)     |
| -------- | -------------------------- | --------------------------------------------------------- |
| Export   | `module.exports = {...}`   | `export function ...`                                     |
| Import   | `const x = require("./x")` | `import { x } from "./x.js"`                              |
| Bật bằng | mặc định, hoặc đuôi `.cjs` | `"type": "module"` trong `package.json`, hoặc đuôi `.mjs` |

`npm`/`pnpm`/`yarn` quản lý package qua `package.json`: khai báo tên, scripts, dependencies. Cài một package thêm dòng vào `dependencies`, tạo/cập nhật `node_modules/` và file lock (`package-lock.json` với npm, `pnpm-lock.yaml` với pnpm - buổi 47 đã dùng `pnpm add zod` cho `my-app-2`) để máy khác cài lại đúng y phiên bản.

### Thực hành

Trong thư mục demo `node-fundamentals-cli` (đã chuẩn bị sẵn trong `lesson/demos/node-fundamentals-cli/`, chạy `npm install` không cần vì chỉ dùng Node.js core, không có dependency ngoài):

```bash
node -e "console.log(typeof window, typeof process)"
# undefined object

cat lesson/demos/node-fundamentals-cli/package.json
# xem "type": "module" - lý do toàn bộ project dùng được import/export
```

Demo trực tiếp sự khác biệt CommonJS/ESM: tạo tạm một file `test.cjs` cạnh `package.json` với nội dung `module.exports = { hello: () => console.log("hi") };`, rồi chạy `node -e "console.log(require('./test.cjs').hello())"` - in ra hai dòng, `hi` (do `hello()` chạy) rồi `undefined` (do `hello()` không `return` gì, nhưng `console.log` ngoài vẫn in giá trị trả về đó) - minh họa `require` hoạt động được dù `package.json` khai `"type": "module"`, vì đuôi `.cjs` luôn là CommonJS bất kể cấu hình. Xóa `test.cjs` sau khi demo xong.

Demo npm: đứng trong `node-fundamentals-cli`, chạy `npm install nanoid` - quan sát `node_modules/` xuất hiện và `package.json` thêm dòng `dependencies`. Mở `src/db.js`, tạm đổi `randomUUID()` (từ `node:crypto`) thành `nanoid()` (từ `"nanoid"`) để thấy package vừa cài dùng được ngay. Chạy `npm start -- list` để xác nhận vẫn hoạt động, rồi đổi lại `randomUUID()` như cũ và `npm uninstall nanoid` - quan sát `node_modules/` và `package.json` trở lại như trước.

**Lỗi dễ gặp:** Đổi `"type": "module"` thành không khai báo gì (tức quay về CommonJS mặc định) mà không đổi cú pháp `import/export` trong `.js` - Node báo `SyntaxError: Cannot use import statement outside a module`. Quên `npm uninstall nanoid` sau demo khiến dependency thừa còn trong `package.json` của repo nộp bài.

### Áp dụng thực tế

Khi một dự án Node.js thật cần một thư viện (ví dụ xử lý ngày tháng, gọi API, mã hóa), lập trình viên không viết lại từ đầu mà `npm install` rồi `import`/`require` ngay - đúng cơ chế vừa thấy với `nanoid`. Ví dụ "test.cjs" ở trên chỉ minh họa sự khác biệt hai hệ thống module, chưa phải code dùng trong sản phẩm thật.

## File System, Path, Events và Async programming - xây dựng CLI quản lý sản phẩm

### Lý thuyết

Bốn API lõi của Node.js, mỗi API giải quyết một việc cụ thể:

- `fs`/`fs/promises`: đọc/ghi file. Bản `fs/promises` trả về Promise, dùng được với `async/await` - thay cho "database" trong demo hôm nay.
- `path`: ghép đường dẫn không phụ thuộc hệ điều hành (`path.join(a, b)`), tránh lỗi khi nối chuỗi `/` tay (Windows dùng `\`).
- `events` (`EventEmitter`): tách một hành động thành nhiều người lắng nghe độc lập, không phải gọi trực tiếp từng hàm. Demo dùng để ghi log mỗi khi thêm/sửa/xóa, không trộn logic ghi log vào logic nghiệp vụ.
- Bất đồng bộ: ba cách viết cho cùng một việc (đọc file), theo đúng thứ tự Node.js phát triển qua các bản: **callback** `(error, data) => {}` (cũ nhất, dễ lồng nhau - "callback hell"), **Promise** `.then()/.catch()` (gỡ lồng nhau, vẫn phải nối `.then`), **async/await** (đọc tuyến tính như code đồng bộ, dùng `try/catch` để bắt lỗi, xây trên nền Promise - không phải một cơ chế thứ ba độc lập).

### Thực hành

Dự án demo đã có sẵn, dùng trực tiếp tại `lesson/demos/node-fundamentals-cli/`:

```
node-fundamentals-cli/
├── data/products.json      # "database" giả bằng file JSON
├── logs/                   # nơi logger.js ghi log (rỗng khi chưa chạy add/update/remove)
├── src/
│   ├── db.js               # fs/promises + path, các hàm CRUD
│   ├── logger.js           # EventEmitter ghi log hành động
│   ├── cli.js               # entry point, đọc process.argv
│   └── async-styles.js      # demo callback/promise/async-await trên cùng một việc
└── package.json
```

`src/db.js` (trích đoạn ghép đường dẫn và đọc file):

```js
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "products.json");

async function readProducts() {
  const raw = await fs.readFile(DATA_FILE, "utf8");
  return JSON.parse(raw);
}
```

`src/logger.js` (EventEmitter tách phần ghi log):

```js
import { EventEmitter } from "node:events";

class ActivityLogger extends EventEmitter {}
export const logger = new ActivityLogger();

logger.on("action", async (message) => {
  // ghi message vào logs/activity.log bằng fs.appendFile
});
```

Trong `db.js`, mỗi hàm `addProduct`/`updateProduct`/`removeProduct` gọi `logger.emit("action", "...")` sau khi ghi file thành công - không gọi trực tiếp hàm ghi log.

Chạy thử (theo đúng thứ tự dưới đây - `stats`/`demo:async` chạy sau khi đã `remove p3`, nên không còn `out_of_stock`):

```bash
cd lesson/demos/node-fundamentals-cli
npm start -- list
# in bảng 3 sản phẩm bằng console.table

npm start -- add "Tai nghe" 590000 in_stock
# Đã thêm: { id: '...', name: 'Tai nghe', price: 590000, status: 'in_stock' }

npm start -- update p1 price 950000
# Đã cập nhật: { id: 'p1', name: 'Bàn phím cơ', price: 950000, status: 'in_stock' }

npm start -- remove p3
# Đã xóa: { id: 'p3', name: 'Màn hình 27 inch', price: 4200000, status: 'out_of_stock' }

npm start -- stats
# { in_stock: 3 }
# (3 sản phẩm còn lại đều in_stock - p3 là sản phẩm out_of_stock duy nhất và vừa bị xóa)

npm run demo:async
# Callback: 3 sản phẩm
# Promise: 3 sản phẩm
# Async/await: 3 sản phẩm
```

Sau khi chạy `add`/`update`/`remove`, mở `logs/activity.log` - phải thấy 3 dòng log tương ứng, dù không có dòng nào trong `cli.js` gọi trực tiếp việc ghi log (chứng minh `EventEmitter` đã tách đúng hai việc).

**Lỗi dễ gặp:** Gõ tên sản phẩm có dấu cách mà quên để trong dấu nháy (`npm start -- add Tai nghe 300000 in_stock` thay vì `npm start -- add "Tai nghe" 300000 in_stock`): `name` bị cắt thành `"Tai"`, tham số tiếp theo (`priceText`) nhận nhầm chữ `"nghe"` thay vì giá; `Number("nghe")` ra `NaN`, `addProduct` từ chối và báo `Lỗi: Tên và giá sản phẩm không hợp lệ` - không lưu được gì, không phải lưu nhầm tên "Tai". `updateProduct` trong `db.js` đã tự validate `price` (từ chối giá trị không phải số hoặc âm) - thử `npm start -- update p1 price abc` để thấy thông báo lỗi `Lỗi: Giá sản phẩm không hợp lệ` thay vì ghi `NaN`/`null` vào file.

**Thực hành tại lớp (15 phút).** Bắt buộc: thêm 2 sản phẩm mới, sửa giá 1 sản phẩm, xóa 1 sản phẩm, mở `logs/activity.log` xác nhận đủ dòng log. Đọc `src/async-styles.js` và giải thích bằng lời (không chỉ đọc code) sự khác nhau giữa `readProductsCallback`, `readProductsPromise`, `readProductsAsync`.

### Áp dụng thực tế

Một script xử lý dữ liệu nội bộ (ví dụ dọn file log cũ, tổng hợp báo cáo từ nhiều file CSV) chạy bằng đúng cơ chế này: Node.js đọc/ghi file trực tiếp trên máy chủ, không qua HTTP. CLI hôm nay mới đọc/ghi một file JSON cục bộ qua dòng lệnh, chưa nhận được request từ xa (ai đó gửi HTTP request tới sản phẩm này từ máy khác) và chưa có nhiều người dùng cùng sửa an toàn (hai lệnh `update` chạy đồng thời có thể ghi đè nhau vì không có transaction/lock) - đây đúng là hai việc Express và sau đó database thật (PostgreSQL/MongoDB) giải quyết ở các buổi tiếp theo.
