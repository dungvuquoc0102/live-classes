import "dotenv/config";
import express from "express";
import pg from "./src/db.js";
import { drizzle } from "drizzle-orm/node-postgres";
import { products } from "./src/schema.js";
const app = express();
const db = drizzle(process.env.DATABASE_URL);

app.get("/", async (req, res) => {
  const products2 = await db.select().from(products);
  res.json(products2);
});

app.listen(3001, () => {
  console.log("Server is running on port 3001");
});
