"use client";

import { RouteError } from "@/components/layout/route-error";

export default function SeekerError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError {...props} home="/seeker/dashboard" />;
}
