import "server-only";

import { createHmac } from "node:crypto";

// Stable, opaque label for a seeker while their identity is hidden. Keyed
// with a server secret, so knowing someone's id does not give their label.
export function candidateLabel(userId: string) {
  const secret = process.env.CLERK_SECRET_KEY || "local-development";
  const digest = createHmac("sha256", `trueapply-label:${secret}`)
    .update(userId)
    .digest("hex");
  return `Candidate ${digest.slice(0, 4).toUpperCase()}`;
}
