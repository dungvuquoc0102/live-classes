# Day 51: PostgreSQL trên Neon, SQL cơ bản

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
