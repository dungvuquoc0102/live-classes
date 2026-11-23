import { neon } from "@neondatabase/serverless";
const sql = neon(`${process.env.DATABASE_URL}`);

const limit = 5;

export async function fetchLatestInvoices() {
  const data =
    await sql`SELECT invoices.id, invoices.amount, invoices.status, invoices.date, customers.name FROM invoices JOIN customers ON invoices.customer_id = customers.id ORDER BY invoices.date DESC LIMIT 5;`;
  return data;
}

export async function fetchTotalPages() {
  const data = await sql`SELECT COUNT(*) AS total FROM invoices;`;
  const totalInvoices = Number(data[0].total);
  return Math.ceil(totalInvoices / limit);
}

export async function fetchInvoices(search: string, page: number) {
  const offset = (page - 1) * limit;
  const data =
    await sql`SELECT invoices.id, invoices.amount, invoices.status, invoices.date, customers.name FROM invoices JOIN customers ON invoices.customer_id = customers.id WHERE customers.name ILIKE ${`%${search}%`} ORDER BY invoices.date DESC LIMIT ${limit} OFFSET ${offset};`;
  return data;
}
