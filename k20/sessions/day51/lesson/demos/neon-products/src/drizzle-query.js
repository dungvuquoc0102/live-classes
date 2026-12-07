import { desc, eq, ilike } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { products } from "./schema.js";

const db = drizzle(process.env.DATABASE_URL);

const created = await db
  .insert(products)
  .values({ name: "Tai nghe", price: 350000 })
  .returning();
console.log("insert:", created);

console.log("select all:", await db.select().from(products).orderBy(desc(products.id)));
console.log("search:", await db.select().from(products).where(ilike(products.name, "%tai%")));

const id = created[0].id;
console.log("update:", await db.update(products).set({ price: 300000 }).where(eq(products.id, id)).returning());
console.log("delete:", await db.delete(products).where(eq(products.id, id)).returning());

await db.$client.end();
