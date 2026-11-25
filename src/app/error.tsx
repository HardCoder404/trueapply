"use client";

import { RouteError } from "@/components/layout/route-error";

export default function RootError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main" className="flex flex-1 flex-col px-5">
      <RouteError {...props} />
    </main>
  );
}
