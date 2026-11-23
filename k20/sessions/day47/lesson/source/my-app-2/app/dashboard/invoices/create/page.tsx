import { fetchCustomers } from "@/app/data";
import CreateForm from "@/app/ui/CreateForm";

export default async function Page() {
  const customers = await fetchCustomers();
  return (
    <div>
      <h1 className="text-2xl">Create customer</h1>
      <CreateForm customers={customers} />
    </div>
  );
}
