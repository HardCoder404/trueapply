import "server-only";

import { getDb } from "@/db";
import { challenges } from "@/db/schema";
import { GroqUnavailableError } from "@/lib/ai/groq";

import { generateChallenges } from "./generator";
import { listJobChallenges } from "./queries";

type JobForChallenges = {
  id: string;
  title: string;
  description: string;
  skills: string[];
};

// Whether the challenge writer failed in a way worth retrying later, rather
// than a bug that should surface.
export function writerUnavailable(error: unknown) {
  return error instanceof GroqUnavailableError || error instanceof SyntaxError;
}

// Makes sure a role has challenges, writing them if it has none. A role
// cannot be applied to without one, so callers keep it closed when this
// returns false.
export async function ensureChallenges(job: JobForChallenges) {
  if ((await listJobChallenges(job.id)).length) return true;
  try {
    const generated = await generateChallenges(job);
    if (!generated.length) return false;
    await getDb()
      .insert(challenges)
      .values(generated.map((challenge) => ({ ...challenge, jobId: job.id })));
    return true;
  } catch (error) {
    if (writerUnavailable(error)) return false;
    throw error;
  }
}
