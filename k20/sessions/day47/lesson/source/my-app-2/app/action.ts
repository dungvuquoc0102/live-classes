"use server";

import { makeInvoice } from "./data";
import * as z from "zod";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { signIn } from "../auth";

const FormSchema = z.object({
  id: z.string(),
  customerId: z.string().nonempty("Please select a customer."),
  amount: z.coerce.number().min(1, "Please enter a number."),
  status: z.enum(["pending", "paid"], 'Please choose "pending" or "paid".'),
  date: z.iso.date(),
});

const InvoiceSchema = FormSchema.omit({ id: true, date: true });

export async function createInvoice(
  prevState: {
    message: string | null;
    errors?: {
      customerId?: string[];
      amount?: string[];
      status?: string[];
    };
  },
  formData: FormData,
) {
  // throw new Error("Fail to create invoice.");
  // notFound();
  const result = InvoiceSchema.safeParse({
    customerId: formData.get("customerId"),
    amount: formData.get("amount"),
    status: formData.get("status"),
  });

  if (!result.success) {
    return {
      message: "Missing Fields. Failed to Create Invoice.",
      errors: result.error.flatten().fieldErrors,
    };
  }

  const date = new Date().toISOString().split("T")[0];

  const { customerId, amount, status } = result.data;
  try {
    await makeInvoice({ customerId, amount, status, date });
  } catch (error) {
    console.log(error);
    return {
      message: "Fail to create invoice.",
    };
  }
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function authenticate(
  prevState: string | undefined,
  formData: FormData,
) {
  try {
    await signIn("credentials", formData);
  } catch (error) {
    console.log(error);
    return "Fail to login.";
  }
}
