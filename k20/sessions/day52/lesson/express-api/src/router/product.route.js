import express from "express";
import pool, { db } from "../db.js";
import { products } from "../db/schema.js";
const router = express.Router();

router.get("/", async (req, res) => {
  const params = req.query;
  const { page = 1, limit = 5, q = "" } = params;
  // const offset = (page - 1) * limit;
  // const { rows } = await pool.query(
  //   "SELECT name, price FROM products WHERE name ILIKE $3 LIMIT $2 OFFSET (($1 - 1) * $2)",
  //   [page, limit, `%${q}%`],
  // );
  const result = await db
    .select()
    .from(products)
    .limit(limit)
    .offset((page - 1) * limit);
  res.json(result);
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { rows } = await pool.query("SELECT * FROM products WHERE id = $1", [
    id,
  ]);
  res.json(rows);
});

router.post("/", async (req, res) => {
  const newProduct = {
    name: req.body.name,
    price: req.body.price,
  };
  const { rows } = await pool.query(
    "INSERT INTO products (name, price) VALUES ($1, $2) RETURNING *",
    [newProduct.name, newProduct.price],
  );
  res.status(201).json(rows);
});

router.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const updatedProduct = {
    name: req.body.name,
    price: req.body.price,
  };
  if (updatedProduct.name && updatedProduct.price) {
    const { rows } = await pool.query(
      "UPDATE products SET name = $1, price = $2 WHERE id = $3 RETURNING *",
      [updatedProduct.name, updatedProduct.price, id],
    );
    res.json(rows);
  } else if (updatedProduct.name) {
    const { rows } = await pool.query(
      "UPDATE products SET name = $1 WHERE id = $2 RETURNING *",
      [updatedProduct.name, id],
    );
    res.json(rows);
  } else if (updatedProduct.price) {
    const { rows } = await pool.query(
      "UPDATE products SET price = $1 WHERE id = $2 RETURNING *",
      [updatedProduct.price, id],
    );
    res.json(rows);
  } else {
    res.status(400).json({ error: "Invalid request body" });
  }
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const updatedProduct = {
    name: req.body.name,
    price: req.body.price,
  };
  const { rows } = await pool.query(
    "UPDATE products SET name = $1, price = $2 WHERE id = $3 RETURNING *",
    [updatedProduct.name, updatedProduct.price, id],
  );
  res.json(rows);
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  await pool.query("DELETE FROM products WHERE id = $1 RETURNING *", [id]);
  res.status(204).send();
});

export default router;
