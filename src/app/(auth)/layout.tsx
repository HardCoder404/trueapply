import Link from "next/link";
import type { ReactNode } from "react";

import { WaveArt } from "@/components/decor/wave-art";
import { Wordmark } from "@/components/layout/wordmark";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="relative flex flex-1 flex-col overflow-hidden">
      <WaveArt
        variant="arc"
        eager
        sizes="28rem"
        className="absolute -top-12 -left-12 w-[20rem] sm:w-[28rem]"
      />
      <WaveArt
        variant="crest"
        sizes="20rem"
        className="absolute -right-10 -bottom-20 hidden w-[20rem] md:block"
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
