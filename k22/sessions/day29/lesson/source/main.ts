let a: unknown = "hello";
a = 1;

if (typeof a === "number") {
  console.log(a.toFixed(2));
}

function formatPrice(price: string | number) {
  if (typeof price === "string") {
    return price;
  } else {
    return price.toFixed(2);
  }
}

console.log(typeof {});
console.log(typeof { name: "Nguyễn Văn A", age: 30 });

class MyError extends Error {
  name = "MyError";
  constructor(message: string) {
    super();
    this.message = message;
  }

  showMessage() {
    console.log(this.message);
  }
}

try {
  throw new MyError("Có lỗi xảy ra!");
} catch (error) {
  if (error instanceof MyError) {
    console.log("Đây là lỗi custom riêng.", error.showMessage());
  } else {
    console.log("Đây là lỗi thông thường", error);
  }
}

type Email = { email: string };
type Phone = { phone: number };

function getContact(contact: Email | Phone) {
  if ("email" in contact) {
    return contact.email;
  }
  return contact.phone;
}

type A = {
  status: "pending";
  message: string;
};

type B = {
  status: "success";
  data: unknown;
};

function getValue(value: A | B) {
  if (value.status === "pending") {
    return value.message;
  }

  return value.data;
}

type User = {
  name: string;
  age: number;
};

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    "age" in value &&
    typeof value.name === "string" &&
    typeof value.age === "number"
  );
}

function execResult(value: unknown) {
  if (isUser(value)) {
    console.log(value.name);
  }
}

function getLength(value: unknown): number {
  if (typeof value === "string" || Array.isArray(value)) {
    return value.length;
  }
  return 0;
}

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

function firstAny(items: any[]): any {
  return items[0];
}

const firstItem = firstAny([1, 2, 3]);
const firstItem2 = firstAny(["Trang", "Nam", "Hoa"]);

function first<T>(items: T[]): T {
  return items[0];
}

const firstItem3 = first<number>([1, 2, 3]);
const firstItem4 = first<string>(["Trang", "Nam", "Hoa"]);

// hàm: input => xử lý => kết quả
//    tham số   thân hàm  trả về
//    generic

// tên hàm (tham số) { thân hàm }
//

// function sum<c, d, e>(a, b) {
//   console.log(...); value position
//   console.log(b);
//   const value: ... = {} type position
// }

// type ApiResponse<T> = {
//   message: string;
//   data: T;
// };

interface ApiResponse<T> {
  message: string;
  data: T;
}

type Product = {
  title?: string | undefined;
  price?: number | undefined;
};

const prod2: Partial<Product> = {
  title: "Product 1",
};

type KeyType1 = keyof Product; // "title" | "price"
let a1: KeyType1 = "title";

type A1 = Product["price"];
const C1 = {
  title: "Product 1",
  price: 100,
};
type C = typeof C1;

type User1 = {
  name: string;
  age: number;
};

let response: ApiResponse<Product> = {
  message: "success",
  data: {
    title: "Product 1",
    price: 100,
  },
};
console.log(response.data);

function findById<T extends { id: number }>(items: T[], id: number) {
  return items.find((item) => item.id === id);
}

const products = [
  { id: 1, title: "Áo" },
  { id: 2, title: "Quần" },
];

console.log(findById(products, 2)?.title); // Quần
// findById([{ title: "Áo" }], 1); // Lỗi

function showMessage<T extends string | number>(value: T) {
  console.log(value);
}

showMessage<"hello">("hello");
showMessage(1);

// typeof {name: "Product 1", price: 100} value position
// typeof {name: "Product 1", price: 100} type position

type OrderStatus = "pending" | "shipping" | "done" | "paid";

const labels: Record<OrderStatus, string> = {
  pending: "Chờ xử lý",
  shipping: "Đang giao",
  done: "Hoàn thành",
  paid: "Đã thanh toán",
};

/*
{
  pending: string,
  shipping: string,
  done: string,
  paid: string
}
 */
