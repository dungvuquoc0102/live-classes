import Link from "next/link";
import { fetchInvoices } from "../data";

export default async function InvoiceList({
  data,
}: {
  data: Awaited<ReturnType<typeof fetchInvoices>>;
}) {
  return (
    <table className="border border-collapse">
      <caption>Latest Invoices</caption>
      <thead>
        <tr>
          <th>ID</th>
          <th>Customer</th>
          <th>Amount</th>
          <th>Status</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {data.map((invoice) => (
          <tr key={invoice.id}>
            <td className="text-blue-400">
              <Link href={`/dashboard/invoices/${invoice.id}/edit`}>
                {invoice.id}
              </Link>
            </td>
            <td>{invoice.name}</td>
            <td>{invoice.amount}</td>
            <td>{invoice.status}</td>
            <td>{new Date(invoice.date).toLocaleDateString("vi-VN")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
