"use server";

import { makeInvoice } from "./data";
import * as z from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
const FormSchema = z.object({
  id: z.string(),
  customerId: z.string(),
  amount: z.coerce.number(),
  status: z.enum(["pending", "paid"]),
  date: z.iso.date(),
});

const InvoiceSchema = FormSchema.omit({ id: true, date: true });

export async function createInvoice(formData: FormData) {
  const result = InvoiceSchema.safeParse({
    customerId: formData.get("customerId"),
    amount: formData.get("amount"),
    status: formData.get("status"),
  });

  if (!result.data) {
    return;
  }

  const date = new Date().toISOString().split("T")[0];

  const { customerId, amount, status } = result.data;
  const data = await makeInvoice({ customerId, amount, status, date });

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
