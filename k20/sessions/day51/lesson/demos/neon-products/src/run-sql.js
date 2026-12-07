import { readFileSync } from "node:fs";
import { pool } from "./db.js";

const file = process.argv[2];
await pool.query(readFileSync(file, "utf8"));
console.log("Đã chạy", file);
await pool.end();
