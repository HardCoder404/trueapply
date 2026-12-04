import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { checkCode, sendCode } = await import("@/lib/sms/twilio-verify");

function answer(status: number, body: object) {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe("Twilio Verify", () => {
  beforeEach(() => {
    vi.stubEnv("TWILIO_ACCOUNT_SID", "AC123");
    vi.stubEnv("TWILIO_AUTH_TOKEN", "token");
    vi.stubEnv("TWILIO_VERIFY_SERVICE_SID", "VA123");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("says so instead of calling Twilio when the keys are missing", async () => {
    vi.stubEnv("TWILIO_AUTH_TOKEN", "");
    const fetch = answer(201, {});
    vi.stubGlobal("fetch", fetch);
    expect(await sendCode("+919876543210")).toEqual({ ok: false, problem: "not-set-up" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("asks for an SMS to the number on the configured service", async () => {
    const fetch = answer(201, { status: "pending" });
    vi.stubGlobal("fetch", fetch);
    expect(await sendCode("+919876543210")).toEqual({ ok: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://verify.twilio.com/v2/Services/VA123/Verifications");
    expect(String(init.body)).toBe("To=%2B919876543210&Channel=sms");
  });

  it("passes only an approved check", async () => {
    vi.stubGlobal("fetch", answer(200, { status: "approved" }));
    expect(await checkCode("+919876543210", "123456")).toEqual({ ok: true });
    vi.stubGlobal("fetch", answer(200, { status: "pending" }));
    expect(await checkCode("+919876543210", "000000")).toEqual({
      ok: false,
      problem: "wrong-code",
    });
  });

  it("turns Twilio's errors the person can fix into reasons", async () => {
    vi.stubGlobal("fetch", answer(429, { code: 60203 }));
    expect(await sendCode("+919876543210")).toEqual({
      ok: false,
      problem: "too-many-sends",
    });
    vi.stubGlobal("fetch", answer(404, { code: 20404 }));
    expect(await checkCode("+919876543210", "123456")).toEqual({
      ok: false,
      problem: "expired",
    });
    vi.stubGlobal("fetch", answer(400, { code: 21608 }));
    expect(await sendCode("+919876543210")).toEqual({
      ok: false,
      problem: "trial-number",
    });
  });

  it("throws on anything else, such as wrong keys", async () => {
    vi.stubGlobal("fetch", answer(401, { code: 20003, message: "Authenticate" }));
    await expect(sendCode("+919876543210")).rejects.toThrow(/20003/);
  });
});
