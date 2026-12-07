import express from "express";
import { pool } from "./db.js";

const app = express();
app.use(express.json());

app.get("/products", async (req, res) => {
  const { name } = req.query;
  if (name) {
    const result = await pool.query(
      "SELECT * FROM products WHERE name ILIKE $1 ORDER BY id",
      [`%${name}%`],
    );
    return res.json(result.rows);
  }
  const result = await pool.query("SELECT * FROM products ORDER BY id");
  res.json(result.rows);
});

app.get("/products/:id", async (req, res) => {
  const result = await pool.query("SELECT * FROM products WHERE id = $1", [
    req.params.id,
  ]);
  if (result.rowCount === 0) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  res.json(result.rows[0]);
});

// Chặn id không phải số nguyên trước khi chạm vào database
app.param("id", (req, res, next, id) => {
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ message: "id phải là số nguyên" });
  }
  next();
});

function validate(body) {
  const { name, price } = body ?? {};
  if (typeof name !== "string" || name.trim() === "") return "Thiếu tên sản phẩm";
  if (!Number.isInteger(price) || price < 0) return "Giá không hợp lệ";
  return null;
}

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

app.put("/products/:id", async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });
  const { name, price } = req.body;
  const result = await pool.query(
    "UPDATE products SET name = $1, price = $2 WHERE id = $3 RETURNING *",
    [name.trim(), price, req.params.id],
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  res.json(result.rows[0]);
});

app.delete("/products/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM products WHERE id = $1", [
    req.params.id,
  ]);
  if (result.rowCount === 0) {
    return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  }
  res.status(204).end();
});

app.use((req, res) => {
  res.status(404).json({ message: "Không tìm thấy đường dẫn" });
});

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ message: "Lỗi server" });
});

app.listen(8080, () => {
  console.log("Server is running on http://127.0.0.1:8080");
});
