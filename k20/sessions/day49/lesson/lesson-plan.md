# Buổi 49: Node.js cơ bản và nhập môn Express

## Chạy JavaScript bằng Node.js

### Lý thuyết

Ở buổi 48, lớp đã viết Server Action trong Next.js. Buổi này bắt đầu từ việc gọi Node.js trực tiếp để thấy một chương trình phía server khởi động như thế nào. Node.js là môi trường chạy JavaScript ngoài trình duyệt. Các cú pháp như hàm, object và Promise vẫn dùng được. Node có API riêng như `process`, `node:fs` và `node:http`, còn `window` và `document` thuộc môi trường trình duyệt.

Ví dụ:
express sử dụng 2 thư viện A và B
A lại sử dụng C beta() và D
B sử dụng E và F

### Thực hành

Cài Node.js bản LTS nếu máy chưa có, rồi tạo thư mục `node-basic` và mở terminal tại đó. Chạy `node -v` và `npm -v` để kiểm tra cài đặt. Tạo file và chạy `node hello.cjs`.

```js
// hello.cjs
console.log("Xin chào Node.js!");
console.log(process.cwd());
console.log(typeof document);
```

Terminal in lời chào, thư mục đang đứng và `undefined`. Thử đổi dòng cuối thành `console.log(document)` để quan sát `ReferenceError`, sau đó khôi phục. Nếu terminal báo không tìm thấy lệnh `node`, mở lại terminal sau khi cài và kiểm tra cài đặt trước khi sửa code.

### Áp dụng thực tế

Khi cần nhập dữ liệu mẫu cho dashboard hóa đơn, có thể chạy một script Node ngay từ terminal. Phần chạy file giống demo. Script nhập dữ liệu thực tế cần cấu hình kết nối và xử lý lỗi khi cơ sở dữ liệu từ chối ghi.

## CommonJS, ES Modules và npm

### Lý thuyết

CommonJS dùng `module.exports` để công bố giá trị và `require()` để nạp module. ES Modules dùng `export` và `import`. Hai đuôi `.cjs` và `.mjs` giúp Node nhận biết rõ hai kiểu ngay trong cùng thư mục. Với file `.js`, có thể khai báo `"type": "module"` hoặc `"type": "commonjs"` trong `package.json` để xác định rõ kiểu module. Khi nạp file của mình, dùng đường dẫn như `./math.cjs`. Với package đã cài qua npm, dùng tên package như `moment`. Các module tích hợp như `node:fs` có sẵn trong Node.

### Thực hành

Trong `node-basic`, chạy `npm init -y` và `npm install moment`. Mở `package.json` và kiểm tra `dependencies` có `moment`.

```js
// math.cjs
function add(a, b) {
  return a + b;
}

module.exports = { add };
```

```js
// modules.cjs
const { add } = require("./math.cjs");
const moment = require("moment");

console.log(add(2, 3));
console.log(moment("2026-11-29").format("DD/MM/YYYY"));
```

```js
// math.mjs
export function add(a, b) {
  return a + b;
}
```

```js
// modules.mjs
import { add } from "./math.mjs";
import moment from "moment";

console.log(add(2, 3));
console.log(moment("2026-11-29").format("DD/MM/YYYY"));
```

Chạy `node modules.cjs` rồi `node modules.mjs`. Cả hai in `5` và `29/11/2026`. Bỏ `.mjs` khỏi đường dẫn `./math.mjs` để quan sát lỗi tìm module rồi khôi phục. Cho lớp chỉ ra đâu là file tự viết và đâu là thư viện npm trước khi chạy.

### Áp dụng thực tế

Khi cần định dạng ngày hóa đơn ở nhiều chỗ, tách hàm định dạng thành một module và để các route dùng chung. Với package bên ngoài, giữ `package.json` và lockfile để đồng đội có thể cài lại cùng phiên bản.

## Chạy một file TypeScript với ts-node

### Lý thuyết

`ts-node` cho phép chạy thử file `.ts` từ terminal mà không cần tự sinh file JavaScript trước. `typescript` cung cấp trình biên dịch và bộ kiểm tra kiểu, `ts-node` chạy file, còn `@types/node` cung cấp kiểu cho các API Node. Demo này đặt cấu hình CommonJS rõ ràng để kết quả nhất quán. Phần thực hành server dùng JavaScript.

### Thực hành

Trong `node-basic`, chạy `npm install -D typescript@5 ts-node@10 @types/node`. Tạo hai file sau rồi chạy `npx ts-node hello.ts`.

```json
{
  "compilerOptions": {
    "module": "CommonJS",
    "strict": true,
    "types": ["node"]
  }
}
```

Lưu cấu hình trên thành `tsconfig.json`.

```ts
// hello.ts
const courseName: string = "K20";

console.log(`Xin chào ${courseName} từ TypeScript!`);
```

Kết quả là `Xin chào K20 từ TypeScript!`. Thử thay `"K20"` bằng `20` để quan sát lỗi kiểu, sau đó khôi phục.

### Áp dụng thực tế

Một script tính tổng hóa đơn có thể dùng TypeScript để kiểm tra kiểu số tiền khi chỉnh code. Dữ liệu lấy từ file hoặc request vẫn cần được kiểm tra lúc chạy vì kiểu TypeScript chỉ mô tả dạng dữ liệu mà chương trình kỳ vọng.

## Các module tích hợp của Node.js

### Lý thuyết

Module tích hợp (built-in module) đi kèm Node.js. Có thể nạp trực tiếp bằng `require("node:tên-module")`. Tiền tố `node:` cho biết đây là module của Node.js và không cần chạy `npm install`.

| Module      | Dùng để làm gì                                                             |
| ----------- | -------------------------------------------------------------------------- |
| `node:fs`   | Đọc, ghi và quản lý file, thư mục.                                         |
| `node:url`  | Phân tích URL và lấy các thành phần như đường dẫn, query.                  |
| `node:path` | Ghép, chuẩn hóa và tách đường dẫn file trên hệ điều hành.                  |
| `node:http` | Tạo HTTP server, nhận request và gửi response.                             |
| `node:os`   | Lấy thông tin hệ điều hành và tài nguyên như nền tảng, RAM và thư mục tạm. |

Node.js còn có `node:events` để phát và lắng nghe sự kiện, `node:crypto` cho các thao tác mật mã như tạo UUID ngẫu nhiên, và `node:stream` để xử lý dữ liệu theo từng phần, chẳng hạn khi đọc file lớn.

### Thực hành

Tạo `system-info.cjs` rồi chạy `node system-info.cjs` ngay trong thư mục `node-basic`.

```js
// system-info.cjs
const os = require("node:os");

const freeMemoryGiB = (os.freemem() / 1024 ** 3).toFixed(2);

console.log("Hệ điều hành:", os.platform());
console.log("RAM khả dụng theo hệ điều hành:", freeMemoryGiB, "GiB");
console.log("Thư mục tạm:", os.tmpdir());
```

Kết quả hiện nền tảng như `darwin`, `linux` hoặc `win32`, dung lượng RAM và đường dẫn thư mục tạm. Con số RAM thay đổi theo máy và thời điểm chạy. Sang phần đọc ghi file, lớp sẽ dùng `os.tmpdir()` làm nơi tạo file mẫu.

### Áp dụng thực tế

Khi chẩn đoán một server chạy chậm, kỹ thuật viên có thể đưa thông tin hệ điều hành và RAM vào log nội bộ. Muốn kiểm tra ứng dụng có đang phục vụ bình thường, cần kiểm tra thêm khả năng trả lời HTTP và kết nối đến các dịch vụ mà ứng dụng phụ thuộc.

## Đọc, ghi và quản lý file với node:fs

### Lý thuyết

`node:fs` có API đồng bộ như `readFileSync`, API callback như `readFile` và API Promise trong `node:fs/promises`. Bản đồng bộ giữ luồng JavaScript chờ đến khi thao tác xong. Với callback, đọc lỗi qua đối số đầu tiên. Với Promise, dùng `await` và bắt lỗi tại chỗ gọi. Đọc mà bỏ encoding sẽ được `Buffer` chứa byte. Chỉ định `"utf8"` khi muốn nhận chuỗi văn bản. `writeFile` ghi đè, `appendFile` ghi nối và `unlink` xóa file.

### Thực hành

Tạo `files.cjs` rồi chạy `node files.cjs` trong thư mục `node-basic`. Script dùng `os.tmpdir()` để chọn nơi tạo thư mục tạm và `path.join()` để ghép đường dẫn. Chút nữa lớp sẽ xem kỹ cách ghép đường dẫn.

```js
// files.cjs
const fs = require("node:fs");
const files = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

async function main() {
  const directory = await files.mkdtemp(path.join(os.tmpdir(), "node-demo-"));
  const filename = path.join(directory, "notes.txt");

  await files.writeFile(filename, "Hóa đơn 01\n", "utf8");
  await files.appendFile(filename, "Hóa đơn 02\n", "utf8");

  console.log("Buffer:", Buffer.isBuffer(fs.readFileSync(filename)));
  console.log("Đồng bộ:", fs.readFileSync(filename, "utf8").trim());
  fs.readFile(filename, "utf8", (error, text) => {
    if (error) {
      console.error(error.code);
      return;
    }
    console.log("Callback:", text.trim());
  });

  console.log("Promise:", (await files.readFile(filename, "utf8")).trim());
  console.log("Trong thư mục:", await files.readdir(directory));
}

main().catch((error) => {
  console.error(error.code ?? error.message);
  process.exitCode = 1;
});
```

Ba cách đọc cho cùng hai dòng và phép thử Buffer in `true`. Thứ tự dòng Callback và Promise có thể khác giữa các lần chạy. Sau khi quan sát, thêm `await files.unlink(filename)` và `await files.rmdir(directory)` **ngay sau** dòng ghi nối để thử đọc file đã xóa. Lần chạy đó dừng ở `readFileSync` và in `ENOENT`. Sau đó bỏ hai dòng thử lỗi. Để thực hành dọn file sau đọc, bỏ khối `fs.readFile(...)` rồi đặt hai lệnh dọn ở cuối `main`, sau các thao tác có `await`.

### Áp dụng thực tế

Khi xuất một báo cáo hóa đơn ra file, dùng API bất đồng bộ để server tiếp tục xử lý request khác trong lúc chờ I/O. Khi triển khai, cần quy định nơi lưu báo cáo, quyền tải và thời hạn giữ file trước khi dọn.

## Phân tích URL và xác định đường dẫn file

### Lý thuyết

`URL` tách địa chỉ HTTP thành các trường như `hostname`, `pathname` và `searchParams`. Query nằm sau `?` và có thể lấy theo tên bằng `searchParams.get()`. `node:path` xử lý đường dẫn trên hệ điều hành. `path.join()` ghép các đoạn đường dẫn, còn `path.resolve()` tạo đường dẫn tuyệt đối. Trong CommonJS, `__dirname` trỏ tới thư mục chứa file code. `process.cwd()` trỏ tới thư mục nơi tiến trình được khởi chạy và có thể thay đổi tùy nơi gõ lệnh.

### Thực hành

Lưu file sau trong `node-basic` rồi chạy `node paths.cjs`.

```js
// paths.cjs
const path = require("node:path");
const { URL } = require("node:url");

const url = new URL("/user?keyword=Lan%20Anh&page=2", "http://localhost:3000");
console.log(url.hostname, url.pathname);
console.log(url.searchParams.get("keyword"), url.searchParams.get("page"));

const filename = path.join(__dirname, "data", "users.json");
console.log(filename);
console.log(
  path.dirname(filename),
  path.basename(filename),
  path.extname(filename),
);
console.log(path.resolve("data", "users.json"));
```

Kết quả có `localhost /user`, `Lan Anh 2`, tên file `users.json` và đuôi `.json`. Bỏ `page=2` để thấy `searchParams.get("page")` trả `null`. Sau đó chạy `cd ..` và `node node-basic/paths.cjs`. Đường dẫn ghép từ `__dirname` giữ nguyên, còn đường dẫn `resolve("data", ...)` thay đổi theo thư mục làm việc.

### Áp dụng thực tế

Ở màn hình tìm người dùng, đọc `keyword` và `page` từ URL của request. Nếu chương trình cần đọc file dữ liệu mẫu đi cùng source, ghép đường dẫn từ thư mục module. Với trang thật, cần kiểm tra từ khóa và chuyển `page` sang số hợp lệ trước khi dùng để phân trang.

## Dựng HTTP server bằng Node.js thuần

### Lý thuyết

`http.createServer()` nhận callback cho từng request. `req.method`, `req.url` và `req.headers` cung cấp phương thức, đường dẫn và header gửi lên. Response gồm status code, header và body. Đặt status và header trước khi gọi `res.end()`. Khi trả JSON bằng HTTP thuần, tự gọi `JSON.stringify()` và khai báo `Content-Type`.

### Thực hành

Lưu `http-server.cjs` rồi chạy `node --watch http-server.cjs`. Chế độ watch khởi động lại server khi lưu file. Mở terminal khác để gửi các request thử.

```js
// http-server.cjs
const http = require("node:http");

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost:3000");

  if (req.method === "GET" && url.pathname === "/") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end("<h1>Xin chào K20</h1>");
  }

  if (req.method === "GET" && url.pathname === "/user") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(
      JSON.stringify({
        keyword: url.searchParams.get("keyword"),
        client: req.headers["x-client"] ?? null,
      }),
    );
  }

  res.statusCode = 404;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end("Không tìm thấy đường dẫn");
});

server.listen(3000, "127.0.0.1", () => {
  console.log("http://localhost:3000");
});
```

- `curl -i http://localhost:3000/` trả `200` và HTML.
- `curl -i -H "X-Client: postman" "http://localhost:3000/user?keyword=Lan"` trả `200`, JSON có `keyword` là `"Lan"` và `client` là `"postman"`. Có thể gửi cùng header trong tab Headers của Postman. Tên header HTTP không phân biệt hoa thường, còn các key trong `req.headers` của Node được viết thường.
- `curl -i http://localhost:3000/missing` trả `404`. Nếu request chờ mãi, xem nhánh đang chạy đã kết thúc response chưa. Nếu gặp `EADDRINUSE`, dừng tiến trình đang dùng cổng 3000 hoặc đổi cổng ở cả code và lệnh thử.

### Áp dụng thực tế

Một dashboard có thể lấy danh sách người dùng qua HTTP từ backend. Demo đã dựng đường truyền, chỉ ra vị trí đọc dữ liệu request và trả JSON. Muốn tìm người dùng thực sự, route cần đọc dữ liệu từ nguồn lưu trữ và áp dụng quyền truy cập.
