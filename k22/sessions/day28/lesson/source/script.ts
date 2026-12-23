// // // let a = "10";

// // // console.log(a.toFixed(2));

// // // function sum(a: number, b: number) {
// // //   return a + b;
// // // }

// // // console.log(sum(10, "5"));
// // // string, number, boolean, null, undefined, bigint, symbol
// // // let a: number = 10;
// // // let b: string = "hello";
// // // let c: boolean = true;
// // // let d: null = null;
// // // let e: undefined = undefined;
// // // let f: bigint = 10n;
// // // let g: symbol = Symbol("value");

// // // let h: Number = new Number(10);
// // // console.log(a);

// // // let a: 10 = 10;
// // // a = 11;

// // // let b: "Hello" = "Hello";
// // // b = "hi";

// // // const a = 10;

// // // let b = "10";

// // // console.log(b.toFixed(2));

// // // TS -> tsc -> JS
// // // Tailwind CSS -> tailwind -> CSS

// // // let user: {
// // //   readonly name: string;
// // //   age?: number;
// // //   address: {
// // //     street: string;
// // //     city: string;
// // //   };
// // // } = {
// // //   name: "Nguyễn Văn A",
// // //   age: 30,
// // //   address: {
// // //     street: "Phố A",
// // //     city: "Hà Nội",
// // //   },
// // // };

// // // console.log(user.name);

// // // user.name = "Nguyễn Văn B";

// // // console.log(user.name);

// // // function showValue(value: { name: string; age: number }) {
// // //   return value;
// // // }

// // // // showValue({ name: "Nguyễn Văn A", age: 30, address: "Phố A" });
// // // let user = { name: "Nguyễn Văn A", age: 30, address: "Phố A" };
// // // showValue(user);

// // // const points: number[] = [1, 2, 3, 4, 5];
// // // const points: Array<number> = [1, 2, 3, 4, 5];
// // // const points: (number | string)[] = [1, "2", 3];

// // const user: readonly [
// //   name: string,
// //   age?: number,
// //   address?: { street: string; city: string },
// // ] = ["Nguyễn Văn A", 30, { street: "Phố A", city: "Hà Nội" }];

// // // user.name = "Nguyễn Văn B";
// // user.push("example@gmail.com");

// // // const points: readonly number[] = [1, 2, 3];

// // // console.log(points[0]);
// // // points[0] = 2;

// // // function sum(a: number = 10, b?: number) {
// // //   // return a + b;
// // // }

// // // function sum(a: number, ...rest: number[]) {
// // //   console.log(a);
// // //   // return undefined;
// // // }

// // function sum(a: number, b: number): never {
// //   // throw new Error("Xảy ra lỗi!");
// //   while (true) {}
// // }

// // async function fetchProducts(): Promise<string> {
// //   // return new Promise((resolve, reject) => {
// //   //   resolve([
// //   //     {
// //   //       title: "Product 1",
// //   //       price: 100,
// //   //     },
// //   //   ]);
// //   // });

// //   return "Hello";
// // }

// // let func1: (a: number, b: number) => number;

// // // func1 = function sum(a: number, b: number) {
// // //   return a + b;
// // // };

// // func1 = function sum(a: number, b: number, c: number) {
// //   console.log(c);

// //   return a;
// // };

// // func1(1, 2);

// // const points = [1, 2, 3, 4, 5];

// // points.forEach((point) => {
// //   console.log(point);
// // });

// // // let a: string | number | boolean | { name: string } = 10;
// // let a: { name: string } & { age: number };

// // a = { name: "Nguyễn Văn A", age: 30 };

// interface User {
//   name: string;
//   age: number;
// }

// interface User {
//   address: string;
// }

// interface Employee extends User {
//   salary: number;
// }

// const user: User = {
//   name: "Nguyễn Văn A",
//   age: 30,
//   address: "Phố A",
// };

// const employee: Employee = {
//   name: "Nguyễn Văn A",
//   age: 30,
//   address: "Phố A",
//   salary: 3000,
// };

type stringOrNumber = string | number;
type stringAndNumber = string & number;

type User = {
  name: string;
  age: number;
};

type User2 = User & {
  address: string;
};

type Employee = User2 & {
  salary: number;
};

const user: User2 = {
  name: "Nguyễn Văn A",
  age: 30,
  address: "Phố A",
};

let a: any = 10;
a = "10";
a = [1, 2, 3];
