import type { Metadata } from "next";
import Link from "next/link";

import { PublicShell } from "@/components/layout/public-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not found", robots: { index: false } };

export default function NotFound() {
  return (
    <PublicShell>
      <div className="mx-auto flex max-w-md flex-1 flex-col justify-center py-16 text-center">
        <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
          404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          That page does not exist.
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The role may have closed, or the link was never right. Open roles are one click
          away.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild className="h-11 px-5 text-sm">
            <Link href="/jobs">Browse open roles</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-5 text-sm">
            <Link href="/">Home</Link>
          </Button>
        </div>
      </div>
    </PublicShell>
  );
}
