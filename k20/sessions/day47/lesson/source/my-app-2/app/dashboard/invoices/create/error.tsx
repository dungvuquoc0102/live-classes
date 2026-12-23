"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="">
      <div>Error: {error.message}</div>
      <button onClick={reset}>Reset</button>
    </div>
  );
}
