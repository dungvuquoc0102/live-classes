"use client";

import { useActionState } from "react";
import { createInvoice } from "../action";
import { fetchCustomers } from "../data";

export default function CreateForm({
  customers,
}: {
  customers: Awaited<ReturnType<typeof fetchCustomers>>;
}) {
  const initialState: {
    message: string | null;
    errors?: {
      customerId?: string[];
      amount?: string[];
      status?: string[];
    };
  } = { message: null, errors: {} };

  const [state, formAction] = useActionState(createInvoice, initialState);
  return (
    <form
      action={formAction}
      className="flex flex-col gap-2 border p-2 rounded-md max-w-100"
    >
      <select name="customerId">
        <option value="">Choose customer</option>
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.name}
          </option>
        ))}
      </select>
      <div>
        {state.errors?.customerId && (
          <div className="text-red-500 text-xs absolute">
            {state.errors.customerId[0]}
          </div>
        )}
      </div>

      <input
        type="text"
        name="amount"
        placeholder="Enter amount..."
        className="mt-5 border"
      />
      <div>
        {state.errors?.amount && (
          <div className="text-red-500 text-xs absolute">
            {state.errors.amount[0]}
          </div>
        )}
      </div>
      <label className="mt-5">
        <input type="radio" name="status" value="paid" />
        Paid
      </label>
      <label>
        <input type="radio" name="status" value="pending" />
        Pending
      </label>
      <div>
        {state.errors?.status && (
          <div className="text-red-500 text-xs absolute">
            {state.errors.status[0]}
          </div>
        )}
      </div>
      <button className="px-3 py-1 bg-blue-400 rounded-md mt-5">
        Create customer
      </button>
    </form>
  );
}

// Client: form(hành động click)
// Client component bắt hành động click và lấy dữ liệu và gửi lên server

// Client: form(hành động click)
// Hành động này sẽ gọi 1 function ở trên server
