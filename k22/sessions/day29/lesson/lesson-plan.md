# Buổi 29: TypeScript nâng cao - unknown, type guard, generic, keyof, utility types, type assertion, DOM types

## unknown và type guard

### Lý thuyết

**`unknown` là `any` an toàn.** Cả hai đều nhận mọi giá trị. Khác nhau ở lúc dùng: `any` cho làm gì cũng được, `unknown` bắt phải kiểm tra trước.

```ts
let a: any = "hello";
let b: unknown = "hello";

console.log(a.toUpperCase()); // HELLO
// a.toFixed(2); // TypeScript không báo, chạy mới lỗi
// b.toUpperCase(); // Lỗi

if (typeof b === "string") {
  console.log(b.toUpperCase()); // HELLO, trong khối này b là string
}
```

|                              | `any`                          | `unknown`                                     |
| ---------------------------- | ------------------------------ | --------------------------------------------- |
| Nhận mọi giá trị             | có                             | có                                            |
| Dùng ngay không cần kiểm tra | có, dễ lỗi lúc chạy            | không                                         |
| Gán sang biến kiểu khác      | được                           | phải kiểm tra trước                           |
| Nên dùng khi                 | chuyển dần dự án JavaScript cũ | dữ liệu chưa biết: `JSON.parse`, API, `catch` |

**Type guard (thu hẹp kiểu):** một phép kiểm tra giúp TypeScript biết chắc hơn về kiểu trong khối lệnh đó. Buổi trước đã học union, nhưng muốn dùng được từng kiểu trong union thì phải thu hẹp.

**`typeof`** cho kiểu nguyên thủy:

```ts
function formatPrice(price: number | string): string {
  // price.toFixed(0); // Lỗi
  if (typeof price === "string") {
    return price; // price: string
  }{price.toLocaleString("vi-VN")}₫
  return `$`; // price: number
}

console.log(formatPrice(200000)); // 200.000₫
console.log(formatPrice("Liên hệ")); // Liên hệ
```

**`instanceof`** cho object tạo từ class. Hay gặp nhất là `catch`, vì `error` có kiểu `unknown`:

```ts
try {
  JSON.parse("{ sai json }");
} catch (error) {
  // console.log(error.message); // Lỗi
  if (error instanceof Error) {
    console.log(error.name); // SyntaxError
  }
}
```

**`in`** kiểm tra object có thuộc tính nào:

```ts
type Email = { email: string };
type Phone = { phone: string };

function getContact(contact: Email | Phone): string {
  if ("email" in contact) return contact.email;
  return contact.phone;
}

console.log(getContact({ email: "an@example.com" })); // an@example.com
console.log(getContact({ phone: "0900000000" })); // 0900000000
```

**Phân biệt bằng một trường literal (discriminated union).** Mỗi trường hợp có chung một trường, giá trị khác nhau. Đây là cách viết trạng thái tải dữ liệu rất gọn.

```ts
type State =
  | { status: "loading" }
  | { status: "success"; data: string[] }
  | { status: "error"; message: string };

function render(state: State): string {
  switch (state.status) {
    case "loading":
      return "Đang tải...";
    case "success":
      return state.data.join(", "); // chỉ ở đây mới có data
    case "error":
      return `Lỗi: ${state.message}`;
  }
}

console.log(render({ status: "loading" })); // Đang tải...
console.log(render({ status: "success", data: ["Áo", "Quần"] })); // Áo, Quần
// render({ status: "success" }); // Lỗi
```

**Type predicate `value is Kiểu`:** tự viết hàm kiểm tra để dùng lại. Hàm trả `true` thì TypeScript tin giá trị đúng kiểu đó.

```ts
type User = { name: string; age: number };

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "age" in value &&
    typeof value.age === "number"
  );
}

const data: unknown = JSON.parse('{ "name": "An", "age": 20 }');
// console.log(data.name); // Lỗi

if (isUser(data)) {
  console.log(data.name, data.age + 1); // An 21
}
```

**Điểm dễ hiểu sai:** `typeof null` là `"object"`, nên phải kiểm tra `value !== null`. TypeScript cũng **tin** hàm predicate: viết `return true` thì vẫn không báo lỗi, nhưng chạy sẽ sai.

### Thực hành

Tạo thư mục `day29`, tạo `01-guard.ts`. Yêu cầu: đọc giỏ hàng lưu trong `localStorage`, dữ liệu có thể hỏng.

```ts
type CartItem = { name: string; price: number };

function isCartItem(value: unknown): value is CartItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "price" in value &&
    typeof value.price === "number"
  );
}

function parseCart(json: string): CartItem[] {
  try {
    const value: unknown = JSON.parse(json);
    if (!Array.isArray(value)) return [];
    return value.filter(isCartItem);
  } catch {
    return [];
  }
}

console.log(parseCart('[{ "name": "Áo", "price": 200000 }]')); // [ { name: 'Áo', price: 200000 } ]
console.log(parseCart('[{ "name": "Áo", "price": "200k" }]')); // []
console.log(parseCart("abc")); // []
```

Chạy `tsx 01-guard.ts`. Cho học viên thử: bỏ `value !== null` rồi gọi `parseCart("[null]")`. Bình thường kết quả là `[]`; bỏ đi thì TypeScript báo lỗi ở dòng `"name" in value`.

### Bài tập trên lớp

Học viên làm từ code cho trước, hết giờ thì chữa. Chưa mở đáp án khi các bạn đang làm.

#### Bài 1. Tính độ dài (3 phút)

**Đề bài:** Viết phần thân hàm `getLength`: nhận chuỗi thì trả số ký tự, nhận mảng thì trả số phần tử, còn lại trả `0`. Không dùng `any`, không dùng `as`.

**Code cho trước:**

```ts
function getLength(value: unknown): number {
  // Viết code ở đây
}

console.log(getLength("hello")); // 5
console.log(getLength([1, 2, 3])); // 3
console.log(getLength(100)); // 0
```

**Đáp án:**

```ts
function getLength(value: unknown): number {
  if (typeof value === "string") return value.length;
  if (Array.isArray(value)) return value.length;
  return 0;
}

console.log(getLength("hello")); // 5
console.log(getLength([1, 2, 3])); // 3
console.log(getLength(100)); // 0
```

**Khi chữa bài:** Mảng không kiểm tra bằng `typeof` được, vì `typeof []` là `"object"`.

#### Bài 2. Phương thức thanh toán (5 phút)

**Đề bài:** Hoàn thiện hàm `describe` bằng `switch` theo trường `type`.

**Code cho trước:**

```ts
type Payment =
  | { type: "cash" }
  | { type: "card"; last4: string }
  | { type: "transfer"; bank: string };

function describe(payment: Payment): string {
  // Viết code ở đây
}

console.log(describe({ type: "cash" })); // Tiền mặt
console.log(describe({ type: "card", last4: "1234" })); // Thẻ đuôi 1234
console.log(describe({ type: "transfer", bank: "VCB" })); // Chuyển khoản VCB
```

**Đáp án:**

```ts
type Payment =
  | { type: "cash" }
  | { type: "card"; last4: string }
  | { type: "transfer"; bank: string };

function describe(payment: Payment): string {
  switch (payment.type) {
    case "cash":
      return "Tiền mặt";
    case "card":
      return `Thẻ đuôi ${payment.last4}`;
    case "transfer":
      return `Chuyển khoản ${payment.bank}`;
  }
}

console.log(describe({ type: "cash" })); // Tiền mặt
console.log(describe({ type: "card", last4: "1234" })); // Thẻ đuôi 1234
console.log(describe({ type: "transfer", bank: "VCB" })); // Chuyển khoản VCB
```

**Khi chữa bài:** Gõ `payment.` trong từng `case` để thấy gợi ý khác nhau. Xóa một `case` thì TypeScript báo hàm thiếu giá trị trả về.

### Áp dụng thực tế

`localStorage`, `JSON.parse` và API đều là dữ liệu từ ngoài, TypeScript không kiểm tra được lúc chạy. Nhận về để `unknown`, kiểm tra xong mới dùng. Form ít trường thì tự viết như trên; dữ liệu nhiều trường thì dùng thư viện như Zod để khỏi viết tay từng dòng.

## Generic

### Lý thuyết

**Vấn đề:** một hàm dùng cho nhiều kiểu. Viết `any` thì mất kiểu, viết từng hàm thì lặp code.

```ts
function firstAny(items: any[]): any {
  return items[0];
}

const x = firstAny([1, 2, 3]); // x: any, mất gợi ý
console.log(x); // 1
```

**Generic là "tham số" cho kiểu.** `T` là chỗ trống, gọi hàm mới biết là kiểu gì. Giống như tham số hàm nhận giá trị, `<T>` nhận kiểu.

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}

const n = first([1, 2, 3]); // n: number | undefined
const s = first(["Áo", "Quần"]); // s: string | undefined

console.log(n?.toFixed(1)); // 1.0
console.log(s?.toUpperCase()); // ÁO
```

TypeScript tự suy ra `T`. Chỉ tự viết khi không có gì để suy ra:

```ts
const names = new Set<string>();
names.add("An");
// names.add(1); // Lỗi

console.log(names.size); // 1
```

**Nhiều tham số kiểu:**

```ts
function pair<A, B>(a: A, b: B): [A, B] {
  return [a, b];
}

const result = pair("An", 20); // [string, number]
console.log(result[0].toUpperCase(), result[1].toFixed(1)); // AN 20.0
```

**Generic cho type và interface.** Rất hay dùng với API: vỏ ngoài giống nhau, phần `data` khác nhau.

```ts
type ApiResponse<T> = {
  message: string;
  data: T;
};

type Product = { id: number; title: string };

const res1: ApiResponse<Product> = {
  message: "success",
  data: { id: 1, title: "Áo thun" },
};
const res2: ApiResponse<Product[]> = { message: "success", data: [] };

console.log(res1.data.title, res2.data.length); // Áo thun 0
// console.log(res2.data.title); // Lỗi
```

**Giới hạn `T` bằng `extends`:** chỉ nhận kiểu có đủ những gì hàm cần.

```ts
function findById<T extends { id: number }>(items: T[], id: number) {
  return items.find((item) => item.id === id);
}

const products = [
  { id: 1, title: "Áo" },
  { id: 2, title: "Quần" },
];

console.log(findById(products, 2)?.title); // Quần
// findById([{ title: "Áo" }], 1); // Lỗi
```

**Điểm dễ hiểu sai:** `T` không phải `any`. Trong một lần gọi, `T` là **một** kiểu cố định. Nếu `T` chỉ xuất hiện đúng một lần thì thường không cần generic.

### Thực hành

Tạo `02-generic.ts`, viết hàm gọi API dùng chung:

```ts
type Post = { id: number; title: string; body: string };
type Author = { id: number; name: string; email: string };

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`https://jsonplaceholder.typicode.com${path}`);
  if (!response.ok) throw new Error(`Lỗi ${response.status}`);
  return response.json();
}

async function main() {
  const post = await get<Post>("/posts/1");
  const authors = await get<Author[]>("/users");

  console.log(post.id); // 1
  console.log(authors.length); // 10
  // console.log(post.name); // Lỗi

  try {
    await get<Post>("/posts/99999");
  } catch (error) {
    if (error instanceof Error) console.log(error.message); // Lỗi 404
  }
}

main();
```

Chạy `tsx 02-generic.ts`. Gõ `post.` và `authors[0].` để xem VS Code gợi ý khác nhau dù cùng một hàm.

### Bài tập trên lớp

Học viên làm từ code cho trước, hết giờ thì chữa. Chưa mở đáp án khi các bạn đang làm.

#### Bài 3. Lấy phần tử cuối (3 phút)

**Đề bài:** Hàm dưới đang mất kiểu vì dùng `any`. Sửa thành generic để `n.toFixed` và `s.toUpperCase` có gợi ý.

**Code cho trước:**

```ts
function last(items: any[]): any {
  return items[items.length - 1];
}

const n = last([1, 2, 3]);
const s = last(["Áo", "Quần"]);

console.log(n?.toFixed(1)); // 3.0
console.log(s?.toUpperCase()); // QUẦN
```

**Đáp án:**

```ts
function last<T>(items: T[]): T | undefined {
  return items[items.length - 1];
}

const n = last([1, 2, 3]); // number | undefined
const s = last(["Áo", "Quần"]); // string | undefined

console.log(n?.toFixed(1)); // 3.0
console.log(s?.toUpperCase()); // QUẦN
```

**Khi chữa bài:** Cần `| undefined` vì mảng có thể rỗng.

#### Bài 4. Xóa theo id (5 phút)

**Đề bài:** Viết hàm generic `removeById` dùng được cho cả sản phẩm lẫn người dùng. Hàm trả về mảng mới, không sửa mảng cũ. Phần tử không có `id` thì phải báo lỗi.

**Code cho trước:**

```ts
// Viết hàm removeById ở đây

const products = [
  { id: 1, title: "Áo" },
  { id: 2, title: "Quần" },
];
const users = [{ id: 7, name: "An" }];

console.log(removeById(products, 1)); // [ { id: 2, title: 'Quần' } ]
console.log(removeById(users, 7)); // []
console.log(products.length); // 2
```

**Đáp án:**

```ts
function removeById<T extends { id: number }>(items: T[], id: number): T[] {
  return items.filter((item) => item.id !== id);
}

const products = [
  { id: 1, title: "Áo" },
  { id: 2, title: "Quần" },
];
const users = [{ id: 7, name: "An" }];

console.log(removeById(products, 1)); // [ { id: 2, title: 'Quần' } ]
console.log(removeById(users, 7)); // []
console.log(products.length); // 2
```

**Khi chữa bài:** Bỏ `extends { id: number }` thì `item.id` báo lỗi ngay, vì `T` lúc đó có thể là bất kỳ kiểu nào.

### Áp dụng thực tế

Đây chính là `httpRequest` các em đã viết bằng JavaScript, giờ có kiểu. React cũng dùng generic: `useState<Product[]>([])`. Lưu ý `get<Post>` chỉ là **lời hứa** của người viết: server trả sai thì TypeScript không biết, muốn chắc phải kiểm tra dữ liệu như phần trước.

## keyof và indexed access

### Lý thuyết

**`keyof`** lấy tên các thuộc tính của một kiểu thành union.

```ts
type Product = { id: number; title: string; price: number };

type ProductKey = keyof Product; // "id" | "title" | "price"

const key: ProductKey = "price";
// const wrong: ProductKey = "color"; // Lỗi

console.log(key); // price
```

**Indexed access `Kiểu["tên"]`** lấy kiểu của một thuộc tính. Kiểu gốc đổi thì chỗ này đổi theo.

```ts
type Product = { id: number; title: string; tags: string[] };

type Id = Product["id"]; // number
type Tag = Product["tags"][number]; // string, kiểu của một phần tử

const id: Id = 1;
const tag: Tag = "mới";

console.log(id, tag); // 1 mới
```

**`typeof` ở vị trí kiểu** lấy kiểu từ một biến có sẵn. Khác với `typeof` trong `if`.

```ts
const config = { apiUrl: "https://api.example.com", timeout: 5000 };

type Config = typeof config; // { apiUrl: string; timeout: number }
type ConfigKey = keyof typeof config; // "apiUrl" | "timeout"

const name: ConfigKey = "timeout";
const backup: Config = { apiUrl: "https://b.example.com", timeout: 1000 };

console.log(config[name], backup[name]); // 5000 1000
```

**Ghép với generic** để đọc thuộc tính an toàn:

```ts
function getValue<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const product = { title: "Áo", price: 200000 };

console.log(getValue(product, "title").toUpperCase()); // ÁO
console.log(getValue(product, "price").toFixed(0)); // 200000
// getValue(product, "color"); // Lỗi
```

Đọc là: `K` phải là một trong các tên thuộc tính của `T`, và kết quả là kiểu của đúng thuộc tính đó.

### Thực hành

Tạo `03-sort.ts`, viết hàm sắp xếp dùng được cho mọi danh sách:

```ts
type Product = { id: number; title: string; price: number };

function sortBy<T, K extends keyof T>(items: T[], key: K): T[] {
  return [...items].sort((a, b) => {
    if (a[key] < b[key]) return -1;
    if (a[key] > b[key]) return 1;
    return 0;
  });
}

const products: Product[] = [
  { id: 1, title: "Quần", price: 500000 },
  { id: 2, title: "Áo", price: 200000 },
  { id: 3, title: "Mũ", price: 90000 },
];

console.log(sortBy(products, "price").map((p) => p.title)); // [ 'Mũ', 'Áo', 'Quần' ]
console.log(sortBy(products, "id").map((p) => p.id)); // [ 1, 2, 3 ]
console.log(products[0].title); // Quần, mảng gốc không đổi
// sortBy(products, "color"); // Lỗi
```

Gõ `sortBy(products, "` để thấy VS Code liệt kê đúng ba tên cột.

### Bài tập trên lớp

Học viên làm từ code cho trước, hết giờ thì chữa. Chưa mở đáp án khi các bạn đang làm.

#### Bài 5. Lấy một cột (5 phút)

**Đề bài:** Thay ba chữ `any` để hàm `pluck` nhận đúng tên cột và trả về đúng kiểu của cột đó.

**Code cho trước:**

```ts
function pluck(items: any[], key: any): any {
  return items.map((item) => item[key]);
}

const products = [
  { id: 1, title: "Áo", price: 200000 },
  { id: 2, title: "Quần", price: 500000 },
];

console.log(pluck(products, "title")); // [ 'Áo', 'Quần' ]
console.log(pluck(products, "price")); // [ 200000, 500000 ]
// pluck(products, "color"); // Sửa xong thì dòng này phải báo lỗi
```

**Đáp án:**

```ts
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

const products = [
  { id: 1, title: "Áo", price: 200000 },
  { id: 2, title: "Quần", price: 500000 },
];

console.log(pluck(products, "title")); // [ 'Áo', 'Quần' ]
console.log(pluck(products, "price")); // [ 200000, 500000 ]
// pluck(products, "color"); // Lỗi
```

**Khi chữa bài:** `T[K]` là kiểu của một ô, `T[K][]` là mảng các ô đó.

#### Bài 6. Bảng màu (3 phút)

**Đề bài:** Khai báo kiểu `ColorName` lấy từ biến `colors`, không gõ tay tên màu. Thêm màu mới vào `colors` thì kiểu phải tự có thêm.

**Code cho trước:**

```ts
const colors = { primary: "#f05123", dark: "#292929", light: "#ffffff" };

type ColorName = string; // Sửa dòng này

function getColor(name: ColorName): string {
  return colors[name];
}

console.log(getColor("primary")); // #f05123
// getColor("red"); // Sửa xong thì dòng này phải báo lỗi
```

**Đáp án:**

```ts
const colors = { primary: "#f05123", dark: "#292929", light: "#ffffff" };

type ColorName = keyof typeof colors; // "primary" | "dark" | "light"

function getColor(name: ColorName): string {
  return colors[name];
}

console.log(getColor("primary")); // #f05123
// getColor("red"); // Lỗi
```

**Khi chữa bài:** `colors` là biến nên phải `typeof` trước, rồi mới `keyof`.

### Áp dụng thực tế

Bảng quản trị có nút sắp xếp theo cột: tên cột là `keyof Product`, gõ sai tên là báo ngay lúc viết. Tên tiếng Việt có dấu thì so sánh `<` chưa đúng thứ tự bảng chữ cái, khi dùng thật cần `localeCompare` cho cột chuỗi.

## Utility types

### Lý thuyết

TypeScript có sẵn các kiểu giúp **tạo kiểu mới từ kiểu cũ**, không phải chép lại. Tất cả ví dụ dùng chung kiểu này:

```ts
type Product = {
  id: number;
  title: string;
  price: number;
  description?: string;
};

// Partial: mọi thuộc tính thành tùy chọn. Dùng khi cập nhật một phần.
const patch: Partial<Product> = { price: 150000 };

// Required: ngược lại, bắt buộc có đủ.
const full: Required<Product> = {
  id: 1,
  title: "Áo",
  price: 200000,
  description: "Cotton",
};

// Pick: chỉ lấy vài thuộc tính.
const card: Pick<Product, "title" | "price"> = { title: "Áo", price: 200000 };

// Omit: bỏ vài thuộc tính. Dùng khi tạo mới, chưa có id.
const input: Omit<Product, "id"> = { title: "Áo", price: 200000 };

// Readonly: không cho gán lại.
const locked: Readonly<Product> = { id: 1, title: "Áo", price: 200000 };
// locked.price = 1; // Lỗi

console.log(patch.price, full.description, card.title, input.price, locked.id);
// 150000 Cotton Áo 200000 1
```

**`Record<Khóa, Giá trị>`:** object có tập khóa biết trước. Thiếu một khóa là báo lỗi.

```ts
type OrderStatus = "pending" | "shipping" | "done";

const labels: Record<OrderStatus, string> = {
  pending: "Chờ xử lý",
  shipping: "Đang giao",
  done: "Hoàn thành",
};
// const missing: Record<OrderStatus, string> = { pending: "Chờ" }; // Lỗi

console.log(labels.shipping); // Đang giao
```

**`Parameters` và `ReturnType`:** lấy kiểu tham số và kiểu trả về của hàm có sẵn.

```ts
function createUser(name: string, age: number) {
  return { id: 1, name, age };
}

type Args = Parameters<typeof createUser>; // [name: string, age: number]
type NewUser = ReturnType<typeof createUser>; // { id: number; name: string; age: number }

const args: Args = ["An", 20];
const user: NewUser = createUser(...args);

console.log(user); // { id: 1, name: 'An', age: 20 }
```

**Bên trong `Partial` là gì?** Là mapped type: đi qua từng khóa của `T`. Chỉ cần đọc hiểu, chưa cần tự viết.

```ts
type MyPartial<T> = { [K in keyof T]?: T[K] };

const draft: MyPartial<{ title: string; price: number }> = { title: "Áo" };

console.log(draft); // { title: 'Áo' }
```

### Thực hành

Tạo `04-utility.ts`, viết phần thêm, sửa sản phẩm:

```ts
type Product = {
  readonly id: number;
  title: string;
  price: number;
  description?: string;
};

type CreateInput = Omit<Product, "id">;
type UpdateInput = Partial<CreateInput>;

let products: Product[] = [];
let nextId = 1;

function createProduct(input: CreateInput): Product {
  const product = { id: nextId++, ...input };
  products = [...products, product];
  return product;
}

function updateProduct(id: Product["id"], input: UpdateInput): Product | null {
  const old = products.find((p) => p.id === id);
  if (!old) return null;
  const updated = { ...old, ...input };
  products = products.map((p) => (p.id === id ? updated : p));
  return updated;
}

createProduct({ title: "Áo thun", price: 200000 });
console.log(updateProduct(1, { price: 150000 })); // { id: 1, title: 'Áo thun', price: 150000 }
console.log(updateProduct(9, { price: 1 })); // null
// createProduct({ title: "Mũ" }); // Lỗi
// updateProduct(1, { id: 5 }); // Lỗi
```

Cho học viên thêm trường `stock: number` vào `Product` rồi xem TypeScript chỉ ra những chỗ phải sửa: chỉ `createProduct` báo lỗi, `updateProduct` không cần sửa.

### Bài tập trên lớp

Học viên làm từ code cho trước, hết giờ thì chữa. Chưa mở đáp án khi các bạn đang làm.

#### Bài 7. Ba kiểu từ một kiểu (5 phút)

**Đề bài:** Từ kiểu `User`, tạo ba kiểu mới bằng utility types, không viết lại từng trường: `RegisterInput` (không có `id`), `ProfileInput` (sửa `name`, `email`, trường nào cũng được bỏ qua), `PublicUser` (không có `password`).

**Code cho trước:**

```ts
type User = { id: number; name: string; email: string; password: string };

type RegisterInput = unknown; // Sửa
type ProfileInput = unknown; // Sửa
type PublicUser = unknown; // Sửa

const register: RegisterInput = {
  name: "An",
  email: "an@example.com",
  password: "12345678",
};
const profile: ProfileInput = { name: "Bình" };
const user: PublicUser = { id: 1, name: "An", email: "an@example.com" };

console.log(register.email, profile.name, user.id); // an@example.com Bình 1
```

**Đáp án:**

```ts
type User = { id: number; name: string; email: string; password: string };

type RegisterInput = Omit<User, "id">;
type ProfileInput = Partial<Pick<User, "name" | "email">>;
type PublicUser = Omit<User, "password">;

const register: RegisterInput = {
  name: "An",
  email: "an@example.com",
  password: "12345678",
};
const profile: ProfileInput = { name: "Bình" };
const user: PublicUser = { id: 1, name: "An", email: "an@example.com" };

console.log(register.email, profile.name, user.id); // an@example.com Bình 1
```

**Khi chữa bài:** Utility types lồng nhau được: `Pick` chọn trường trước, `Partial` cho phép bỏ qua sau.

#### Bài 8. Nhãn vai trò (3 phút)

**Đề bài:** Thêm kiểu cho `labels` để khi `Role` có vai trò mới mà quên viết nhãn thì TypeScript báo lỗi. Sau đó thêm `"guest"` vào `Role` để thử.

**Code cho trước:**

```ts
type Role = "admin" | "teacher" | "student";

const labels = {
  admin: "Quản trị",
  teacher: "Giảng viên",
  student: "Học viên",
};

console.log(labels.teacher); // Giảng viên
```

**Đáp án:**

```ts
type Role = "admin" | "teacher" | "student";

const labels: Record<Role, string> = {
  admin: "Quản trị",
  teacher: "Giảng viên",
  student: "Học viên",
};

console.log(labels.teacher); // Giảng viên
```

**Khi chữa bài:** Thêm `"guest"` vào `Role` thì biến `labels` báo thiếu `guest`.

### Áp dụng thực tế

`POST /products` nhận `CreateInput`, `PATCH /products/:id` nhận `UpdateInput`, thẻ sản phẩm chỉ cần `Pick`. Cả dự án có **một** kiểu `Product` gốc, các kiểu khác sinh ra từ nó. `Record` hợp với bảng nhãn trạng thái đơn hàng: thêm trạng thái mới mà quên nhãn là báo ngay.

## Type assertion và as const

### Lý thuyết

**`as Kiểu`** là nói với TypeScript: "tôi biết rõ hơn, hãy coi giá trị này là kiểu đó". Nó **không đổi giá trị**, không kiểm tra lúc chạy.

```ts
type User = { name: string };

const user = JSON.parse('{ "fullName": "An" }') as User;

console.log(user.name); // undefined, TypeScript không cứu được
```

Hai kiểu không liên quan thì TypeScript chặn:

```ts
const age = "20";
// const wrong = age as number; // Lỗi
const right = Number(age); // muốn đổi giá trị thì phải chuyển đổi thật

console.log(right + 1); // 21
```

**Non-null assertion `!`:** khẳng định giá trị không phải `null` hay `undefined`.

```ts
const items = ["Áo", "Quần"];
const found = items.find((item) => item === "Áo"); // string | undefined

console.log(found!.toUpperCase()); // ÁO
console.log(found?.toUpperCase()); // ÁO, cách này an toàn hơn
```

**`as const`:** giữ đúng giá trị literal và chuyển thành chỉ đọc. Hay dùng để có cả mảng giá trị lẫn kiểu, không viết hai lần.

```ts
const sizes = ["S", "M", "L"] as const;
type Size = (typeof sizes)[number]; // "S" | "M" | "L"

const mySize: Size = "M";
// const wrongSize: Size = "XXL"; // Lỗi
// sizes.push("XL"); // Lỗi

console.log(mySize, sizes.length); // M 3
```

| Cách       | Khi nào dùng                                                       |
| ---------- | ------------------------------------------------------------------ |
| Type guard | Mặc định, vì có kiểm tra thật lúc chạy                             |
| `as Kiểu`  | Bản thân biết chắc mà TypeScript không thể biết, ví dụ phần tử DOM |
| `!`        | Chắc chắn có giá trị; không chắc thì dùng `if` hoặc `?.`           |
| `as const` | Danh sách giá trị cố định                                          |

### Thực hành

Tạo `05-const.ts`:

```ts
const STATUSES = ["pending", "shipping", "done"] as const;
type Status = (typeof STATUSES)[number];

function isStatus(value: string): value is Status {
  return STATUSES.some((status) => status === value);
}

function changeStatus(value: string): string {
  if (!isStatus(value)) return `Không có trạng thái "${value}"`;
  const status: Status = value;
  return `Đã đổi sang ${status}`;
}

console.log(changeStatus("done")); // Đã đổi sang done
console.log(changeStatus("abc")); // Không có trạng thái "abc"
```

Thêm `"cancelled"` vào mảng: kiểu `Status` và hàm kiểm tra tự cập nhật, không phải sửa chỗ khác.

### Bài tập trên lớp

Học viên làm từ code cho trước, hết giờ thì chữa. Chưa mở đáp án khi các bạn đang làm.

#### Bài 9. Chọn size (5 phút)

**Đề bài:** Đang phải viết danh sách size hai lần. Sửa để kiểu `Size` lấy từ mảng `SIZES`, rồi viết hàm `isSize`.

**Code cho trước:**

```ts
const SIZES = ["S", "M", "L", "XL"];
type Size = "S" | "M" | "L" | "XL"; // Sửa: lấy từ SIZES

function isSize(value: string): value is Size {
  // Viết code ở đây
}

const input: string = "M";
if (isSize(input)) {
  const size: Size = input;
  console.log(`Đã chọn ${size}`); // Đã chọn M
}
console.log(isSize("XXL")); // false
```

**Đáp án:**

```ts
const SIZES = ["S", "M", "L", "XL"] as const;
type Size = (typeof SIZES)[number]; // "S" | "M" | "L" | "XL"

function isSize(value: string): value is Size {
  return SIZES.some((size) => size === value);
}

const input: string = "M";
if (isSize(input)) {
  const size: Size = input;
  console.log(`Đã chọn ${size}`); // Đã chọn M
}
console.log(isSize("XXL")); // false
```

**Khi chữa bài:** Quên `as const` thì `Size` chỉ là `string`.

#### Bài 10. Bỏ dấu ! (3 phút)

**Đề bài:** Chạy thử để thấy lỗi, rồi sửa hàm để không còn dấu `!`. Không tìm thấy sản phẩm thì trả về `"Không có"`.

**Code cho trước:**

```ts
const products = [{ id: 1, title: "Áo" }];

function getTitle(id: number): string {
  return products.find((product) => product.id === id)!.title;
}

console.log(getTitle(1)); // Áo
console.log(getTitle(9)); // Đang lỗi, sửa để ra: Không có
```

**Đáp án:**

```ts
const products = [{ id: 1, title: "Áo" }];

function getTitle(id: number): string {
  return products.find((product) => product.id === id)?.title ?? "Không có";
}

console.log(getTitle(1)); // Áo
console.log(getTitle(9)); // Không có
```

**Khi chữa bài:** Dấu `!` chỉ làm TypeScript im lặng, chạy vẫn lỗi như thường.

### Áp dụng thực tế

`<select>` chọn size, trạng thái đơn, vai trò người dùng đều cần vừa danh sách để hiển thị, vừa kiểu để kiểm tra. `as const` cho cả hai từ một nơi. Khi xem lại code mà thấy nhiều `as` và `!`, đó thường là chỗ dễ sinh lỗi.

## DOM types

### Lý thuyết

TypeScript có sẵn kiểu cho trình duyệt: `HTMLElement`, `HTMLInputElement`, `HTMLButtonElement`, `HTMLFormElement`...

**`querySelector` có thể trả `null`,** vì TypeScript không đọc được file HTML.

```ts
const title = document.querySelector("h1"); // HTMLHeadingElement | null
// title.textContent = "Xin chào"; // Lỗi

if (title) title.textContent = "Xin chào";
```

**Chọn bằng class hoặc id** thì TypeScript chỉ biết là `Element`. Dùng generic để nói rõ loại phần tử:

```ts
const box = document.querySelector("#email"); // Element | null
// box?.value; // Lỗi

const input = document.querySelector<HTMLInputElement>("#email");
console.log(input?.value);
```

**Sự kiện:** viết callback trực tiếp thì kiểu của event tự có; tách hàm ra ngoài thì phải tự ghi.

```ts
const button = document.querySelector("button");

button?.addEventListener("click", (event) => {
  console.log(event.clientX); // event: MouseEvent
});

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") console.log("Đóng");
}

document.addEventListener("keydown", handleKeydown);
```

**`event.target` và `event.currentTarget`:** `target` là nơi bấm thật sự, có thể là phần tử con, nên kiểu rất chung. Dùng `instanceof` để thu hẹp.

```ts
document.addEventListener("click", (event) => {
  // event.target.closest(".item"); // Lỗi
  if (event.target instanceof Element) {
    const item = event.target.closest<HTMLElement>(".item");
    console.log(item?.dataset.id);
  }
});
```

### Thực hành

Ghép toàn bộ kiến thức: trang quản lý sản phẩm nhỏ. Tạo dự án:

```bash
npm create vite@latest product-manager -- --template vanilla-ts
cd product-manager
npm install
npm run dev
```

Thay nội dung trong `<body>` của `index.html`:

```html
<form id="form">
  <input name="title" placeholder="Tên sản phẩm" />
  <input name="price" type="number" placeholder="Giá" />
  <button>Thêm</button>
  <p id="error"></p>
</form>
<ul id="list"></ul>
<script type="module" src="/src/main.ts"></script>
```

Thay `src/main.ts`:

```ts
type Product = { readonly id: number; title: string; price: number };
type ProductInput = Omit<Product, "id">;

const KEY = "products";

function getElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Không tìm thấy ${selector}`);
  return element;
}

const form = getElement<HTMLFormElement>("#form");
const list = getElement<HTMLUListElement>("#list");
const errorText = getElement<HTMLParagraphElement>("#error");

function isProduct(value: unknown): value is Product {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "title" in value &&
    typeof value.title === "string" &&
    "price" in value &&
    typeof value.price === "number"
  );
}

function load(): Product[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter(isProduct) : [];
  } catch {
    return [];
  }
}

function readForm(data: FormData): ProductInput | string {
  const title = data.get("title"); // FormDataEntryValue | null
  const price = Number(data.get("price"));

  if (typeof title !== "string" || title.trim() === "") return "Chưa nhập tên";
  if (!Number.isFinite(price) || price <= 0) return "Giá phải lớn hơn 0";
  return { title: title.trim(), price };
}

let products = load();

function render() {
  localStorage.setItem(KEY, JSON.stringify(products));
  list.replaceChildren(
    ...products.map((product) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.textContent = "Xóa";
      button.dataset.id = String(product.id);
      item.append(
        `${product.title} - ${product.price.toLocaleString("vi-VN")}₫ `,
        button,
      );
      return item;
    }),
  );
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = readForm(new FormData(form));

  if (typeof result === "string") {
    errorText.textContent = result;
    return;
  }

  errorText.textContent = "";
  products = [...products, { id: Date.now(), ...result }];
  form.reset();
  render();
});

list.addEventListener("click", (event) => {
  if (!(event.target instanceof HTMLButtonElement)) return;
  const id = Number(event.target.dataset.id);
  products = products.filter((product) => product.id !== id);
  render();
});

render();
```

Ca thử và kết quả mong đợi:

1. Bấm Thêm khi bỏ trống: hiện "Chưa nhập tên".
2. Nhập "Áo thun", giá `0`: hiện "Giá phải lớn hơn 0".
3. Nhập "Áo thun", giá `200000`: danh sách có "Áo thun - 200.000₫".
4. Tải lại trang: sản phẩm vẫn còn. Bấm Xóa: mất khỏi danh sách.
5. Trong Console chạy `localStorage.setItem("products", "abc")` rồi tải lại: trang không lỗi, danh sách trống.
6. Chạy `npx tsc --noEmit`: không có lỗi. Đổi `"#form"` thành `"#forms"`: TypeScript **không** báo, mở trang mới thấy lỗi "Không tìm thấy #forms".

### Bài tập trên lớp

Học viên làm từ code cho trước, hết giờ thì chữa. Chưa mở đáp án khi các bạn đang làm.

#### Bài 11. Đếm ký tự (5 phút)

**Đề bài:** Trang có `<textarea id="note"></textarea>` và `<p id="count"></p>`. Sửa ba chỗ TypeScript đang báo lỗi.

**Code cho trước:**

```ts
const note = document.querySelector("#note");
const count = document.querySelector("#count");

note.addEventListener("input", () => {
  count.textContent = `${note.value.length} ký tự`;
});
```

**Đáp án:**

```ts
const note = document.querySelector<HTMLTextAreaElement>("#note");
const count = document.querySelector<HTMLParagraphElement>("#count");

if (note && count) {
  note.addEventListener("input", () => {
    count.textContent = `${note.value.length} ký tự`;
  });
}
```

**Khi chữa bài:** Chọn bằng id thì TypeScript chỉ biết là `Element`, nên `.value` báo lỗi cho tới khi ghi rõ `HTMLTextAreaElement`.

#### Bài 12. Đóng bằng phím Escape (3 phút)

**Đề bài:** Trang có `<div id="modal">Xin chào</div>`. Thêm kiểu cho `event` và xử lý trường hợp không tìm thấy phần tử.

**Code cho trước:**

```ts
const modal = document.querySelector("#modal");

function handleKeydown(event) {
  if (event.key === "Escape") modal.hidden = true;
}

document.addEventListener("keydown", handleKeydown);
```

**Đáp án:**

```ts
const modal = document.querySelector<HTMLDivElement>("#modal");

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && modal) modal.hidden = true;
}

document.addEventListener("keydown", handleKeydown);
```

**Khi chữa bài:** Hàm tách ra ngoài thì TypeScript không tự biết `event` là gì, phải tự ghi.

### Áp dụng thực tế

Đây là khung của một trang quản trị nhỏ: đọc form, kiểm tra, hiển thị, lưu lại. Dữ liệu mới nằm ở `localStorage` của một trình duyệt; dùng thật thì thay `load` và phần lưu bằng hàm `get<T>` gọi API ở phần Generic. Sang module React, phần `querySelector` sẽ không cần nữa, nhưng `Product`, `ProductInput`, `isProduct` giữ nguyên.
