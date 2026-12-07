"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function LiveRefresh({ version }: { version: number }) {
  const router = useRouter();

  useEffect(() => {
    if (typeof EventSource === "undefined") return;
    let source: EventSource | null = null;
    const connect = () => {
      if (source) return;
      source = new EventSource(`/api/applications/stream?since=${version}`);
      source.onmessage = (event) => {
        if (Number(event.data) > version) router.refresh();
      };
    };
    const disconnect = () => {
      source?.close();
      source = null;
    };
    // A hidden tab stops listening; shown again, it reconnects and the stream
    // reports anything that changed meanwhile.
    const onVisibility = () =>
      document.visibilityState === "visible" ? connect() : disconnect();

    connect();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router, version]);

  return null;
}
