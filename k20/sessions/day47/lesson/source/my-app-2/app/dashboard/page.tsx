import { Suspense } from "react";
import LatestInvoices from "../ui/LatestInvoices";

// export const instant = false;

export default async function Page() {
  // "use cache";

  return (
    <div>
      <div>Dashboard</div>
      <div>
        {/* <Suspense fallback={<div>Loading...</div>}> */}
        <LatestInvoices />
        {/* </Suspense> */}
      </div>
    </div>
  );
}

/*
vercel - neon là 1 web app giúp tạo database trên cloud
*/
