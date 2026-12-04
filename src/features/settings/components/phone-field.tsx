"use client";

import { useEffect, useState } from "react";

import { CodeInput } from "@/components/forms/code-input";
import { NumberInput } from "@/components/forms/number-input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { VerifiedText } from "@/components/verified-text";
import { isFullPhone, phoneDigits } from "@/lib/phone";
import { cn } from "@/lib/utils";

import { checkPhoneCode, sendPhoneCode } from "../actions";

type Step = "sending" | "code" | "checking" | "failed";

// Twilio texts six digits; a new text can be asked for after a short wait.
const codeLength = 6;
const resendSeconds = 30;
const offline = "Could not reach TrueApply. Check your connection and try again.";

// The phone number, proved with a code before it is kept. The server asks
// Twilio to text a code and to check the one typed back, and saves the number
// as verified only when Twilio says it matched.
export function PhoneField({
  initial,
  verified,
  error,
}: {
  initial: string | null;
  verified: boolean;
  error?: string;
}) {
  const [value, setValue] = useState(initial ?? "");
  // The number the server last kept as verified, as + and digits.
  const [kept, setKept] = useState(verified && initial ? phoneDigits(initial) : null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("sending");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  const isVerified = kept !== null && phoneDigits(value) === kept;
  const canSend = isFullPhone(value) && !isVerified;

  useEffect(() => {
    if (wait <= 0) return;
    const tick = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(tick);
  }, [wait]);

  async function send() {
    const typed = value.trim();
    setSentTo(typed);
    setCode("");
    setProblem(null);
    setStep("sending");
    setOpen(true);
    const result = await sendPhoneCode(typed).catch(() => ({ message: offline }));
    if ("sent" in result && result.sent) {
      setStep("code");
      setWait(resendSeconds);
      return;
    }
    setProblem(result.message ?? offline);
    setStep("failed");
  }

  async function check(entered: string) {
    if (step !== "code") return;
    setStep("checking");
    setProblem(null);
    const result = await checkPhoneCode(sentTo, entered).catch(() => ({
      message: offline,
    }));
    if ("phone" in result && result.phone) {
      setValue(result.phone);
      setKept(phoneDigits(result.phone));
      setOpen(false);
      return;
    }
    setProblem(result.message ?? offline);
    setCode("");
    setStep("code");
  }

  const hint = isVerified
    ? "Proved yours with a code. A different number needs a new code."
    : canSend
      ? "Tap Send OTP and enter the 6-digit code we text to it."
      : "With the country code, like +91. We text it a code to check it is yours.";
  const showError = Boolean(error) && !isVerified;

  return (
    <div className="space-y-2">
      {/* Read by the live completion meter; the server checks for itself. */}
      {isVerified && <input type="hidden" name="phoneVerified" value="1" />}
      <Label htmlFor="phone">Phone number</Label>
      <div className="relative">
        <NumberInput
          id="phone"
          name="phone"
          kind="phone"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
          aria-describedby={cn(
            showError ? "phone-error" : "phone-hint",
            isVerified && "phone-verified",
          )}
          aria-invalid={showError}
          maxLength={24}
          className="pr-28"
        />
        <div className="absolute inset-y-0 right-1.5 flex items-center">
          {isVerified ? (
            <VerifiedText id="phone-verified" className="pr-3" />
          ) : canSend ? (
            <button
              type="button"
              onClick={send}
              className="tap-target h-8 rounded-full bg-primary/10 px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              Send OTP
            </button>
          ) : null}
        </div>
      </div>
      {showError ? (
        <p id="phone-error" className="text-sm text-muted-foreground">
          {error}
        </p>
      ) : (
        <p id="phone-hint" className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (step !== "checking") setOpen(next);
        }}
      >
        <DialogContent className="gap-5 sm:max-w-sm sm:p-7">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold tracking-tight">
              Verify your number
            </DialogTitle>
            <DialogDescription id="code-note" className="text-pretty">
              {
                {
                  sending: "Sending a code to ",
                  code: "Enter the 6-digit code sent to ",
                  checking: "Enter the 6-digit code sent to ",
                  failed: "No code could be sent to ",
                }[step]
              }
              <span className="font-medium whitespace-nowrap text-foreground">
                {sentTo}
              </span>
              {step === "sending" ? "…" : "."}
            </DialogDescription>
          </DialogHeader>

          {step === "failed" ? (
            <>
              <p role="alert" className="text-sm text-pretty text-muted-foreground">
                {problem}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <DialogClose asChild>
                  <Button type="button" variant="secondary">
                    Change number
                  </Button>
                </DialogClose>
                <Button type="button" onClick={send}>
                  Try again
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2.5">
                <CodeInput
                  id="phone-code"
                  length={codeLength}
                  value={code}
                  onChange={setCode}
                  onComplete={check}
                  busy={step !== "code"}
                  invalid={Boolean(problem)}
                  describedBy={problem ? "code-problem" : "code-note"}
                />
                {problem && (
                  <p
                    id="code-problem"
                    role="alert"
                    className="text-sm text-muted-foreground"
                  >
                    {problem}
                  </p>
                )}
              </div>
              <Button
                type="button"
                onClick={() => check(code)}
                disabled={step !== "code" || code.length < codeLength}
              >
                {step === "checking" ? "Checking…" : "Verify"}
              </Button>
              <div className="flex items-center justify-between gap-3 text-sm">
                {wait > 0 || step === "sending" ? (
                  <span className="text-muted-foreground tabular-nums">
                    {step === "sending"
                      ? "Sending…"
                      : `New code in 0:${String(wait).padStart(2, "0")}`}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={send}
                    className="tap-target font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Send a new code
                  </button>
                )}
                <DialogClose asChild>
                  <button
                    type="button"
                    className="tap-target text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Change number
                  </button>
                </DialogClose>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
