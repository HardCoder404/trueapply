"use client";

import { useReverification, useUser } from "@clerk/nextjs";
import {
  isClerkAPIResponseError,
  isReverificationCancelledError,
} from "@clerk/nextjs/errors";
import { useEffect, useRef, useState } from "react";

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

import { keepVerifiedPhone } from "../actions";

type ClerkPhone = NonNullable<ReturnType<typeof useUser>["user"]>["phoneNumbers"][number];
type Step = "sending" | "code" | "checking" | "failed";

// Clerk texts six digits, and allows a new text every so often.
const codeLength = 6;
const resendSeconds = 30;

// What went wrong, in words for the person, from what Clerk answered.
function describe(error: unknown, fallback: string) {
  if (!isClerkAPIResponseError(error)) return fallback;
  const [first] = error.errors;
  switch (first?.code) {
    case "form_identifier_exists":
      return "This number is already on another TrueApply account.";
    case "form_param_format_invalid":
      return "This number could not be read. Check the country code.";
    case "form_code_incorrect":
      return "That code is not right. Check the text and try again.";
    case "verification_expired":
      return "That code has expired. Send a new one.";
    case "verification_failed":
    case "too_many_requests":
      return "Too many tries. Wait a minute, then send a new code.";
    default:
      return first?.longMessage ?? first?.message ?? fallback;
  }
}

// The phone number, proved with a code before it is kept. Clerk adds the
// number to the account, texts the code and checks it; the server then reads
// the result from Clerk itself before saving the number as verified.
export function PhoneField({
  initial,
  verified,
  error,
}: {
  initial: string | null;
  verified: boolean;
  error?: string;
}) {
  const { user } = useUser();
  const addNumber = useReverification((phoneNumber: string) => {
    if (!user) throw new Error("Signed out");
    return user.createPhoneNumber({ phoneNumber });
  });

  const [value, setValue] = useState(initial ?? "");
  // The number the server last kept as verified, as + and digits.
  const [kept, setKept] = useState(verified && initial ? phoneDigits(initial) : null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("sending");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const number = useRef<ClerkPhone | null>(null);

  const isVerified = kept !== null && phoneDigits(value) === kept;
  const canSend = isFullPhone(value) && !isVerified;

  useEffect(() => {
    if (wait <= 0) return;
    const tick = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(tick);
  }, [wait]);

  async function keep(typed: string) {
    const result = await keepVerifiedPhone(typed).catch(() => ({
      phone: undefined,
      message: "The number was verified but could not be saved. Try again.",
    }));
    if (!result.phone) {
      setProblem(result.message ?? "The number could not be saved. Try again.");
      setStep("failed");
      return;
    }
    setValue(result.phone);
    setKept(phoneDigits(result.phone));
    setOpen(false);
  }

  async function send() {
    const typed = value.trim();
    const digits = phoneDigits(typed);
    setSentTo(typed);
    setCode("");
    setProblem(null);
    setStep("sending");
    setOpen(true);
    try {
      if (!user) throw new Error("Signed out");
      let fresh = await user.reload();
      let found = fresh.phoneNumbers.find((item) => item.phoneNumber === digits);
      if (!found) {
        const added = await addNumber(digits);
        fresh = await user.reload();
        found = fresh.phoneNumbers.find((item) => item.id === added.id);
      }
      if (!found) throw new Error("Number not added");
      number.current = found;
      // Proved on this account already, say before the profile was saved.
      if (found.verification.status === "verified") return await keep(typed);
      await found.prepareVerification();
      setStep("code");
      setWait(resendSeconds);
    } catch (caught) {
      if (isReverificationCancelledError(caught)) {
        setOpen(false);
        return;
      }
      setProblem(
        describe(caught, "Something went wrong on the way. Try again in a moment."),
      );
      setStep("failed");
    }
  }

  async function check(entered: string) {
    if (!number.current || step !== "code") return;
    setStep("checking");
    setProblem(null);
    try {
      const result = await number.current.attemptVerification({ code: entered });
      if (result.verification.status !== "verified") throw new Error("Not verified");
    } catch (caught) {
      setProblem(describe(caught, "That code did not work. Try again."));
      setCode("");
      setStep("code");
      return;
    }
    await keep(sentTo);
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
