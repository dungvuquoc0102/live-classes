import express from "express";
import { asc, eq, ilike } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { products } from "./schema.js";

const db = drizzle(process.env.DATABASE_URL);

const app = express();
app.use(express.json());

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

app.get("/products", async (req, res) => {
  const { name } = req.query;
  const rows = await db
    .select()
    .from(products)
    .where(name ? ilike(products.name, `%${name}%`) : undefined)
    .orderBy(asc(products.id));
  res.json(rows);
});

app.get("/products/:id", async (req, res) => {
  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, Number(req.params.id)));
  if (!product) return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  res.json(product);
});

app.post("/products", async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });
  const [product] = await db
    .insert(products)
    .values({ name: req.body.name.trim(), price: req.body.price })
    .returning();
  res.status(201).json(product);
});

app.put("/products/:id", async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });
  const [product] = await db
    .update(products)
    .set({ name: req.body.name.trim(), price: req.body.price })
    .where(eq(products.id, Number(req.params.id)))
    .returning();
  if (!product) return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
  res.json(product);
});

app.delete("/products/:id", async (req, res) => {
  const deleted = await db
    .delete(products)
    .where(eq(products.id, Number(req.params.id)))
    .returning();
  if (deleted.length === 0) {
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
  console.log("Server (Drizzle) is running on http://127.0.0.1:8080");
});
