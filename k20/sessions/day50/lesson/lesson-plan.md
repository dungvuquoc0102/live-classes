# Day 50: Setup server, Routing, Middleware, Request & Response handling, RESTful API design, Error handling trong Express.js

## Setup Express server

### Lý thuyết

Buổi trước lớp đã viết server HTTP thuần bằng `node:http` (phần này và phần URL chỉ giao tự đọc, chưa dạy trên lớp): tự parse URL, tự so khớp `req.method`/`req.url`, tự gọi `res.end()`. Express là một framework chạy trên Node.js, đóng gói lại đúng những việc đó thành API gọn hơn: `app.get()`/`app.post()` để đăng ký route theo method và path, `res.json()`/`res.send()` để trả response mà không cần tự `JSON.stringify()` hay tự set `Content-Type`. Express không thay thế Node, nó vẫn chạy trên `http.createServer()` ở bên trong.

Hiểu nhầm phổ biến: Express không phải một ngôn ngữ hay runtime riêng, nó chỉ là một package npm. Gọi `express()` tạo ra một "app" - đối tượng giữ danh sách route và middleware, còn `app.listen()` mới thực sự mở cổng lắng nghe, giống `server.listen()` đã dùng ở bản thuần.

### Thực hành

Tạo thư mục `express-basic`, mở terminal tại đó, chạy `npm init -y` rồi `npm install express@5`. Tạo `server.js`:

```js
// server.js
const express = require("express");

const app = express();

app.get("/", (req, res) => {
  res.send("<h1>Xin chào K20</h1>");
});

app.listen(3000, "127.0.0.1", () => {
  console.log("http://localhost:3000");
});
```

Chạy `node --watch server.js`. Mở `http://localhost:3000` trên trình duyệt, thấy dòng chữ. Thử `curl -i http://localhost:3000/` để xem response có header `Content-Type: text/html; charset=utf-8` được Express tự đặt, khác với bản thuần phải tự viết `res.setHeader()`. Nếu gặp `EADDRINUSE`, dừng tiến trình đang chiếm cổng 3000 hoặc đổi cổng ở cả code và lệnh thử.

### Áp dụng thực tế

Một backend thật sẽ có hàng chục route cho nhiều màn hình khác nhau (danh sách sản phẩm, chi tiết, đăng nhập...). Viết tất cả bằng `http.createServer()` thuần sẽ phải tự so khớp `url.pathname` bằng tay cho từng route, dễ rối khi số route tăng lên. Phần tiếp theo dùng Express để tổ chức các route đó rõ ràng hơn.

## Routing và Route parameters

### Lý thuyết

Mỗi route là một cặp method + path gắn với một hàm xử lý: `app.get()`, `app.post()`, `app.put()`, `app.delete()` tương ứng bốn HTTP method hay dùng. Path có thể cố định như `/products` hoặc có đoạn động đánh dấu bằng dấu `:`, ví dụ `/products/:id`. Đoạn động này rơi vào `req.params`, luôn là kiểu chuỗi dù URL chỉ chứa chữ số.

Express so khớp route theo đúng thứ tự khai báo trong file, dừng ở route đầu tiên khớp. Vì vậy route cụ thể như `/products/new` phải đặt trước route động `/products/:id`, nếu không `"new"` sẽ bị hiểu là một `id`.

### Thực hành

Sửa `server.js`, thêm route sau trước route `/`:

```js
let products = [
  { id: 1, name: "Bàn phím", price: 590000 },
  { id: 2, name: "Chuột", price: 190000 },
];

app.get("/products", (req, res) => {
  res.json(products);
});

app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  if (!product) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  res.json(product);
});
```

- `curl -i http://localhost:3000/products` trả danh sách 2 sản phẩm.
- `curl -i http://localhost:3000/products/1` trả đúng sản phẩm `id: 1`. Thử `curl -i http://localhost:3000/products/99` để thấy `404` và thông báo lỗi, vì mảng không có `id` đó.
- Hỏi lớp: nếu thêm `app.get("/products/new", ...)` thì phải đặt trước hay sau `app.get("/products/:id", ...)` để không bị route động "ăn" mất? Cho lớp thử đặt sai thứ tự để thấy `"new"` lọt vào `req.params.id`.

### Áp dụng thực tế

Trang danh sách sản phẩm gọi `GET /products`, trang chi tiết gọi `GET /products/42`. Dữ liệu ở đây vẫn là mảng giữ tạm trong RAM: tắt server là mất hết, và nhiều request cùng sửa mảng sẽ đụng nhau. Phần dùng cơ sở dữ liệu thật ở module sau mới xử lý việc lưu bền và tránh xung đột.

## Middleware

### Lý thuyết

Middleware là một hàm `(req, res, next)` chạy trước khi request đến route xử lý. Gọi `next()` để chuyển sang middleware hoặc route kế tiếp; không gọi `next()` và không tự gửi response thì request bị treo mãi. Có hai cách đăng ký: `app.use()` chạy cho mọi request (hoặc mọi request khớp một tiền tố path nếu truyền path), còn khai báo ngay trong tham số của `app.get()` thì chỉ chạy cho đúng route đó.

Thứ tự `app.use()` trong file quyết định thứ tự chạy. Express có middleware dựng sẵn: `express.json()` đọc body dạng `application/json` vào `req.body`, `express.urlencoded()` đọc body dạng form HTML `application/x-www-form-urlencoded`. Phải đăng ký các middleware này trước route cần dùng `req.body`.

### Thực hành

Thêm vào đầu `server.js`, ngay sau `const app = express();`:

```js
app.use(express.json());

app.use((req, res, next) => {
  console.log(req.method, req.originalUrl);
  next();
});
```

Chạy lại `curl -i http://localhost:3000/products`, terminal chạy server in ra `GET /products` trước khi trả response. Thử xóa dòng `next();` để thấy request treo (curl không bao giờ nhận được response, phải bấm Ctrl+C), sau đó khôi phục lại `next();`.

- `curl -i -X POST http://localhost:3000/products -H "Content-Type: application/json" -d '{"name":"Tai nghe"}'` tạm thời chỉ cho `404` vì chưa có route `POST /products` (sẽ thêm ở phần sau), nhưng terminal vẫn in log `POST /products` - chứng tỏ middleware đã chạy trước khi Express tìm route.

### Áp dụng thực tế

Middleware ghi log như trên thường dùng để theo dõi server đang nhận request gì, hữu ích khi debug trên môi trường thật. Một ứng dụng thật còn dùng middleware để kiểm tra đăng nhập (chặn request chưa có token hợp lệ) trước khi chạy vào route; phần đó cần cơ chế xác thực thật, chưa làm trong buổi này.

## Request & Response handling

### Lý thuyết

Phía nhận dữ liệu: `req.params` lấy đoạn động trên path, `req.query` đọc query string sau `?`, `req.body` đọc dữ liệu POST/PUT đã được middleware parse, `req.get("Tên-Header")` đọc một header cụ thể. Phía trả dữ liệu: `res.json()` trả JSON và tự set `Content-Type`, `res.status()` chọn HTTP status code, `res.set()` đặt header tùy ý. Gọi `res.status(400).json(...)` để vừa chọn mã lỗi vừa trả nội dung giải thích trong một dòng.

Mã trạng thái không phải để trang trí: `200` nghĩa là thành công, `400` nghĩa là chính request gửi lên sai (thiếu hoặc sai kiểu dữ liệu), `404` nghĩa là không tìm thấy tài nguyên. Client (frontend, Postman, script khác) dựa vào đúng mã này để biết nên hiển thị gì, không chỉ dựa vào nội dung body.

### Thực hành

Thêm route tạo sản phẩm, đặt trước route `app.get("/products/:id", ...)` hoặc sau đều được vì method khác nhau (`POST` so với `GET`):

```js
let nextId = 3;

app.post("/products", (req, res) => {
  const { name, price } = req.body ?? {};
  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ message: "Thiếu tên sản phẩm" });
  }
  if (typeof price !== "number" || price < 0) {
    return res.status(400).json({ message: "Giá không hợp lệ" });
  }
  const product = { id: nextId++, name: name.trim(), price };
  products.push(product);
  res.status(201).json(product);
});
```

- `curl -i -X POST http://localhost:3000/products -H "Content-Type: application/json" -d '{"name":"Tai nghe","price":350000}'` trả `201` và sản phẩm vừa tạo kèm `id: 3`.
- `curl -i -X POST http://localhost:3000/products -H "Content-Type: application/json" -d '{"name":""}'` trả `400` vì thiếu tên. Thử bỏ hẳn header `Content-Type: application/json` để thấy `req.body` là `undefined`, giải thích vì sao code dùng `req.body ?? {}` để tránh lỗi khi đọc `name` từ `undefined`.
- Trong Postman, gửi cùng request ở tab Body → raw → JSON, so sánh với cách gửi bằng `curl -d`.

### Áp dụng thực tế

Màn hình "Thêm sản phẩm" gửi `POST /products` kèm tên và giá nhập từ form. Validate ở đây mới kiểm tra kiểu dữ liệu cơ bản; sản phẩm thật còn cần kiểm tra trùng tên, giới hạn độ dài, và validate kỹ hơn bằng thư viện như Zod (sẽ học ở module sau) thay vì viết tay từng điều kiện `if`.

## RESTful API design

### Lý thuyết

RESTful API là một cách quy ước đặt tên route và chọn method cho các thao tác CRUD (Create, Read, Update, Delete) trên một loại dữ liệu gọi là "resource". Quy ước: dùng danh từ số nhiều cho resource (`/products` không phải `/getProducts`), dùng đúng HTTP method cho đúng hành động thay vì nhồi hết vào GET:

| Hành động           | Method   | Path            | Status thành công |
| ------------------- | -------- | --------------- | ----------------- |
| Lấy danh sách       | `GET`    | `/products`     | `200`             |
| Lấy một bản ghi     | `GET`    | `/products/:id` | `200`             |
| Tạo mới             | `POST`   | `/products`     | `201`             |
| Sửa toàn bộ bản ghi | `PUT`    | `/products/:id` | `200`             |
| Xóa                 | `DELETE` | `/products/:id` | `204`             |

`204 No Content` nghĩa là xóa thành công nhưng không có nội dung gì để trả về, nên gọi `res.status(204).end()` thay vì `res.json()`. Route `PUT` sửa toàn bộ bản ghi nên vẫn cần validate đầy đủ các trường như khi tạo mới, không chỉ sửa trường nào được gửi lên.

### Thực hành

Thêm hai route còn thiếu để hoàn chỉnh CRUD của `/products`:

```js
app.put("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  if (!product) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  const { name, price } = req.body ?? {};
  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ message: "Thiếu tên sản phẩm" });
  }
  if (typeof price !== "number" || price < 0) {
    return res.status(400).json({ message: "Giá không hợp lệ" });
  }
  product.name = name.trim();
  product.price = price;
  res.json(product);
});

app.delete("/products/:id", (req, res) => {
  const index = products.findIndex((p) => p.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  products.splice(index, 1);
  res.status(204).end();
});
```

- `curl -i -X PUT http://localhost:3000/products/1 -H "Content-Type: application/json" -d '{"name":"Bàn phím cơ","price":790000}'` trả `200` và sản phẩm đã sửa.
- `curl -i -X DELETE http://localhost:3000/products/2` trả `204`, không có body. Gọi lại `curl -i http://localhost:3000/products/2` để xác nhận sản phẩm đã mất, trả `404`.
- Cho lớp liệt lại đủ 5 route vừa có (`GET /products`, `GET /products/:id`, `POST /products`, `PUT /products/:id`, `DELETE /products/:id`) và map đúng method với hành động trước khi sang phần error handling.

### Áp dụng thực tế

Đây là bộ CRUD đầy đủ cho một resource, đúng hình dạng mà frontend (hoặc app di động) sẽ gọi để quản lý sản phẩm. Dữ liệu vẫn là mảng trong RAM nên mất khi restart server; module Database ngay sau sẽ thay mảng này bằng bảng thật trong cơ sở dữ liệu, giữ nguyên hình dạng route và cách validate đã viết ở đây.

## Error handling

### Lý thuyết

Express nhận diện middleware xử lý lỗi qua đúng 4 tham số: `(err, req, res, next)`, và luôn đặt nó cuối cùng trong file, sau mọi route. Khi một route gọi `next(err)` hoặc ném lỗi, Express nhảy thẳng tới middleware lỗi gần nhất, bỏ qua các route còn lại. Riêng route có hàm `async`, Express 5 (bản đang dùng trong buổi này) tự bắt `Promise` bị reject và tự chuyển vào middleware lỗi, không cần tự viết `try/catch` để gọi `next(err)` như các bản Express cũ hơn.

Cần tách hai loại middleware ở cuối file: một middleware không có `err` để bắt request khớp method+path nhưng chưa có route nào xử lý (trả `404`), và một middleware 4 tham số để bắt lỗi thật sự xảy ra trong lúc xử lý (trả `500`). Không trả chi tiết lỗi kỹ thuật (stack trace) ra ngoài cho client, chỉ log ở server để debug.

### Thực hành

Thêm vào cuối `server.js`, sau tất cả các route đã viết:

```js
// Demo lỗi bất ngờ trong route async
app.get("/boom", async (req, res) => {
  throw new Error("Lỗi giả lập để kiểm tra error handling");
});

app.use((req, res) => {
  res.status(404).json({ message: "Không tìm thấy đường dẫn" });
});

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ message: "Lỗi server" });
});
```

- `curl -i http://localhost:3000/boom` trả `500` và `{"message":"Lỗi server"}`, dù route không tự viết `try/catch`. Terminal chạy server in ra dòng lỗi gốc `Lỗi giả lập để kiểm tra error handling` - đây là nơi debug thật, còn client chỉ nhận thông báo chung.
- `curl -i http://localhost:3000/khong-ton-tai` trả `404` từ middleware bắt route không khớp, khác với `404` ở `GET /products/:id` khi không tìm thấy bản ghi (lỗi dữ liệu) - phân biệt rõ hai loại 404 này cho lớp.
- Thử đặt hai middleware `app.use()` ở trên lên trước một route CRUD bất kỳ để thấy route đó không còn chạy được (bị middleware 404 chặn trước), rồi khôi phục lại đúng vị trí cuối file.

### Áp dụng thực tế

Một backend thật luôn cần một middleware lỗi tập trung như trên để mọi lỗi bất ngờ (kết nối database rớt, dữ liệu sai dạng không lường trước) đều trả về client đúng một hình dạng JSON nhất quán, thay vì mỗi route tự xử lý rời rạc hoặc để lộ lỗi kỹ thuật. Ở sản phẩm thật, middleware lỗi còn cần ghi log ra hệ thống log tập trung (không chỉ `console.error`) để phát hiện sự cố mà không phải đợi người dùng báo.

Routing của React

Chọn 1 trang từ danh sách trang giao diện có sẵn

Routing của Next

- File page.tsx Chọn 1 trang từ danh sách các trang giao diện
- File route.tsx Tạo ra API để phục vụ

Routing của Express

- Instance app Tạo ra API để phục vụ
