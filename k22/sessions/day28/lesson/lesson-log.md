# Buổi 28: Primitive types, Object types, Tuple, Function types, Union, Interface trong TypeScript

> Ghi lại từ bản chép lời buổi học 22/12/2026 và `source/script.ts`.

## Giới thiệu và công cụ

- TypeScript = JavaScript + hệ thống kiểu; so với kiểu động của JavaScript (lỗi `toFixed` trên chuỗi, cộng chuỗi ra `"105"`)
- TypeScript Language Service trong VS Code
- `npm install -g typescript`, `tsc` (kiểm lỗi và dịch), `tsc --noEmit`, `ts-node` / `tsx` (chạy, không kiểm lỗi), giới thiệu `tsconfig.json`

## Kiểu dữ liệu

- 7 kiểu nguyên thủy; phân biệt `number` và `Number`
- Literal type; `const` và `let` suy luận khác nhau
- Type annotation và type inference
- Object type: optional, `readonly` (chỉ ở tầng TypeScript), object lồng nhau, thuộc tính thừa (truyền trực tiếp và qua biến trung gian)
- Array: `number[]`, `Array<number>`, `(number | string)[]`, `readonly`
- Tuple: đặt tên phần tử, optional, `readonly` tuple, `push` trên tuple thường

## Function

- Kiểu tham số, kiểu trả về
- Tham số tùy chọn, mặc định, rest
- `void`, `never` (throw, `while (true)`)
- `async` và `Promise<T>`
- Function type, gán hàm ít tham số hơn, suy luận theo ngữ cảnh (`forEach`)

## Kết hợp và đặt tên kiểu

- Union, intersection
- Interface: declaration merging, `extends`
- Type alias; so sánh với interface
- `any`: khi nào dùng (chuyển dự án JavaScript sang TypeScript)

## Chưa học

- `unknown`, generics, utility types, type assertion, DOM types, `keyof` (hẹn buổi sau)
