// app/courses/[slug]/OrderForm.tsx
"use client";

import { useState } from "react";

export default function OrderForm({ courseId }: { courseId: number }) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { name, email } = Object.fromEntries(new FormData(form));

    setSending(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, name, email }),
      });
      const data = await res.json();
      setMessage(data.message);
      if (res.ok) form.reset();
    } catch {
      setMessage("Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <label className="grid gap-1">
        Họ tên
        <input name="name" required className="rounded border p-2" />
      </label>
      <label className="grid gap-1">
        Email
        <input
          name="email"
          type="email"
          required
          className="rounded border p-2"
        />
      </label>
      <button
        disabled={sending}
        className="rounded bg-blue-700 p-3 font-semibold text-white disabled:opacity-50"
      >
        {sending ? "Đang gửi..." : "Đăng ký mua"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
