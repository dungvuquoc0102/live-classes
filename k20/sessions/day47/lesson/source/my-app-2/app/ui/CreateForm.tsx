import { createInvoice } from "../action";
import { fetchCustomers } from "../data";

export default function CreateForm({
  customers,
}: {
  customers: Awaited<ReturnType<typeof fetchCustomers>>;
}) {
  return (
    <form
      action={createInvoice}
      className="flex flex-col gap-2 border p-2 rounded-md max-w-100"
    >
      <select name="customerId">
        <option value="">Choose customer</option>
        {customers.map((customer) => (
          <option value={customer.id}>{customer.name}</option>
        ))}
      </select>
      <input type="text" name="amount" placeholder="Enter amount..." />
      <label>
        <input type="radio" name="status" value="paid" />
        Paid
      </label>
      <label>
        <input type="radio" name="status" value="pending" />
        Pending
      </label>
      <button className="px-3 py-1 bg-blue-400 rounded-md">
        Create customer
      </button>
    </form>
  );
}

// Client: form(hành động click)
// Client component bắt hành động click và lấy dữ liệu và gửi lên server

// Client: form(hành động click)
// Hành động này sẽ gọi 1 function ở trên server
