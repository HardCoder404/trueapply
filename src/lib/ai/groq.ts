import type { ZodType } from "zod";

const endpoint = "https://api.groq.com/openai/v1/chat/completions";
const fallbackModel = "openai/gpt-oss-20b";

export class GroqUnavailableError extends Error {}

type CompleteJsonOptions<T> = {
  system: string;
  user: string;
  schema: ZodType<T>;
  maxTokens?: number;
  // Long answers, such as a full set of challenges, need more than the
  // default wait.
  timeoutMs?: number;
};

export async function completeJson<T>({
  system,
  user,
  schema,
  maxTokens = 600,
  timeoutMs = 20_000,
}: CompleteJsonOptions<T>): Promise<T> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new GroqUnavailableError("GROQ_API_KEY is not set");

  const models = [process.env.GROQ_MODEL ?? "openai/gpt-oss-120b", fallbackModel];

  let problem = "Groq models are busy";
  for (const model of models) {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      // A slow or dropped answer from one model: try the other one.
      if (
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "TypeError")
      ) {
        problem = `Groq ${error.name === "TimeoutError" ? "timed out" : "could not be reached"}`;
        continue;
      }
      throw error;
    }

    if (response.status === 429 || response.status >= 500) continue;
    // 400 is mostly the model failing its own JSON mode: try the other one.
    if (response.status === 400) {
      problem = "Groq responded 400";
      continue;
    }
    if (!response.ok) throw new GroqUnavailableError(`Groq responded ${response.status}`);

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      problem = "Groq returned no content";
      continue;
    }

    // A reply in the wrong shape is worth one more go on the other model
    // before the caller is told the writer is unavailable.
    let json: unknown;
    try {
      json = JSON.parse(content);
    } catch {
      problem = "Groq returned text that is not JSON";
      continue;
    }
    const parsed = schema.safeParse(json);
    if (parsed.success) return parsed.data;
    const fields = parsed.error.issues
      .slice(0, 3)
      .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`);
    problem = `Groq returned an unexpected shape (${fields.join("; ")})`;
  }

  throw new GroqUnavailableError(problem);
}
