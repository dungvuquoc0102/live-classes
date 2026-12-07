# Day 51: PostgreSQL trên Neon, SQL cơ bản và Drizzle ORM

DB và DBMS
Database và Database Management System

## Cơ sở dữ liệu quan hệ và PostgreSQL

### Lý thuyết

Buổi trước dữ liệu `products` nằm trong một mảng ở RAM: tắt server là mất, và chạy hai server thì mỗi server một mảng riêng. Cơ sở dữ liệu (database) là chương trình riêng, chuyên lưu dữ liệu bền trên đĩa, cho nhiều server cùng đọc ghi và tự lo việc tránh xung đột khi nhiều request sửa cùng lúc.

PostgreSQL là cơ sở dữ liệu quan hệ: dữ liệu nằm trong các **bảng** (table), mỗi bảng có các **cột** (column) với kiểu dữ liệu cố định, mỗi **dòng** (row) là một bản ghi. Ta nói chuyện với nó bằng ngôn ngữ SQL. Express không tự nói SQL; nó gửi câu SQL qua mạng cho PostgreSQL (một server khác, có địa chỉ và cổng riêng) rồi nhận kết quả về.

Điểm dễ hiểu sai: database không nằm trong project Node. Project chỉ giữ **chuỗi kết nối** (connection string) để biết đường tới database. Chuỗi này chứa mật khẩu nên không commit lên Git.

### Thực hành

Chưa cần code. Vẽ lên bảng so sánh:

| Mảng trong RAM (buổi 50) | PostgreSQL                 |
| ------------------------ | -------------------------- |
| `products.push(...)`     | `INSERT INTO products ...` |
| `products.find(...)`     | `SELECT ... WHERE ...`     |
| Mất khi restart          | Còn nguyên khi restart     |
| Một server dùng          | Nhiều server dùng chung    |

Hỏi lớp: nếu server Express chạy 2 bản cùng lúc, request `POST /products` vào bản 1 thì request `GET /products` vào bản 2 có thấy sản phẩm đó không? (Với mảng RAM: không. Với database dùng chung: có.)

### Áp dụng thực tế

Một shop online cần đơn hàng tồn tại sau khi server khởi động lại hoặc triển khai bản mới. Database là nơi giữ phần "trạng thái" đó, còn server Express chỉ là lớp xử lý có thể tắt bật tùy ý. Buổi này mới làm một bảng `products`; bảng liên kết (đơn hàng thuộc người dùng) học ở buổi sau.

## Neon: tạo PostgreSQL trên cloud

### Lý thuyết

Neon là dịch vụ cho thuê PostgreSQL trên cloud, có gói miễn phí. Dùng Neon thay vì cài PostgreSQL vào máy giúp cả lớp có cùng môi trường, không phải cài đặt, và sau này deploy lên Internet vẫn dùng đúng database ấy (module Deploy).

Cấu trúc trên Neon: một **project** chứa một database mặc định (thường tên `neondb`) và một role (user). Connection string có dạng:

```text
postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
```

`sslmode=require` nghĩa là kết nối được mã hóa, bắt buộc với database trên Internet. Neon có hai loại host: host thường và host có `-pooler` (qua bộ gom kết nối). Cả hai đều dùng được với driver `pg` trong buổi này.

### Thực hành

1. Vào https://neon.com, đăng ký (đăng nhập bằng GitHub hoặc Google), tạo project mới, đặt tên `k20-shop`.
2. Ở trang project bấm **Connect**, copy connection string.
3. Mở **SQL Editor** trên Neon, chạy thử `SELECT now();` để thấy database trả về giờ hiện tại.
4. Trong thư mục demo `lesson/demos/neon-products/`:

```bash
npm install
cp .env.example .env
```

Dán connection string vào `.env`:

```text
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
```

`.gitignore` của demo đã có `.env`; kiểm tra bằng `git status` hoặc đọc file trước khi commit bất cứ thứ gì. Giải thích cho lớp: `.env.example` là bản mẫu không chứa mật khẩu thật, được phép commit.

Giao diện Neon thay đổi theo thời gian; nếu tên nút khác, tìm mục có chữ "Connection string".

### Áp dụng thực tế

Nhóm làm dự án cuối module có thể tạo một project Neon chung, mỗi người một branch hoặc mỗi người một project riêng để thử nghiệm. Ví dụ hiện tại dùng một database dành cho học tập: không để dữ liệu thật của người dùng vào đó, và nếu lỡ lộ connection string phải đổi mật khẩu role trên Neon.

## SQL cơ bản: tạo bảng và CRUD

### Lý thuyết

SQL chia thành hai nhóm việc chính. Nhóm định nghĩa cấu trúc: `CREATE TABLE`, `DROP TABLE`. Nhóm thao tác dữ liệu: `INSERT` (thêm), `SELECT` (đọc), `UPDATE` (sửa), `DELETE` (xóa); bốn lệnh này tương ứng bốn chữ của CRUD đã dùng ở REST.

Khi tạo bảng phải chọn kiểu và ràng buộc cho cột: `SERIAL PRIMARY KEY` là số nguyên tự tăng, định danh duy nhất của dòng; `NOT NULL` không cho để trống; `CHECK (price >= 0)` chặn giá âm ngay ở database; `DEFAULT now()` tự điền thời điểm tạo. Ràng buộc ở database là lớp bảo vệ cuối: dù code Express quên validate thì dữ liệu sai vẫn bị từ chối.

Điểm dễ sai: `UPDATE` và `DELETE` không có `WHERE` sẽ tác động **toàn bộ bảng**. `RETURNING *` (đặc trưng của PostgreSQL) cho lệnh ghi trả luôn dòng vừa thay đổi, đỡ phải `SELECT` lại.

### Thực hành

Trong SQL Editor của Neon, chạy nội dung file `src/setup.sql` của demo:

```sql
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  price      INTEGER NOT NULL CHECK (price >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO products (name, price) VALUES
  ('Bàn phím', 590000),
  ('Chuột', 190000);
```

Rồi thử lần lượt, mỗi lệnh chạy riêng và quan sát kết quả:

```sql
SELECT * FROM products;
SELECT name, price FROM products WHERE price > 200000 ORDER BY price DESC;
SELECT * FROM products WHERE name ILIKE '%chu%';
SELECT * FROM products ORDER BY id LIMIT 1;

INSERT INTO products (name, price) VALUES ('Tai nghe', 350000) RETURNING *;
UPDATE products SET price = 300000 WHERE id = 3 RETURNING *;
DELETE FROM products WHERE id = 3 RETURNING *;

-- Thử lỗi: database từ chối giá âm
INSERT INTO products (name, price) VALUES ('Lỗi', -1);
```

Kết quả mong đợi: lệnh cuối báo lỗi vi phạm ràng buộc `CHECK`. Cho lớp phát hiện vì sao `UPDATE products SET price = 0;` (không `WHERE`) nguy hiểm, nhưng chỉ chạy thử sau khi cả lớp đã dự đoán đúng kết quả.

Lưu ý: `DROP TABLE` ở đầu file xóa bảng cũ nếu có; chỉ dùng trong database học tập này.

### Áp dụng thực tế

Màn hình danh sách sản phẩm có ô tìm kiếm và sắp xếp theo giá chính là `WHERE ... ILIKE` cộng `ORDER BY`; nút "Xem thêm" là `LIMIT`. Muốn dùng thật còn cần phân trang đầy đủ (`OFFSET`), chỉ mục (index) cho bảng lớn, và bảng liên quan như danh mục; các phần này thuộc buổi sau về quan hệ và truy vấn nâng cao.

## Kết nối Node.js với PostgreSQL bằng `pg`

### Lý thuyết

`pg` (node-postgres) là driver: thư viện biết nói giao thức PostgreSQL để Node gửi SQL và nhận kết quả. `new pg.Pool({ connectionString })` tạo một **pool** (bể kết nối): mở sẵn vài kết nối tái sử dụng thay vì mở kết nối mới cho từng request, vì mở kết nối là việc chậm.

`pool.query(sql, values)` trả về một Promise (dùng `await`), kết quả có `rows` (mảng object, mỗi object là một dòng) và `rowCount` (số dòng bị tác động hoặc trả về). Dữ liệu từ người dùng **không bao giờ** được nối chuỗi vào SQL. Dùng chỗ trống `$1`, `$2` và truyền giá trị ở tham số thứ hai; driver gửi SQL và giá trị tách riêng nên người dùng không thể chèn thêm lệnh. Tấn công chèn lệnh gọi là SQL injection.

### Thực hành

File `src/db.js`:

```js
import pg from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("Thiếu DATABASE_URL trong file .env");
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
```

Nạp bảng và dữ liệu mẫu lên Neon bằng script của demo, sau đó thử truy vấn:

```bash
npm run db:setup
node --env-file=.env -e "import('./src/db.js').then(async ({pool}) => { const r = await pool.query('SELECT * FROM products WHERE id = \$1', [1]); console.log(r.rows, r.rowCount); await pool.end(); })"
```

Kết quả mong đợi: in ra mảng một sản phẩm `Bàn phím` và `rowCount` bằng 1. Đổi `1` thành `999` để thấy `rows` rỗng, `rowCount` bằng 0: đó là cơ sở để trả `404`.

Cho lớp so sánh hai cách viết với đầu vào `' OR 1=1 --`:

```js
// SAI: nối chuỗi, đầu vào độc hại thành một phần của câu lệnh
pool.query(`SELECT * FROM products WHERE name = '${name}'`);
// ĐÚNG: tham số hóa, đầu vào luôn chỉ là một giá trị
pool.query("SELECT * FROM products WHERE name = $1", [name]);
```

Chỉ minh họa cách SAI bằng lời hoặc ghi lên bảng, không chạy trên database dùng chung.

### Áp dụng thực tế

Mọi backend dùng database đều có một file tạo pool dùng chung như `db.js`, rồi các route import vào. Trong ví dụ, chuỗi kết nối lấy từ biến môi trường nạp bằng `node --env-file=.env`, đúng cách sản phẩm thật cấu hình trên server deploy. Giới hạn: demo chưa xử lý mất kết nối, chưa đặt giới hạn số kết nối cho pool, và chưa có migration quản lý thay đổi cấu trúc bảng (phần Drizzle bên dưới giải quyết ý cuối).

## Nối Express với PostgreSQL

### Lý thuyết

Các route CRUD của buổi 50 giữ nguyên hình dạng (method, path, status code, validate); chỉ thay phần thân: thay thao tác trên mảng bằng câu SQL tương ứng.

| Route                  | SQL                                    |
| ---------------------- | -------------------------------------- |
| `GET /products`        | `SELECT * FROM products ORDER BY id`   |
| `GET /products/:id`    | `SELECT ... WHERE id = $1`             |
| `POST /products`       | `INSERT ... RETURNING *`               |
| `PUT /products/:id`    | `UPDATE ... WHERE id = $3 RETURNING *` |
| `DELETE /products/:id` | `DELETE ... WHERE id = $1`             |

Express 5 tự chuyển lỗi của hàm `async` vào middleware lỗi (đã học buổi 50), nên lỗi database tự rơi vào handler `500` mà không cần `try/catch` ở từng route. Tìm không thấy bản ghi không phải lỗi của database: nó là `rowCount === 0`, route tự quyết định trả `404`.

Hiểu nhầm: `req.params.id` luôn là chuỗi. Nếu gửi `"abc"` vào cột số nguyên, PostgreSQL báo lỗi cú pháp và route trả `500` trong khi đúng ra là lỗi của request (`400`). Vì vậy kiểm tra id trước khi chạm vào database.

### Thực hành

Mở `src/server.js` của demo, giảng các đoạn chính:

```js
app.get("/products/:id", async (req, res) => {
  const result = await pool.query("SELECT * FROM products WHERE id = $1", [
    req.params.id,
  ]);
  if (result.rowCount === 0) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  res.json(result.rows[0]);
});

app.post("/products", async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });
  const { name, price } = req.body;
  const result = await pool.query(
    "INSERT INTO products (name, price) VALUES ($1, $2) RETURNING *",
    [name.trim(), price],
  );
  res.status(201).json(result.rows[0]);
});

// Chặn id không phải số nguyên trước khi chạm vào database
app.param("id", (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: "id phải là số nguyên" });
  }
  next();
});
```

Chạy `npm run dev`, rồi thử:

```bash
curl -i http://localhost:8080/products
curl -i "http://localhost:8080/products?name=chu"
curl -i http://localhost:8080/products/99        # 404
curl -i http://localhost:8080/products/abc       # 400
curl -i -X POST http://localhost:8080/products -H "Content-Type: application/json" -d '{"name":"Tai nghe","price":350000}'   # 201
curl -i -X PUT http://localhost:8080/products/1 -H "Content-Type: application/json" -d '{"name":"Bàn phím cơ","price":790000}'
curl -i -X DELETE http://localhost:8080/products/2   # 204
```

Bước then chốt: tắt server (Ctrl+C), bật lại bằng `npm run dev`, gọi `GET /products`. Dữ liệu vừa thêm vẫn còn, khác hẳn mảng RAM. Mở bảng trong Neon (mục Tables hoặc SQL Editor) để thấy đúng dòng đó.

### Áp dụng thực tế

Đây là backend đủ dùng cho màn hình quản lý sản phẩm: frontend gọi các route, dữ liệu nằm trong PostgreSQL. Muốn dùng thật còn thiếu: đăng nhập và phân quyền (ai được thêm/sửa/xóa), validate kỹ hơn bằng Zod, phân trang, và ghi log lỗi ra nơi tập trung. Lưu ý demo kiểm tra kết nối bằng cách chạy thật trên Neon của từng bạn; không dùng chung một database cho cả lớp để tránh ghi đè dữ liệu của nhau.

## Drizzle ORM: schema và migration

### Lý thuyết

Viết SQL thuần có ba điểm khó chịu khi dự án lớn dần: câu SQL là chuỗi nên gõ sai tên cột chỉ biết khi chạy; kết quả trả về không có kiểu rõ ràng; và thay đổi cấu trúc bảng làm bằng tay trên SQL Editor, không có lịch sử, mỗi máy mỗi khác. ORM (Object-Relational Mapping) là lớp nằm giữa code và database để giải quyết các việc này. Drizzle là một ORM cho TypeScript/JavaScript có triết lý "gần SQL": cú pháp truy vấn bám sát SQL (`select`, `from`, `where`), nên học SQL xong dùng Drizzle rất nhanh.

Ba thành phần cần phân biệt:

- **Schema**: file code mô tả bảng và cột (`pgTable`). Đây là nguồn sự thật về cấu trúc database.
- **`drizzle-orm`**: thư viện dùng trong ứng dụng để truy vấn.
- **`drizzle-kit`**: công cụ dòng lệnh để đồng bộ schema lên database, chỉ cần khi phát triển.

Hai cách đồng bộ: `drizzle-kit push` áp thẳng schema lên database, nhanh, hợp khi học và thử nghiệm. `drizzle-kit generate` rồi `drizzle-kit migrate` sinh file SQL migration lưu trong thư mục `drizzle/` để commit vào Git, rồi áp lên database; đây là cách dùng cho sản phẩm thật vì có lịch sử thay đổi. Lưu ý: tên cột trong code (`createdAt`) có thể khác tên cột trong database (`created_at`); tên trong database khai báo ở tham số của hàm kiểu cột.

### Thực hành

Demo đã cài sẵn `drizzle-orm` và `drizzle-kit`. Nếu làm từ đầu: `npm install drizzle-orm` và `npm install -D drizzle-kit`. Hai file chính:

```js
// drizzle.config.js
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.js",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL },
});
```

```js
// src/schema.js
import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
```

Chạy:

```bash
npm run db:push
```

(script này chạy `drizzle-kit push` có nạp `.env`). Kết quả mong đợi: báo `Changes applied`.

Thực hành thay đổi cấu trúc: thêm cột vào schema, ví dụ `stock: integer("stock").notNull().default(0)`, chạy lại `push` rồi kiểm tra bảng trong Neon thấy cột mới. Sau đó cho lớp xem cách làm bằng migration:

```bash
npx drizzle-kit generate --name them-stock
npx drizzle-kit migrate
```

Mở file `drizzle/0000_*.sql` vừa sinh, đọc cùng lớp: đó chính là câu `CREATE TABLE` mà bên trên ta viết tay. Thư mục `drizzle/` được commit vào Git, `push` thì không để lại dấu vết.

Hai lệnh `push` và `migrate` đều chỉ nên chạy trên database học tập; `push` có thể xóa cột hoặc dữ liệu nếu schema bị bỏ cột, nên đọc kỹ cảnh báo trước khi đồng ý.

### Áp dụng thực tế

Trong nhóm 5 người, một bạn thêm cột `stock` thì cả nhóm cần biết và áp đúng thay đổi ấy lên database của mình. Với migration, bạn đó commit file `drizzle/000X_*.sql`, mọi người pull rồi chạy `migrate`. Sản phẩm thật chạy `migrate` trong bước deploy. Giới hạn của demo: mới có một bảng, chưa có khóa ngoại giữa các bảng (học ở buổi sau) và chưa có chiến lược quay lui khi migration hỏng.

## Truy vấn bằng Drizzle trong Express

### Lý thuyết

Với Drizzle, thay vì viết chuỗi SQL ta ghép các hàm: `db.select().from(products).where(eq(products.id, 1))`. Tên cột là thuộc tính của object `products` nên gõ sai tên sẽ được editor báo ngay. Các hàm điều kiện nhập từ `drizzle-orm`: `eq` (bằng), `ilike` (tìm không phân biệt hoa thường), `asc`/`desc` (sắp xếp). Các thao tác ghi dùng `insert().values()`, `update().set().where()`, `delete().where()`, và `.returning()` giống `RETURNING *` của SQL.

Điều cần nhớ: các câu lệnh trên luôn trả về **mảng** dòng, kể cả khi chỉ có một dòng, nên hay viết `const [product] = await ...` để lấy phần tử đầu (sẽ là `undefined` nếu không có dòng nào, dùng để trả `404`). Drizzle vẫn tham số hóa giá trị bên dưới nên không bị SQL injection khi truyền dữ liệu qua `eq`, `ilike`, `values`. Mối quan hệ với `pg`: `drizzle(process.env.DATABASE_URL)` tạo sẵn pool `pg` bên trong; Drizzle không thay driver mà đứng trên nó.

### Thực hành

Thử truy vấn rời trước bằng `src/drizzle-query.js` (chèn, đọc, tìm, sửa, xóa rồi in kết quả):

```bash
node --env-file=.env src/drizzle-query.js
```

Kết quả mong đợi: in lần lượt `insert`, `select all`, `search`, `update`, `delete`, mỗi bước là một mảng dòng; tên thuộc tính là `createdAt` (đúng như schema), không phải `created_at`.

Rồi chạy server dùng Drizzle (cùng cổng 8080, tắt server `pg` trước):

```bash
npm run dev:drizzle
```

Đoạn code cần giảng, so sánh trực tiếp với bản `pg`:

```js
app.get("/products", async (req, res) => {
  const { name } = req.query;
  const rows = await db
    .select()
    .from(products)
    .where(name ? ilike(products.name, `%${name}%`) : undefined)
    .orderBy(asc(products.id));
  res.json(rows);
});

app.put("/products/:id", async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });
  const [product] = await db
    .update(products)
    .set({ name: req.body.name.trim(), price: req.body.price })
    .where(eq(products.id, Number(req.params.id)))
    .returning();
  if (!product)
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  res.json(product);
});
```

Chạy lại đúng bộ `curl` của phần trước; mọi status code và nội dung giữ nguyên, chỉ khác tên trường thời gian: `createdAt` thay cho `created_at`. Chú ý `.where(undefined)` nghĩa là không điều kiện: cách ngắn gọn để bật tắt bộ lọc tìm kiếm.

Câu hỏi cho lớp: hai bản server (`pg` và Drizzle) khác nhau ở đâu? Gợi ý: phần Express, validate, status code giống hệt; chỉ thay chuỗi SQL bằng lời gọi hàm.

### Áp dụng thực tế

Frontend gọi `GET /products` không cần biết backend dùng `pg` hay Drizzle: hình dạng route không đổi. Đây là lý do thiết kế REST ở buổi 50 có giá trị: đổi cách lưu dữ liệu mà không ảnh hưởng nơi gọi. Khi dự án có nhiều bảng, schema Drizzle cũng cho kiểu dữ liệu cho TypeScript (module TypeScript đã học), nên ứng dụng thật thường chuyển demo này sang `.ts`. Demo hiện viết bằng JavaScript để khớp với server buổi 50, chưa có kiểu, chưa có quan hệ giữa các bảng và chưa có phân trang.

[user1, user2]
[
{
"name": "Grace Hopper",
"occupations": [
"Computer Scientist",
"Mathematician",
"Professor"
],
"location": {
"city": "Arlington",
"state": "Virginia",
"zip": "22202"
}
},
{
"age": 85,
"email": "example@gmail.com"
}
]
