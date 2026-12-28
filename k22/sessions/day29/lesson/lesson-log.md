# Buổi 29: unknown, Type guard, Generic, keyof, Partial, Record trong TypeScript

> Ghi lại từ bản chép lời buổi học 26/12/2026 và `source/main.ts`.

## unknown và thu hẹp kiểu

- `unknown` nhận mọi giá trị như `any`, nhưng phải kiểm tra kiểu trước khi dùng
- `typeof` cho kiểu nguyên thủy; `typeof` của object và mảng đều là `"object"`
- `instanceof` với class tự viết (`MyError extends Error`) trong `catch`, lỗi trong `catch` có kiểu `unknown`
- `in` để phân biệt hai object type
- Phân biệt union bằng trường literal chung (`status: "pending"` và `"success"`), dùng `if` hoặc `switch`
- Type predicate `value is User`, kiểm tra cả `value !== null`
- Bài tập trên lớp: `getLength` (có `Array.isArray`), `describe` với `Payment`

## Generic

- `any` làm mất kiểu; `first<T>(items: T[]): T`
- `T` là tham số kiểu; vị trí giá trị (value position) và vị trí kiểu (type position)
- Dùng `T` ở tham số, kiểu trả về và trong thân hàm
- `interface ApiResponse<T>`
- Giới hạn bằng `extends`: `findById<T extends { id: number }>`, `T extends string | number`

## Lấy kiểu từ kiểu có sẵn

- `keyof Product`, indexed access `Product["price"]`, `typeof` ở vị trí kiểu
- `Partial<T>`: mọi thuộc tính thành tùy chọn, dùng khi sửa một phần (PATCH); xem cách viết bằng mapped type
- `Record<OrderStatus, string>`: bảng nhãn trạng thái, thiếu nhãn là báo lỗi

## Chưa học

- `Parameters`, `ReturnType` mới nhắc tên; `Required`, `Pick`, `Omit`, `Readonly`
- Type assertion, `as const`, DOM types (hẹn buổi sau)
