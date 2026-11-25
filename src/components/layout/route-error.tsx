"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export function RouteError({
  error,
  reset,
  home = "/",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  home?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-20 text-center">
      <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
        Something broke
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
        This page hit an error.
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Nothing you did was lost. Try again, or head back and come at it from there.
      </p>
      {error.digest && (
        <p className="mt-2 font-mono text-[11px] text-muted-foreground">
          ref {error.digest}
        </p>
      )}
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset} className="h-11 px-5 text-sm">
          Try again
        </Button>
        <Button asChild variant="outline" className="h-11 px-5 text-sm">
          <Link href={home}>Go back</Link>
        </Button>
      </div>
    </div>
  );
}
