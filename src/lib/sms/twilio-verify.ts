import "server-only";

// Twilio Verify makes the code, texts it and checks it, so no code is ever
// stored here. In India it sends from Twilio's own registered templates,
// which is what the DLT rules ask for.
//
// Answers that are the person's to fix come back as a reason; anything else
// (bad keys, Twilio down) is thrown.

export type VerifyProblem =
  | "not-set-up"
  | "bad-number"
  | "trial-number"
  | "too-many-sends"
  | "too-many-checks"
  | "expired"
  | "wrong-code";

type VerifyResult = { ok: true } | { ok: false; problem: VerifyProblem };

// Twilio's error codes for the cases the person can do something about.
const problems: Record<number, VerifyProblem> = {
  21211: "bad-number",
  60200: "bad-number",
  60205: "bad-number",
  21608: "trial-number",
  60203: "too-many-sends",
  60202: "too-many-checks",
  20404: "expired",
};

function settings() {
  const account = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  return account && token && service ? { account, token, service } : null;
}

async function call(path: string, form: Record<string, string>) {
  const keys = settings();
  if (!keys) return { ok: false as const, problem: "not-set-up" as const };

  const response = await fetch(
    `https://verify.twilio.com/v2/Services/${keys.service}/${path}`,
    {
      method: "POST",
      headers: {
        authorization: `Basic ${Buffer.from(`${keys.account}:${keys.token}`).toString("base64")}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(form),
      signal: AbortSignal.timeout(15_000),
    },
  );
  const body = (await response.json().catch(() => ({}))) as {
    status?: string;
    code?: number;
    message?: string;
  };
  if (response.ok) return { ok: true as const, status: body.status };

  const problem = body.code ? problems[body.code] : undefined;
  if (problem) return { ok: false as const, problem };
  throw new Error(`Twilio Verify ${response.status}: ${body.code} ${body.message}`);
}

// Texts a fresh six-digit code to a number in +<country><number> form.
export async function sendCode(phone: string): Promise<VerifyResult> {
  const result = await call("Verifications", { To: phone, Channel: "sms" });
  return result.ok ? { ok: true } : result;
}

// Whether the code is the one last texted to that number. Twilio forgets a
// code once it was used, after ten minutes, or after five wrong tries.
export async function checkCode(phone: string, code: string): Promise<VerifyResult> {
  const result = await call("VerificationCheck", { To: phone, Code: code });
  if (!result.ok) return result;
  return result.status === "approved" ? { ok: true } : { ok: false, problem: "wrong-code" };
}
