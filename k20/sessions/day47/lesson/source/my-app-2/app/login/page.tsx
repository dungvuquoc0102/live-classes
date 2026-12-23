"use client";

import { useActionState } from "react";
import { authenticate } from "../action";

export default function Page() {
  const [state, formAction] = useActionState(authenticate, undefined);
  return (
    <div>
      <form action={formAction}>
        <div>
          <input type="text" placeholder="Username..." name="email" />
        </div>
        <div>
          <input type="password" placeholder="Password..." name="password" />
        </div>
        <button>Login</button>
      </form>
    </div>
  );
}
