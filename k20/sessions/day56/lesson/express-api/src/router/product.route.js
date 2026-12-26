import express from "express";
import pool, { db } from "../db.js";
import { products } from "../db/schema.js";
import { ilike, eq } from "drizzle-orm";
import { requireAuth, requireRoles } from "../middleware/auth.js";
import {
  idSchema,
  listQuerySchema,
  productPatchSchema,
  productSchema,
} from "../../validation/schemas.js";
import { validate } from "../middleware/validate.js";
import { unlink } from "node:fs/promises";
import { upload } from "../middleware/upload.js";

const router = express.Router();
const adminOnly = [requireAuth, requireRoles("admin")];

router.get("/", validate(listQuerySchema, "query"), async (req, res) => {
  const params = req.query;
  const { page = 1, limit = 5, q = "" } = params;

  // const offset = (page - 1) * limit;
  // const { rows } = await pool.query(
  //   "SELECT title, price FROM products WHERE title ILIKE $3 LIMIT $2 OFFSET (($1 - 1) * $2)",
  //   [page, limit, `%${q}%`],
  // );
  const result = await db
    .select()
    .from(products)
    .where(ilike(products.title, `%${q}%`))
    .limit(limit)
    .offset((page - 1) * limit);
  res.json(result);
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  // const { rows } = await pool.query("SELECT * FROM products WHERE id = $1", [
  //   id,
  // ]);
  const result = await db.select().from(products).where(eq(products.id, id));
  res.json(result);
});

router.post("/", adminOnly, validate(productSchema), async (req, res) => {
  const newProduct = {
    title: req.body.title,
    price: req.body.price,
  };
  // const { rows } = await pool.query(
  //   "INSERT INTO products (title, price) VALUES ($1, $2) RETURNING *",
  //   [newProduct.title, newProduct.price],
  // );
  const result = await db.insert(products).values(newProduct).returning();
  res.status(201).json(result);
});

router.patch(
  "/:id",
  adminOnly,
  // validate(idSchema, "params"),
  // validate(productPatchSchema),
  async (req, res) => {
    const id = Number(req.params.id);
    const updatedProduct = {
      title: req.body.title,
      price: req.body.price,
    };
    if (updatedProduct.title && updatedProduct.price) {
      // const { rows } = await pool.query(
      //   "UPDATE products SET title = $1, price = $2 WHERE id = $3 RETURNING *",
      //   [updatedProduct.title, updatedProduct.price, id],
      // );
      const result = await db
        .update(products)
        .set(updatedProduct)
        .where(eq(products.id, id))
        .returning();
      res.json(result);
    } else if (updatedProduct.title) {
      // const { rows } = await pool.query(
      //   "UPDATE products SET title = $1 WHERE id = $2 RETURNING *",
      //   [updatedProduct.title, id],
      // );
      const result = await db
        .update(products)
        .set({ title: updatedProduct.title })
        .where(eq(products.id, id))
        .returning();
      res.json(result);
    } else if (updatedProduct.price) {
      // const { rows } = await pool.query(
      //   "UPDATE products SET price = $1 WHERE id = $2 RETURNING *",
      //   [updatedProduct.price, id],
      // );
      const result = await db
        .update(products)
        .set({ price: updatedProduct.price })
        .where(eq(products.id, id))
        .returning();
      res.json(result);
    } else {
      res.status(400).json({ error: "Invalid request body" });
    }
  },
);

router.put("/:id", adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const updatedProduct = {
    title: req.body.title ?? null,
    price: req.body.price ?? null,
  };
  // const { rows } = await pool.query(
  //   "UPDATE products SET title = $1, price = $2 WHERE id = $3 RETURNING *",
  //   [updatedProduct.title, updatedProduct.price, id],
  // );
  const result = await db
    .update(products)
    .set(updatedProduct)
    .where(eq(products.id, id))
    .returning({
      title: products.title,
      price: products.price,
    });
  res.json(result);
});

router.delete("/:id", adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  // await pool.query("DELETE FROM products WHERE id = $1 RETURNING *", [id]);
  await db.delete(products).where(eq(products.id, id));
  res.status(204).send();
});

router.post(
  "/:id/image",
  adminOnly,
  validate(idSchema, "params"),
  upload.single("image"),
  async (req, res) => {
    console.log(">>>>>>", req.file);

    if (!req.file) {
      return res.status(400).json({ message: "Thiếu file ở trường image" });
    }
    const [product] = await db
      .update(products)
      .set({ imageUrl: `/uploads/${req.file.filename}` })
      .where(eq(products.id, req.params.id))
      .returning();
    console.log("<<<<<<<<", products);

    if (!product) {
      await unlink(req.file.path); // không có sản phẩm thì xóa file vừa lưu
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }
    res.json(product);
  },
);

export default router;
