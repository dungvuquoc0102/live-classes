# Buổi 28: Nhập môn TypeScript - Kiểu nguyên thủy, literal, object, array, tuple, function

## Giới thiệu và cài đặt TypeScript

### Lý thuyết

**TypeScript là gì.** TypeScript (viết tắt TS) do Microsoft phát triển, là JavaScript cộng thêm hệ thống kiểu. Code JavaScript hợp cú pháp cũng là cú pháp TypeScript hợp lệ.

```ts
// JavaScript
const price = 100;

// TypeScript: thêm ": number" để nói price là số
const discountPrice: number = 80;

console.log(price - discountPrice); // 20
```

**Vấn đề TypeScript giải quyết.** JavaScript chỉ biết sai khi chạy tới dòng đó, có khi còn không báo lỗi mà ra kết quả sai. TypeScript báo ngay lúc đang viết.

```ts
function getTotal(price: number, quantity: number) {
  return price * quantity;
}

console.log(getTotal(50000, 2)); // 100000
// getTotal("50.000đ", 2); // Lỗi
// Trong JavaScript dòng trên vẫn chạy và trả về NaN.
```

**Định nghĩa được hình dạng dữ liệu.** Nhìn vào kiểu là biết một đối tượng có những gì, không phải đoán.

```ts
// "type" dùng để đặt tên cho một kiểu
type Product = { name: string; price: number };

const product: Product = { name: "Áo thun", price: 200000 };

console.log(product.name);
// console.log(product.title); // Lỗi
```

**TypeScript phải được dịch sang JavaScript.** Trình duyệt chạy JavaScript, không chạy trực tiếp TS. Giống như Tailwind CSS phải qua bước build thành CSS. Công cụ dịch là `tsc`; phần kiểu bị xóa hết trong file JS.

```ts
// main.ts (mình viết)
const username: string = "An";
console.log(username);

// main.js (tsc sinh ra) chỉ còn:
// const username = "An";
// console.log(username);
```

**Kiểu chỉ tồn tại lúc viết và dịch code, không kiểm tra lúc chạy.** Đây là điểm hay hiểu sai nhất. Dữ liệu từ API, form hay `JSON.parse` vẫn có thể sai kiểu; muốn chắc phải tự kiểm tra (ví dụ bằng Zod).

```ts
type User = { age: number };

// Server trả về chuỗi "hai mươi", TypeScript không biết
const user: User = JSON.parse('{ "age": "hai mươi" }');

console.log(user.age + 1); // "hai mươi1"
```

**TypeScript Language Service.** VS Code có sẵn bộ phân tích TypeScript để gạch đỏ lỗi, gợi ý thuộc tính, xem kiểu khi rê chuột, đổi tên đồng loạt.

```ts
const course = { title: "TypeScript", lessons: 10 };

// Gõ "course." sẽ được gợi ý title, lessons
console.log(course.title.toUpperCase()); // TYPESCRIPT
```

**Ưu và nhược.** Ưu: bắt lỗi sớm, gợi ý tốt, dễ sửa code lớn, hỗ trợ OOP tốt. Nhược: viết nhiều hơn, có bước dịch, phải học thêm về kiểu.

```ts
// Đổi tên thuộc tính "name" thành "fullName" trong type,
// mọi chỗ còn dùng "name" sẽ bị báo đỏ ngay.
type Student = { fullName: string };
const student: Student = { fullName: "Bình" };

// console.log(student.name); // Lỗi
console.log(student.fullName); // Bình
```

### Thực hành

1. Kiểm tra Node.js, tạo dự án và cài `typescript` (có lệnh `tsc`) cùng `tsx` (chạy thẳng file TS):

```bash
node -v
mkdir ts-day28 && cd ts-day28
npm init -y
npm pkg set type=module
npm install -D typescript tsx
npx tsc -v
```

`npm pkg set type=module` để Node hiểu file theo chuẩn ES Modules (`import`/`export`).

2. Tạo file `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "esnext",
    "module": "nodenext",
    "moduleDetection": "force",
    "strict": true
  }
}
```

`strict` bật kiểm tra chặt. `moduleDetection: "force"` để mỗi file là một module, tránh lỗi trùng tên biến giữa các file. Lệnh `npx tsc --init` cũng tạo được file này nhưng kèm nhiều tùy chọn chưa cần học.

3. Tạo `01-intro.ts`:

```ts
function greet(username: string) {
  return `Xin chào, ${username}`;
}

console.log(greet("F8")); // Xin chào, F8
// console.log(greet(123)); // Lỗi
```

4. Dịch rồi chạy:

```bash
npx tsc
node 01-intro.js
```

Mở `01-intro.js` để thấy `: string` đã biến mất.

5. Bỏ comment dòng `greet(123)` rồi chạy lần lượt:

```bash
npx tsc
npx tsx 01-intro.ts
```

`tsc` báo lỗi nhưng mặc định **vẫn sinh file JS**. `tsx` chạy luôn và **không kiểm tra kiểu**. Muốn chỉ kiểm tra lỗi mà không sinh file, dùng `npx tsc --noEmit`.

### Áp dụng thực tế

Dự án bán hàng nhiều người cùng làm: một người đổi `price` thành `unitPrice`. Với JavaScript, chỗ quên sửa sẽ hiện `NaN` trên trang giỏ hàng và khách là người phát hiện. Với TypeScript, chạy `npx tsc --noEmit` trước khi đưa lên server là thấy ngay các chỗ còn dùng tên cũ. Dữ liệu khách nhập và dữ liệu API vẫn cần kiểm tra lúc chạy.

## Kiểu nguyên thủy

### Lý thuyết

Cú pháp khai báo: `tên_biến: kiểu`. JavaScript có 7 kiểu nguyên thủy, TypeScript có đủ 7 kiểu tương ứng, viết **chữ thường**.

**`string`**: chuỗi.

```ts
let greeting: string = "Hello F8";
greeting = "Hi F8";
greeting = `${greeting}!`;

console.log(greeting); // Hi F8!
// greeting = 123; // Lỗi
```

**`number`**: số nguyên, số thực, `NaN`, `Infinity` đều là `number`. Không có `int` hay `float`.

```ts
let age: number = 30;
age = 40.5;
age = 0xff; // hệ 16
age = NaN;

console.log(age); // NaN
// age = "50"; // Lỗi
```

**`boolean`**: chỉ `true` hoặc `false`.

```ts
let isActive: boolean = true;
isActive = 10 > 20;

console.log(isActive); // false
// isActive = 1; // Lỗi
```

**`bigint`**: số nguyên rất lớn, thêm `n` ở cuối. Không trộn trực tiếp với `number`.

```ts
const bigNumber: bigint = 9007199254740993n;

console.log(bigNumber + 1n); // 9007199254740994n
// console.log(bigNumber + 1); // Lỗi
```

**`symbol`**: giá trị duy nhất, hay dùng làm key không sợ trùng.

```ts
const id1: symbol = Symbol("id");
const id2: symbol = Symbol("id");

console.log(id1 === id2); // false

const user = { [id1]: 100, name: "An" };
console.log(user[id1]); // 100
```

**`undefined`**: chưa có giá trị.

```ts
let nickname: string | undefined;

console.log(nickname); // undefined
nickname = "Tí";
console.log(nickname); // Tí
```

**`null`**: cố ý để trống.

```ts
let selectedProduct: string | null = null;

selectedProduct = "Bàn phím";
selectedProduct = null; // bỏ chọn

console.log(selectedProduct); // null
```

Dấu `|` đọc là "hoặc". Khi `strict` bật, không gán `null`/`undefined` cho kiểu khác và phải kiểm tra trước khi dùng:

```ts
function printLength(text: string | null) {
  // console.log(text.length); // Lỗi
  if (text !== null) {
    console.log(text.length);
  }
}

printLength("F8"); // 2
printLength(null); // không in gì
// let title: string = null; // Lỗi
```

**`string` khác `String`.** `String`, `Number`, `Boolean` viết hoa là object bao ngoài, không dùng để khai báo kiểu.

```ts
const a: string = "Hello";
const b = new String("Hello");

console.log(typeof a); // string
console.log(typeof b); // object
// const c: string = b; // Lỗi
```

### Thực hành

Tạo `02-primitive.ts`, lưu thông tin một học viên:

```ts
const fullName: string = "Nguyễn Văn An";
let age: number = 20;
let isPaid: boolean = false;
const studentCode: bigint = 202600000000000001n;
let graduatedAt: string | null = null;

console.log(fullName.toUpperCase()); // NGUYỄN VĂN AN
console.log(age + 1); // 21
console.log(typeof isPaid); // boolean
console.log(studentCode.toString()); // 202600000000000001
console.log(graduatedAt ?? "Chưa tốt nghiệp"); // Chưa tốt nghiệp

// age = "hai mươi"; // Lỗi
// isPaid = "yes"; // Lỗi
// console.log(age.toUpperCase()); // Lỗi
```

Chạy `npx tsx 02-primitive.ts`. Sau đó bỏ comment từng dòng cuối, rê chuột vào chỗ gạch đỏ và đọc lỗi. Gõ `fullName.` rồi `age.` để thấy gợi ý khác nhau theo kiểu.

### Áp dụng thực tế

Form đăng ký khóa học: họ tên là `string`, tuổi là `number`, đã đóng phí là `boolean`, ngày hoàn thành là `string | null`. Lưu ý giá trị lấy từ `input.value` luôn là chuỗi, muốn tính toán phải đổi bằng `Number(...)` và kiểm tra `NaN`.

```ts
const inputValue = "25"; // giả lập input.value
const age: number = Number(inputValue);

console.log(Number.isNaN(age) ? "Tuổi không hợp lệ" : age + 1); // 26
```

## Literal types

### Lý thuyết

Literal type là kiểu chỉ nhận **đúng một giá trị cụ thể**.

**Literal chuỗi:**

```ts
let greeting: "Hello F8" = "Hello F8";

console.log(greeting); // Hello F8
// greeting = "Hi F8"; // Lỗi
```

**Literal số:**

```ts
let dice: 1 | 2 | 3 | 4 | 5 | 6 = 1;
dice = 6;

console.log(dice); // 6
// dice = 7; // Lỗi
```

**Literal boolean:**

```ts
let accepted: true = true;

console.log(accepted); // true
// accepted = false; // Lỗi
```

**Ghép nhiều literal bằng `|`** thành một tập giá trị cho phép. Đây là cách dùng phổ biến nhất.

```ts
let status: "pending" | "success" | "failed" = "pending";
status = "success";

console.log(status); // success
// status = "done"; // Lỗi
```

**`const` và `let` được suy ra khác nhau.** `const` không đổi được nên kiểu là chính giá trị đó; `let` đổi được nên kiểu được nới rộng.

```ts
const a = "Hello F8"; // kiểu: "Hello F8"
let b = "Hello F8"; // kiểu: string

const c = 10; // kiểu: 10
let d = 10; // kiểu: number

b = "Gì cũng được";
d = 999;
console.log(a, b, c, d);
```

**Đặt tên cho tập literal bằng `type`** để dùng lại.

```ts
type Size = "S" | "M" | "L";

let shirtSize: Size = "M";
const pantsSize: Size = "L";

console.log(shirtSize, pantsSize); // M L
// shirtSize = "XXL"; // Lỗi
```

**Lỗi hay gặp:** biến `let` kiểu `string` không truyền được vào chỗ cần literal.

```ts
type Method = "GET" | "POST";

function request(method: Method) {
  console.log("Gửi", method);
}

let m1 = "GET"; // kiểu string
const m2 = "GET"; // kiểu "GET"

// request(m1); // Lỗi
request(m2); // Gửi GET
```

### Thực hành

Tạo `03-literal.ts`:

```ts
type OrderStatus = "pending" | "shipping" | "done" | "canceled";

function getStatusText(status: OrderStatus): string {
  if (status === "pending") return "Chờ xác nhận";
  if (status === "shipping") return "Đang giao";
  if (status === "done") return "Đã giao";
  return "Đã hủy";
}

console.log(getStatusText("pending")); // Chờ xác nhận
console.log(getStatusText("done")); // Đã giao
// console.log(getStatusText("shiping")); // Lỗi
```

Chạy `npx tsx 03-literal.ts`. Gõ `getStatusText("")` và bấm `Ctrl + Space` trong dấu nháy để thấy VS Code liệt kê 4 giá trị. Bỏ comment dòng viết sai `"shiping"` để thấy lỗi chính tả bị bắt.

### Áp dụng thực tế

Component Button đã học có `variant` và `size` là tập cố định. Khai báo literal giúp người dùng component được gợi ý và không truyền sai.

```ts
type Variant = "primary" | "outline" | "danger";

function getButtonClass(variant: Variant) {
  return `btn btn-${variant}`;
}

console.log(getButtonClass("danger")); // btn btn-danger
// getButtonClass("red"); // Lỗi
```

## Type annotation và type inference

### Lý thuyết

**Type annotation** là tự viết kiểu sau dấu `:`.

```ts
let quantity: number = 3;
let title: string = "Giỏ hàng";

console.log(title, quantity); // Giỏ hàng 3
```

**Type inference** là TypeScript tự suy ra kiểu từ giá trị. Đã suy ra thì vẫn kiểm tra chặt như khi tự viết.

```ts
let price = 120000; // number
let name = "Áo"; // string
let inStock = true; // boolean

console.log(name, price, inStock); // Áo 120000 true
// price = "120k"; // Lỗi
```

**Suy ra kiểu trả về của hàm:**

```ts
function getTotal(count: number, unitPrice: number) {
  return count * unitPrice; // kiểu trả về: number
}

const total = getTotal(2, 50000); // total: number
console.log(total.toFixed(0)); // 100000
```

**Suy ra theo ngữ cảnh (contextual typing):** TS biết `scores` là `number[]` nên tự biết `score` là `number`.

```ts
const scores = [8, 9, 10];

const labels = scores.map((score) => `Điểm ${score.toFixed(1)}`);

console.log(labels[0]); // Điểm 8.0
```

**Khi nào phải tự viết 1: tham số hàm.** Không có giá trị để suy ra, `strict` sẽ báo lỗi.

```ts
// function triple(value) { return value * 3; } // Lỗi

function double(value: number) {
  return value * 2;
}

console.log(double(4)); // 8
```

**Khi nào phải tự viết 2: khai báo trước, gán sau.**

```ts
let message: string;

const hour = 9;
if (hour < 12) {
  message = "Chào buổi sáng";
} else {
  message = "Chào buổi chiều";
}

console.log(message); // Chào buổi sáng
```

**Khi nào phải tự viết 3: mảng rỗng, hoặc biến nhận nhiều kiểu.**

```ts
const cartIds: string[] = [];
cartIds.push("p1");

let userId: number | null = null;
userId = 5;

console.log(cartIds, userId); // [ 'p1' ] 5
```

### Thực hành

Tạo `04-inference.ts`:

```ts
const courseName = "TypeScript";
let studentCount = 30;
let isOpen = true;
const lessons: string[] = [];

lessons.push("Kiểu nguyên thủy", "Literal");

function getSummary(name: string, count: number) {
  return `${name}: ${count} học viên`;
}

const summary = getSummary(courseName, studentCount);
const lengths = lessons.map((lesson) => lesson.length);

console.log(summary); // TypeScript: 30 học viên
console.log(lengths); // [ 16, 7 ]
console.log(isOpen); // true

// studentCount = "ba mươi"; // Lỗi
// lessons.push(3); // Lỗi
```

Rê chuột lần lượt vào `courseName`, `studentCount`, `getSummary`, `lesson`, `lengths`, đoán kiểu trước khi xem. Chạy `npx tsx 04-inference.ts`.

### Áp dụng thực tế

Quy ước khi làm dự án: chỗ hiển nhiên thì để TS suy ra, chỗ là "cửa vào" thì tự viết kiểu (tham số hàm, props, dữ liệu API, state ban đầu rỗng hoặc `null`).

```ts
// Thừa: const title: string = "Trang chủ";
const title = "Trang chủ";

// Cần: tham số và dữ liệu ban đầu rỗng
let posts: string[] = [];
function addPost(content: string) {
  posts = [...posts, content];
}

addPost("Bài đầu tiên");
console.log(title, posts); // Trang chủ [ 'Bài đầu tiên' ]
```

## Object types

### Lý thuyết

**Khai báo kiểu object:** liệt kê từng thuộc tính và kiểu.

```ts
let user: { name: string; age: number } = {
  name: "John",
  age: 30,
};

console.log(user.name, user.age); // John 30
// user.age = "31"; // Lỗi
```

**Thiếu hoặc thừa thuộc tính đều bị báo lỗi** khi gán object viết trực tiếp.

```ts
type Point = { x: number; y: number };

const ok: Point = { x: 1, y: 2 };
console.log(ok);

// const missing: Point = { x: 1 }; // Lỗi
// const extra: Point = { x: 1, y: 2, z: 3 }; // Lỗi
```

**`type` đặt tên cho kiểu object** để dùng lại. (`interface` học ở buổi sau.)

```ts
type Teacher = { name: string; subject: string };

const t1: Teacher = { name: "Dũng", subject: "Web" };
const t2: Teacher = { name: "Lan", subject: "English" };

console.log(t1.name, t2.name); // Dũng Lan
```

**Thuộc tính tùy chọn `?`:** có cũng được, không có cũng được. Đọc ra có kiểu `string | undefined` nên phải xử lý.

```ts
type Member = { name: string; email?: string };

const member: Member = { name: "An" };

// console.log(member.email.length); // Lỗi
console.log(member.email?.length); // undefined
console.log(member.email ?? "Chưa có email"); // Chưa có email
```

**`readonly`:** gán lúc tạo, sau đó không gán lại.

```ts
type Account = { readonly id: number; name: string };

const account: Account = { id: 1, name: "John" };
account.name = "Doe";

console.log(account); // { id: 1, name: 'Doe' }
// account.id = 2; // Lỗi
```

**Object lồng nhau:**

```ts
type Customer = {
  name: string;
  address?: {
    street: string;
    city: string;
  };
};

const c1: Customer = {
  name: "An",
  address: { street: "Cầu Giấy", city: "Hà Nội" },
};
const c2: Customer = { name: "Bình" };

console.log(c1.address?.city); // Hà Nội
console.log(c2.address?.city); // undefined
```

**`readonly` chỉ chặn một tầng**, và chỉ chặn lúc viết code (khác `Object.freeze`).

```ts
type Order = { readonly shipping: { city: string } };

const order: Order = { shipping: { city: "Huế" } };
order.shipping.city = "Đà Nẵng"; // được

console.log(order.shipping.city); // Đà Nẵng
// order.shipping = { city: "Vinh" }; // Lỗi
```

**Phương thức trong object:**

```ts
type Person = {
  name: string;
  greet(): string;
  add: (a: number, b: number) => number;
};

const person: Person = {
  name: "An",
  greet() {
    return `Xin chào, ${this.name}`;
  },
  add: (a, b) => a + b,
};

console.log(person.greet()); // Xin chào, An
console.log(person.add(1, 2)); // 3
```

**Structural typing:** TS chỉ xét hình dạng. Object qua biến trung gian có thừa thuộc tính vẫn được chấp nhận.

```ts
type HasName = { name: string };

function sayName(value: HasName) {
  console.log(value.name);
}

const dog = { name: "Milu", age: 3 };

sayName(dog); // Milu
// sayName({ name: "Milu", age: 3 }); // Lỗi
```

### Thực hành

Tạo `05-object.ts`:

```ts
type Product = {
  readonly id: number;
  name: string;
  price: number;
  salePrice?: number;
  brand: { name: string };
};

const product: Product = {
  id: 1,
  name: "Chuột không dây",
  price: 350000,
  brand: { name: "Logi" },
};

function getFinalPrice(item: Product) {
  return item.salePrice ?? item.price;
}

console.log(getFinalPrice(product)); // 350000
product.salePrice = 300000;
console.log(getFinalPrice(product)); // 300000
console.log(product.brand.name); // Logi

// product.id = 2; // Lỗi
// product.color = "đen"; // Lỗi
// product.price = "300k"; // Lỗi
```

Chạy `npx tsx 05-object.ts`. Thử xóa dòng `price: 350000,` để xem lỗi thiếu thuộc tính, rồi khôi phục.

### Áp dụng thực tế

Kiểu object mô tả dữ liệu API trả về và props của component. Ví dụ trang cá nhân: `id` là `readonly`, `avatar` có thể không có nên cần ảnh mặc định.

```ts
type Profile = {
  readonly id: number;
  username: string;
  avatar?: string;
};

function getAvatar(profile: Profile) {
  return profile.avatar ?? "/img/default-avatar.jpg";
}

console.log(getAvatar({ id: 1, username: "an" })); // /img/default-avatar.jpg
```

Kiểu này không kiểm tra được server có trả đúng như vậy hay không.

## Array và tuple

### Lý thuyết

**Mảng `T[]`:** các phần tử cùng một kiểu.

```ts
const numbers: number[] = [1, 2, 3];
numbers.push(4);

console.log(numbers); // [ 1, 2, 3, 4 ]
// numbers.push("5"); // Lỗi
```

**Cách viết `Array<T>`** giống hệt `T[]`.

```ts
const names: Array<string> = ["An", "Bình"];

console.log(names.join(", ")); // An, Bình
// names.push(1); // Lỗi
```

**Mảng nhiều kiểu** dùng union trong ngoặc.

```ts
const mixed: (string | number)[] = ["A1", 2, "B3"];

console.log(mixed.length); // 3
// mixed.push(true); // Lỗi
```

**Mảng object:**

```ts
type Todo = { title: string; done: boolean };

const todos: Todo[] = [
  { title: "Học TS", done: false },
  { title: "Ôn React", done: true },
];

const pending = todos.filter((todo) => !todo.done);
console.log(pending.map((todo) => todo.title)); // [ 'Học TS' ]
```

**`readonly T[]`** (hay `ReadonlyArray<T>`): không được thêm, xóa, thay phần tử. Muốn thay đổi thì tạo mảng mới.

```ts
const scores: readonly number[] = [1, 2, 3];
const more: ReadonlyArray<number> = [4];

// scores.push(4); // Lỗi
// scores[0] = 10; // Lỗi
// more.pop(); // Lỗi

const newScores = [...scores, ...more];
console.log(newScores); // [ 1, 2, 3, 4 ]
```

**Tuple:** mảng có **số phần tử cố định** và **mỗi vị trí một kiểu**.

```ts
const student: [string, number, boolean] = ["John", 30, true];

console.log(student[0].toUpperCase()); // JOHN
console.log(student[1].toFixed(0)); // 30
// const wrongOrder: [string, number] = [30, "John"]; // Lỗi
// const tooShort: [string, number] = ["John"]; // Lỗi
// console.log(student[3]); // Lỗi
```

**Phân rã tuple**, mỗi biến giữ đúng kiểu.

```ts
const point: [number, number] = [10, 20];
const [x, y] = point;

console.log(x + y); // 30
```

**Đặt tên vị trí và phần tử tùy chọn:**

```ts
type Range = [min: number, max: number];
type Name = [first: string, last?: string];

const price: Range = [100, 500];
const n1: Name = ["An"];
const n2: Name = ["An", "Nguyễn"];

console.log(price, n1, n2);
```

**`readonly` tuple:**

```ts
const origin: readonly [number, number] = [0, 0];

console.log(origin[0]); // 0
// origin[0] = 1; // Lỗi
```

**Điểm dễ hiểu sai:** tuple không `readonly` vẫn `push` được, TS không chặn.

```ts
const pair: [number, number] = [1, 2];
pair.push(3); // không báo lỗi

console.log(pair); // [ 1, 2, 3 ]
```

**Tuple trong React:** `useState` trả về đúng một cặp `[giá trị, hàm cập nhật]`.

```ts
function fakeUseState(initial: number): [number, (value: number) => void] {
  let state = initial;
  const setState = (value: number) => {
    state = value;
    console.log("state mới:", state);
  };
  return [state, setState];
}

const [count, setCount] = fakeUseState(0);
console.log(count); // 0
setCount(1); // state mới: 1
```

### Thực hành

Tạo `06-array-tuple.ts`:

```ts
type Student = { name: string; score: number };

const students: readonly Student[] = [
  { name: "An", score: 8 },
  { name: "Bình", score: 6 },
  { name: "Chi", score: 9 },
];

function getMinMax(list: readonly Student[]): [min: number, max: number] {
  const scores = list.map((student) => student.score);
  return [Math.min(...scores), Math.max(...scores)];
}

const passed = students.filter((student) => student.score >= 7);
const [min, max] = getMinMax(students);

console.log(passed.map((student) => student.name)); // [ 'An', 'Chi' ]
console.log(min, max); // 6 9

// students.push({ name: "Dũng", score: 10 }); // Lỗi
// students.sort((a, b) => a.score - b.score); // Lỗi

const sorted = [...students].sort((a, b) => b.score - a.score);
console.log(sorted[0]?.name); // Chi
```

Chạy `npx tsx 06-array-tuple.ts`. Giải thích vì sao `sort` bị chặn: `sort` sửa mảng gốc, nên phải sao chép bằng `[...students]` trước.

### Áp dụng thực tế

Danh sách sản phẩm từ API là `Product[]`. Trong React, state không được sửa trực tiếp nên `readonly` giúp bắt lỗi `push` vào state. Tuple dùng cho kết quả hai ba giá trị có thứ tự rõ ràng như `[giá thấp nhất, giá cao nhất]`; từ ba giá trị trở lên mà khó nhớ thứ tự thì nên dùng object.

```ts
const cartItems: readonly string[] = ["Áo"];
const nextItems = [...cartItems, "Quần"]; // đúng kiểu cập nhật state

console.log(nextItems); // [ 'Áo', 'Quần' ]
```

## Function types

### Lý thuyết

**Kiểu tham số và kiểu trả về:**

```ts
function add(a: number, b: number): number {
  return a + b;
}

console.log(add(1, 2)); // 3
// add("1", 2); // Lỗi
// add(1); // Lỗi
// add(1, 2, 3); // Lỗi
```

Ghi kiểu trả về giúp bắt lỗi ngay trong thân hàm:

```ts
function getAge(): number {
  const age = 20;
  // return "20"; // Lỗi
  return age;
}

console.log(getAge()); // 20
```

**Tham số tùy chọn `?`** phải đứng sau tham số bắt buộc.

```ts
function greet(name: string, title?: string) {
  return title ? `Chào ${title} ${name}` : `Chào ${name}`;
}

console.log(greet("An")); // Chào An
console.log(greet("An", "thầy")); // Chào thầy An
// function wrong(a?: string, b: string) {} // Lỗi
```

**Tham số mặc định:** không truyền thì lấy giá trị mặc định, kiểu được suy ra.

```ts
function formatPrice(value: number, currency = "₫") {
  return `${value.toLocaleString("vi-VN")}${currency}`;
}

console.log(formatPrice(200000)); // 200.000₫
console.log(formatPrice(20, "$")); // 20$
// formatPrice(20, 1); // Lỗi
```

**Rest parameter `...`:** gom các đối số còn lại thành mảng.

```ts
function sum(first: number, ...rest: number[]): number {
  return rest.reduce((total, value) => total + value, first);
}

console.log(sum(1)); // 1
console.log(sum(1, 2, 3)); // 6
// sum(1, "2"); // Lỗi
```

**`void`:** hàm không trả kết quả để dùng.

```ts
function log(message: string): void {
  console.log("[LOG]", message);
}

log("Đã lưu"); // [LOG] Đã lưu
// const length = log("x").length; // Lỗi
```

**`never`:** hàm **không bao giờ chạy tới cuối**, do luôn ném lỗi hoặc lặp vô hạn.

```ts
function throwError(message: string): never {
  throw new Error(message);
}

function loop(): never {
  while (true) {}
}

try {
  throwError("Có lỗi xảy ra");
} catch (error) {
  console.log("Đã bắt lỗi");
}
// Không gọi loop() vì chương trình sẽ treo
```

**Hàm `async` trả về `Promise<T>`:**

```ts
async function loadMessage(): Promise<string> {
  return "Đã tải xong";
}

async function main() {
  const message = await loadMessage(); // message: string
  console.log(message); // Đã tải xong
}

main();
// const text: string = loadMessage(); // Lỗi
```

**Function type:** kiểu của cả một hàm, viết `(tham số) => kiểu trả về`.

```ts
type MathFn = (a: number, b: number) => number;

const plus: MathFn = (a, b) => a + b; // a, b tự là number
const minus: MathFn = (a, b) => a - b;

console.log(plus(5, 3), minus(5, 3)); // 8 2
// const bad: MathFn = (a, b) => `${a}${b}`; // Lỗi
```

**Gán hàm ít tham số hơn thì được, nhiều hơn thì không.** Vì vậy `map` cho phép callback chỉ nhận `item`.

```ts
let fn: (a: number, b: number) => number;

fn = (a) => a; // được
console.log(fn(1, 2)); // 1
// fn = (a: number, b: number, c: number) => a + b + c; // Lỗi
console.log(["a", "b"].map((item) => item.toUpperCase())); // [ 'A', 'B' ]
```

**Hàm nhận hàm (callback):**

```ts
function repeat(times: number, action: (index: number) => void) {
  for (let i = 0; i < times; i++) {
    action(i);
  }
}

repeat(3, (i) => console.log("Lần", i + 1)); // Lần 1, Lần 2, Lần 3
// repeat(3, "hello"); // Lỗi
```

### Thực hành

Tạo `07-function.ts`:

```ts
type Formatter = (value: number) => string;

const formatMoney: Formatter = (value) => `${value.toLocaleString("vi-VN")}₫`;

function getTotal(...prices: number[]): number {
  return prices.reduce((total, price) => total + price, 0);
}

function getShippingFee(amount: number, freeFrom = 500000): number {
  return amount >= freeFrom ? 0 : 30000;
}

function printBill(amount: number, format: Formatter, note?: string): void {
  console.log("Tổng:", format(amount));
  if (note) console.log("Ghi chú:", note);
}

const total = getTotal(200000, 150000);

printBill(total + getShippingFee(total), formatMoney, "Giao giờ hành chính");
// Tổng: 380.000₫
// Ghi chú: Giao giờ hành chính

// getTotal("200k"); // Lỗi
// printBill(total); // Lỗi
```

Chạy `npx tsx 07-function.ts`. Đổi `getShippingFee(total)` thành `getShippingFee(total, 300000)` và đoán tổng tiền trước khi chạy (đáp án: `350.000₫`).

### Áp dụng thực tế

Trong React, props thường có hàm do component cha truyền xuống. Khai báo function type để component con biết phải gọi hàm thế nào.

```ts
type ProductCardProps = {
  name: string;
  onAdd: (productName: string) => void;
};

function clickAdd(props: ProductCardProps) {
  props.onAdd(props.name); // giả lập bấm nút
}

clickAdd({ name: "Tai nghe", onAdd: (p) => console.log("Thêm", p) }); // Thêm Tai nghe
```

## Thực hành tổng hợp: giỏ hàng

### Lý thuyết

Bài này dùng lại toàn bộ kiến thức trong buổi. Trước khi code, chỉ ra mỗi loại kiểu nằm ở đâu:

```ts
type CartItem = {
  readonly productId: string; // object type + readonly
  name: string; // kiểu nguyên thủy
  unitPrice: number;
  quantity: number;
};

type Cart = {
  currency: "VND"; // literal type
  items: readonly CartItem[]; // readonly array
  couponCode?: string; // tùy chọn
};

type PriceRange = [min: number, max: number]; // tuple
type AddItem = (cart: Cart, item: CartItem) => Cart; // function type
```

Nguyên tắc: hàm **không sửa dữ liệu cũ** mà trả về dữ liệu mới, giống cách cập nhật state trong React.

```ts
const oldItems: readonly string[] = ["Áo"];
const newItems = [...oldItems, "Quần"];

console.log(oldItems); // [ 'Áo' ]
console.log(newItems); // [ 'Áo', 'Quần' ]
```

### Thực hành

Tạo `08-cart.ts`, viết lần lượt từng hàm và chạy thử sau mỗi hàm:

```ts
type CartItem = {
  readonly productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
};

type Cart = {
  readonly cartId: string;
  currency: "VND";
  items: readonly CartItem[];
  couponCode?: string;
};

function addItem(cart: Cart, item: CartItem): Cart {
  if (item.quantity <= 0 || item.unitPrice < 0 || item.name === "") {
    throw new Error("Sản phẩm không hợp lệ");
  }

  const existed = cart.items.some((i) => i.productId === item.productId);

  const items = existed
    ? cart.items.map((i) =>
        i.productId === item.productId
          ? { ...i, quantity: i.quantity + item.quantity }
          : i,
      )
    : [...cart.items, item];

  return { ...cart, items };
}

function getSubtotal(cart: Cart): number {
  return cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
}

function getDiscount(cart: Cart): number {
  return cart.couponCode === "SALE10" ? Math.round(getSubtotal(cart) * 0.1) : 0;
}

function getShippingFee(amount: number): number {
  return amount >= 500_000 ? 0 : 30_000;
}

function formatMoney(value: number): string {
  return `${value.toLocaleString("vi-VN")}₫`;
}

function getPriceRange(cart: Cart): [min: number, max: number] {
  if (cart.items.length === 0) {
    throw new Error("Giỏ hàng đang trống");
  }
  const prices = cart.items.map((i) => i.unitPrice);
  return [Math.min(...prices), Math.max(...prices)];
}

function renderInvoice(cart: Cart): string {
  const lines = cart.items.map(
    (i) =>
      `${i.name.padEnd(12)} x${i.quantity}  ${formatMoney(i.unitPrice * i.quantity)}`,
  );
  const subtotal = getSubtotal(cart);
  const discount = getDiscount(cart);
  const shipping = getShippingFee(subtotal - discount);

  return [
    ...lines,
    `Tạm tính: ${formatMoney(subtotal)}`,
    `Giảm giá: ${formatMoney(discount)}`,
    `Phí ship: ${formatMoney(shipping)}`,
    `Tổng cộng: ${formatMoney(subtotal - discount + shipping)}`,
  ].join("\n");
}

const emptyCart: Cart = {
  cartId: "cart-1",
  currency: "VND",
  items: [],
  couponCode: "SALE10",
};

const cart1 = addItem(emptyCart, {
  productId: "p1",
  name: "Áo thun",
  unitPrice: 200_000,
  quantity: 1,
});
const cart2 = addItem(cart1, {
  productId: "p1",
  name: "Áo thun",
  unitPrice: 200_000,
  quantity: 1,
});
const cart3 = addItem(cart2, {
  productId: "p2",
  name: "Quần jean",
  unitPrice: 500_000,
  quantity: 1,
});

console.log(renderInvoice(cart3));
console.log(getPriceRange(cart3)); // [ 200000, 500000 ]
console.log(emptyCart.items.length); // 0

// cart3.items.push({ productId: "p3", name: "Mũ", unitPrice: 1, quantity: 1 }); // Lỗi
// emptyCart.cartId = "cart-2"; // Lỗi
```

Kết quả hóa đơn:

```text
Áo thun      x2  400.000₫
Quần jean    x1  500.000₫
Tạm tính: 900.000₫
Giảm giá: 90.000₫
Phí ship: 0₫
Tổng cộng: 810.000₫
```

Ca thử thêm: gọi `addItem` với `quantity: 0` để thấy lỗi "Sản phẩm không hợp lệ"; đổi mã thành `"ABC"` để giảm giá bằng 0; gọi `getPriceRange(emptyCart)` để thấy lỗi giỏ trống.

### Áp dụng thực tế

Đây là phần tính toán của trang giỏ hàng. Muốn dùng thật cần thêm giao diện React, lưu giỏ (localStorage hoặc API) và kiểm tra mã giảm giá ở server. Giá và giảm giá phải được server tính lại, không tin số do trình duyệt gửi lên. Ví dụ giả lập gọi server kiểm tra mã:

```ts
function validateCoupon(code: string): Promise<boolean> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(code.trim() === "SALE10"), 500);
  });
}

async function main() {
  console.log(await validateCoupon(" SALE10 ")); // true
  console.log(await validateCoupon("sale10")); // false
}

main();
```

## Union

## Intersection

## Interface

## Type alias

## any
