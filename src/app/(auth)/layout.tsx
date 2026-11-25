import Link from "next/link";
import type { ReactNode } from "react";

import { WaveLines } from "@/components/decor/wave-lines";
import { Wordmark } from "@/components/layout/wordmark";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="relative flex flex-1 flex-col overflow-hidden">
      <WaveLines
        variant="sweep"
        id="auth"
        className="absolute -top-24 -left-24 w-[30rem] sm:w-[40rem]"
      />
      <WaveLines
        variant="ribbon"
        id="auth-right"
        className="absolute -right-32 bottom-0 hidden w-[36rem] opacity-70 md:block"
      />
      <div className="relative mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        <Wordmark />
        <Link
          href="/"
          className="tap-target text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Back home
        </Link>
      </div>
      <div className="relative flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        {children}
      </div>
    </main>
  );
}
