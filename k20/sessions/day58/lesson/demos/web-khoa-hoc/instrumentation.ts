// instrumentation.ts
import type { Instrumentation } from "next";

// Next.js tự gọi hàm này mỗi khi server có lỗi không ai bắt
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  console.error(
    JSON.stringify({
      event: "server_error",
      message: error instanceof Error ? error.message : String(error),
      method: request.method,
      path: request.path,
      route: context.routePath,
    }),
  );
};
