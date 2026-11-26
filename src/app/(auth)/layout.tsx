import Link from "next/link";
import type { ReactNode } from "react";

import { WaveLines } from "@/components/decor/wave-lines";
import { Wordmark } from "@/components/layout/wordmark";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="relative flex flex-1 flex-col overflow-hidden">
      <WaveLines
        variant="arc"
        className="absolute -top-8 -left-8 h-[22rem] w-[30rem] sm:h-[32rem] sm:w-[44rem]"
      />
      <WaveLines
        variant="fan"
        className="absolute -right-4 -bottom-10 hidden h-[36rem] w-[26rem] opacity-70 md:block"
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
