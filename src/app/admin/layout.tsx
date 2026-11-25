import type { ReactNode } from "react";

import { AppHeader } from "@/components/layout/app-header";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader area="Admin" links={[{ href: "/dashboard", label: "Back to app" }]} />
      <main
        id="main"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 py-10 sm:px-8"
      >
        {children}
      </main>
    </>
  );
}
