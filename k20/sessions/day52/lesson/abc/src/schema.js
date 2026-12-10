import { serial, text, timestamp, integer, pgTable } from "drizzle-orm/pg-core";

export const products = pgTable("products2", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
