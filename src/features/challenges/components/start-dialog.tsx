"use client";

import {
  Camera,
  CameraOff,
  ClipboardX,
  Clock,
  Maximize,
  MessagesSquare,
  Play,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";

import { startChallenge } from "../actions";
import { defenseMinutesPerQuestion, defenseQuestionCount } from "../authorship";
import { cameraLive, openCamera, stopCamera } from "../proctor/camera";
import { PendingButton } from "./pending-button";

type StartDialogProps = {
  challengeId: string;
  title: string;
  minutes: number;
  // "SQL", "Python"… or null for a written answer.
  language: string | null;
  runnable: boolean;
  aiAllowed: boolean;
  live: boolean;
  company: string;
};

// Start opens the rules for this challenge first. The clock only starts once
// the candidate has read them and ticked the box.
export function StartDialog({
  challengeId,
  title,
  minutes,
  language,
  runnable,
  aiAllowed,
  live,
  company,
}: StartDialogProps) {
  const [agreed, setAgreed] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const ready = agreed && (aiAllowed || cameraOn);
  const explainMinutes = defenseQuestionCount * defenseMinutesPerQuestion;

  const rules: { icon: LucideIcon; title: string; body: string }[] = [
    {
      icon: Clock,
      title: `A ${minutes}-minute clock`,
      body: "It starts the moment you press Start and runs on real time. Closing the tab, refreshing or losing your connection does not pause it.",
    },
    {
      icon: Save,
      title: "Your work is saved",
      body: "The editor saves every 30 seconds. At 0:00 whatever it holds is submitted for you; if you were away, your last save is graded.",
    },
    aiAllowed
      ? {
          icon: Sparkles,
          title: "AI tools are allowed here",
          body: "Pasting is on. You are graded on what you catch and fix in the draft, not on whether you used help.",
        }
      : {
          icon: ClipboardX,
          title: "Type your own answer",
          body: "Pasting and copying are off. Paste attempts are recorded and shown to the company.",
        },
    ...(aiAllowed
      ? []
      : [
          {
            icon: Maximize,
            title: "Full screen, three warnings",
            body: `The test runs in full screen. Leaving it, or switching to another tab or window, is a warning. At the third the test ends, your code is submitted and ${company} sees why.`,
          },
          {
            icon: Camera,
            title: "Camera on for security",
            body: `Your camera stays on for the whole test. Photos are taken while you work and shown to ${company} with your attempt, so they can trust the result.`,
          },
        ]),
    ...(runnable
      ? [
          {
            icon: Play,
            title: "Run as often as you like",
            body: `Run checks your ${language} in the browser and shows the output. Running never submits anything.`,
          },
        ]
      : []),
    {
      icon: Send,
      title: "Submit when you are done",
      body: "You will be asked to confirm. After that your answer is final and grading starts.",
    },
    {
      icon: MessagesSquare,
      title: "Then explain your code",
      body: `You answer ${defenseQuestionCount} short questions about your own answer, about ${explainMinutes} minutes in all. The score counts only after that.`,
    },
    {
      icon: RotateCcw,
      title: "One attempt",
      body: live
        ? `This live round runs once and its result goes to ${company} only.`
        : `Each challenge can be taken once. The score goes on your portfolio and to ${company} when you apply.`,
    },
  ];

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) return;
        setAgreed(false);
        setCameraOn(false);
      }}
    >
      <DialogTrigger asChild>
        <Button className="h-10 w-full px-5 text-sm sm:w-auto">
          Start · {minutes} min
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:flex sm:h-[min(44rem,calc(100dvh-2rem))] sm:max-w-3xl sm:flex-col sm:overflow-hidden">
        <DialogHeader className="shrink-0 border-b border-border p-6 pr-12">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Before you start
          </p>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {title}
          </DialogTitle>
          <DialogDescription>
            {minutes} minutes · {language ?? "Written answer"} · Read this once; the clock
            is not running yet.
          </DialogDescription>
        </DialogHeader>

        {/* The scroll sits outside the columns: columns with a fixed height
            spill sideways instead of down. */}
        <div className="sm:min-h-0 sm:flex-1 sm:overflow-y-auto">
          <ul className="gap-8 p-6 sm:columns-2">
            {rules.map((rule) => (
              <li
                key={rule.title}
                className="mb-5 flex break-inside-avoid gap-3.5 last:mb-0"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary">
                  <rule.icon className="size-4 text-foreground/70" aria-hidden />
                </span>
                <span className="text-sm leading-relaxed text-foreground/80">
                  <span className="block font-semibold text-foreground">
                    {rule.title}
                  </span>
                  {rule.body}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {!aiAllowed && <CameraCheck onChange={setCameraOn} />}

        <form
          action={startChallenge}
          // The click on Start is what lets the page go full screen.
          onSubmit={() => {
            if (!aiAllowed && document.fullscreenEnabled && !document.fullscreenElement)
              void document.documentElement.requestFullscreen().catch(() => {});
          }}
          className="shrink-0 space-y-4 border-t border-border bg-secondary/40 px-6 py-5"
        >
          <input type="hidden" name="challengeId" value={challengeId} />
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              name="agreed"
              value="1"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              I have read the rules and I am ready. Start the {minutes}-minute clock now.
            </span>
          </label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-10 px-5 text-sm">
                Not now
              </Button>
            </DialogClose>
            <PendingButton pendingText="Starting…" disabled={!ready}>
              Start the challenge
            </PendingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// The camera has to be on before a proctored test can start. The preview
// shows the candidate what the company will see.
function CameraCheck({ onChange }: { onChange: (on: boolean) => void }) {
  const [state, setState] = useState<"idle" | "starting" | "on" | "denied">("idle");
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);

  // Closed while the browser was still asking: whatever stream comes back
  // afterwards is stopped instead of left running.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      stopCamera(stream.current);
      stream.current = null;
    };
  }, []);

  async function turnOn() {
    setState("starting");
    try {
      const next = await openCamera();
      if (!open.current) {
        stopCamera(next);
        return;
      }
      stopCamera(stream.current);
      stream.current = next;
      if (video.current) video.current.srcObject = stream.current;
      setState(cameraLive(stream.current) ? "on" : "denied");
      onChange(cameraLive(stream.current));
    } catch {
      setState("denied");
      onChange(false);
    }
  }

  return (
    <section className="flex shrink-0 items-center gap-4 border-t border-border px-6 py-4">
      <span className="relative grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#0f1117] ring-1 ring-border">
        <video
          ref={video}
          autoPlay
          muted
          playsInline
          aria-label="Camera preview"
          className={cn(
            "size-full -scale-x-100 object-cover",
            state !== "on" && "hidden",
          )}
        />
        {state !== "on" && <CameraOff className="size-6 text-white/40" aria-hidden />}
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-semibold">
          {state === "on" ? "Camera is on" : "Camera check"}
        </p>
        <p className="mt-0.5 leading-relaxed text-muted-foreground">
          {state === "on"
            ? "Keep your face in view for the whole test."
            : state === "denied"
              ? "The camera is blocked. Allow it in your browser's site settings, then try again."
              : "Turn your camera on to start. It is needed for this test."}
        </p>
        {state !== "on" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2.5 h-9 px-3.5 text-sm"
            disabled={state === "starting"}
            onClick={turnOn}
          >
            <Camera data-icon="inline-start" />
            {state === "starting" ? "Waiting for permission…" : "Turn camera on"}
          </Button>
        )}
      </div>
    </section>
  );
}
