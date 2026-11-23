# Buổi 25: React Hook Form và Zod

## React Hook Form

### Lý thuyết

Khi làm form bằng React, ta có thể tạo `useState` và `onChange` cho từng ô nhập. Cách đó hoạt động, nhưng form càng nhiều trường thì phần lấy giá trị, kiểm tra và hiển thị lỗi càng lặp lại. React Hook Form là thư viện quản lý dữ liệu form, trạng thái và lỗi để giảm phần code này.

Gọi `useForm()` để nhận các hàm cần dùng. `register("fullName")` nối input với trường `fullName`; cú pháp `{...register(...)}` truyền `name`, `ref` và các handler cần thiết cho input. `handleSubmit(onSubmit)` kiểm tra dữ liệu trước: khi hợp lệ mới gọi `onSubmit` với dữ liệu form. Các lỗi nằm trong `formState.errors`, theo tên từng trường. `defaultValues` đặt giá trị ban đầu và `reset()` đưa form về giá trị đó.

`handleSubmit` không tự gửi dữ liệu tới server. Dùng `register` cho input HTML thông thường thì không cần tự thêm `value` và `onChange` chỉ để lưu cùng giá trị trong một state khác. Nếu muốn hiển thị thông báo thành công, ta có thể dùng state riêng cho thông báo ấy.

### Thực hành

Trong `src/App.jsx`:

```jsx
import { useState } from "react";
import { useForm } from "react-hook-form";

export default function App() {
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { fullName: "", email: "" } });

  function onSubmit(data) {
    setMessage(`Đã kiểm tra thông tin của ${data.fullName}: ${data.email}`);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h1>Hồ sơ cá nhân</h1>
      <label htmlFor="fullName">Họ tên</label>
      <input
        id="fullName"
        {...register("fullName", {
          required: "Vui lòng nhập họ tên",
          validate: (value) =>
            value.trim().length >= 2 || "Họ tên cần ít nhất 2 ký tự",
        })}
      />
      {errors.fullName && <p role="alert">{errors.fullName.message}</p>}

      <label htmlFor="email">Email</label>
      <input
        id="email"
        type="email"
        {...register("email", {
          required: "Vui lòng nhập email",
          pattern: {
            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: "Email chưa đúng định dạng",
          },
        })}
      />
      {errors.email && <p role="alert">{errors.email.message}</p>}

      <button type="submit">Kiểm tra</button>
      <button
        type="button"
        onClick={() => {
          reset();
          setMessage("");
        }}
      >
        Nhập lại
      </button>
      {message && <p>{message}</p>}
    </form>
  );
}
```

Thử theo thứ tự: submit khi cả hai ô trống, nhập tên chỉ có khoảng trắng, nhập email thiếu `@`, rồi sửa cả hai ô cho hợp lệ. Chỉ trường hợp cuối mới hiện thông báo. Nhấn Enter trong ô email để thử submit; nhấn “Nhập lại” để xóa giá trị, lỗi và thông báo. `noValidate` tắt thông báo validation mặc định của trình duyệt để quan sát lỗi do React Hook Form hiển thị.

### Áp dụng thực tế

Trong trang sửa hồ sơ, form có thể nhận tên và email hiện tại qua `defaultValues`, kiểm tra dữ liệu khi người dùng bấm “Lưu”, rồi gửi dữ liệu hợp lệ tới API cập nhật hồ sơ. Nếu API trả lỗi như “email đã được sử dụng”, giao diện còn phải hiển thị lỗi từ server; `register` và quy tắc ở trình duyệt không thay thế bước đó. Ví dụ vừa chạy mới kiểm tra và hiển thị thông báo tại trình duyệt, chưa cập nhật tài khoản.

## Zod

### Lý thuyết

Zod là thư viện mô tả và kiểm tra dữ liệu theo **schema**. Schema quy định mỗi trường có kiểu gì và điều kiện nào phải đạt. Có thể dùng Zod độc lập với React, chẳng hạn để kiểm tra dữ liệu nhận từ form hoặc từ một nguồn bên ngoài.

`schema.safeParse(data)` trả về `{ success: true, data }` khi hợp lệ, hoặc `{ success: false, error }` khi có lỗi. Đọc `error.issues` để biết trường nào sai. Khác với `safeParse`, `parse` ném `ZodError` nếu dữ liệu không hợp lệ. Khi schema có `.trim()` hoặc phép chuyển đổi khác, dữ liệu sau kiểm tra nằm trong `result.data`.

Input HTML thường trả về chuỗi. Nếu schema dùng `z.number()` cho một input số, phải chủ động chuyển giá trị sang số hoặc dùng coercion phù hợp; không mặc định chuỗi `"20"` sẽ được `z.number()` chấp nhận.

### Thực hành

Dự án demo đã cài `zod`. Tạo file `example.mjs` cạnh `package.json` của dự án với nội dung:

```js
import { z } from "zod";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự"),
  email: z.email("Email không hợp lệ"),
});

for (const input of [
  { fullName: " A ", email: "sai-email" },
  { fullName: " An ", email: "an@example.com" },
]) {
  const result = profileSchema.safeParse(input);
  if (result.success) {
    console.log("Hợp lệ:", result.data);
  } else {
    console.log("Các lỗi:", result.error.issues);
  }
}
```

Chạy `node example.mjs` từ thư mục dự án. Mẫu đầu có lỗi ở cả họ tên và email. Mẫu sau hợp lệ và `result.data.fullName` là `"An"`, không còn khoảng trắng hai đầu. Đổi `email` của mẫu sau thành chuỗi sai để quan sát chỉ còn lỗi email. Không dùng `result.data` ở nhánh `success: false`.

### Áp dụng thực tế

Khi ứng dụng nhận dữ liệu tạo sản phẩm, schema có thể kiểm tra `name`, `price` và các điều kiện kinh doanh trước khi lưu. Ở form đăng ký, schema kiểm tra email, mật khẩu và các trường cần thiết trước khi gửi request. Cùng một ý tưởng kiểm tra cũng cần có ở server vì dữ liệu gửi tới API có thể không đi qua giao diện của mình. Ví dụ terminal vừa làm chỉ kiểm tra một object tại chỗ, chưa tạo sản phẩm hoặc tài khoản.

## Kết hợp React Hook Form và Zod

### Lý thuyết

React Hook Form quản lý input, thao tác submit và trạng thái lỗi; Zod định nghĩa quy tắc dữ liệu hợp lệ. `zodResolver(schema)` kết nối hai phần: khi submit, React Hook Form đưa dữ liệu qua schema, đưa lỗi về `formState.errors`, và chỉ gọi callback thành công nếu dữ liệu hợp lệ.

Khi đã dùng resolver cho form này, hãy đặt các quy tắc validation trong schema để tránh khai báo hai bộ quy tắc cho cùng một trường. `.refine()` cho phép kiểm tra quan hệ giữa các trường, như mật khẩu nhập lại phải trùng mật khẩu. `path: ["confirmPassword"]` giúp lỗi ấy hiển thị tại đúng ô xác nhận.

### Thực hành

Trong cùng dự án demo, thay `src/App.jsx` bằng form đăng ký sau. Các dependency `react-hook-form`, `zod` và `@hookform/resolvers` đã nằm trong `package.json`:

```jsx
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const registerSchema = z
  .object({
    email: z.email("Email không hợp lệ"),
    password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự"),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại chưa khớp",
  });

export default function App() {
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  function onSubmit(data) {
    setMessage(`Dữ liệu của ${data.email} hợp lệ. Chưa tạo tài khoản.`);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h1>Đăng ký tài khoản</h1>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" {...register("email")} />
      {errors.email && <p role="alert">{errors.email.message}</p>}

      <label htmlFor="password">Mật khẩu</label>
      <input id="password" type="password" {...register("password")} />
      {errors.password && <p role="alert">{errors.password.message}</p>}

      <label htmlFor="confirmPassword">Nhập lại mật khẩu</label>
      <input
        id="confirmPassword"
        type="password"
        {...register("confirmPassword")}
      />
      {errors.confirmPassword && (
        <p role="alert">{errors.confirmPassword.message}</p>
      )}

      <button type="submit">Kiểm tra</button>
      <button
        type="button"
        onClick={() => {
          reset();
          setMessage("");
        }}
      >
        Nhập lại
      </button>
      {message && <p>{message}</p>}
    </form>
  );
}
```

Chạy `npm run dev`. Submit form trống, thử email sai, mật khẩu dưới 8 ký tự, rồi thử hai mật khẩu khác nhau. Quan sát lỗi ở đúng ô. Khi nhập đủ dữ liệu hợp lệ và hai mật khẩu giống nhau, chỉ thấy thông báo đã kiểm tra; không có request đăng ký. Thử “Nhập lại” để xóa dữ liệu và thông báo. Bản [demo đầy đủ](demos/form-demo/src/App.jsx) giữ cả form hồ sơ và form đăng ký trên cùng một trang để so sánh hai cách validation.

### Áp dụng thực tế

Trong trang đăng ký thật, bước kiểm tra tại trình duyệt giúp người dùng sửa email hoặc mật khẩu ngay trên form. Sau khi hợp lệ, hàm `onSubmit` mới gọi API đăng ký, chờ kết quả và xử lý lỗi server như email đã tồn tại; API tự kiểm tra dữ liệu và lưu tài khoản. Trường `confirmPassword` dùng để đối chiếu khi nhập form, không nhất thiết gửi cùng dữ liệu tạo tài khoản. Form ở buổi này dừng tại bước kiểm tra dữ liệu, nên thông báo hợp lệ không có nghĩa tài khoản đã được tạo.
