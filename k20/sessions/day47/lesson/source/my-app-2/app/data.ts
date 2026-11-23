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

export async function makeInvoice({
  customerId,
  amount,
  status,
  date,
}: {
  customerId: string;
  amount: number;
  status: "pending" | "paid";
  date: string;
}) {
  const data =
    await sql`INSERT INTO invoices (customer_id, amount, status, date) VALUES (${customerId}, ${amount}, ${status}, ${date})`;
  return data;
}

export async function fetchCustomers() {
  const data = await sql`SELECT id, name FROM customers;`;
  return data;
}
