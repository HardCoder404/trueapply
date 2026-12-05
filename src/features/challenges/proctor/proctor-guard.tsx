"use client";

import { Camera, CameraOff, LogOut, Maximize, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProctorLeave } from "@/db/schema";
import { cn } from "@/lib/utils";

import { recordFrame, recordLeave } from "../actions";
import { proctorStrikeLimit } from "../proctoring";
import { cameraLive, motionBetween, openCamera, stopCamera, takeStill } from "./camera";
import { saveAttempt } from "./save";

// The camera is checked this often; a frame is kept when the picture moved
// this much, and at least once a minute.
const checkEveryMs = 3000;
const keepAboveMotion = 12;
const keepAtLeastEveryMs = 60_000;

const leaveCopy: Record<ProctorLeave, string> = {
  tab: "You switched to another tab.",
  window: "You switched to another window.",
  fullscreen: "You left full screen.",
  exit: "You left the test.",
};

type CameraState = "starting" | "on" | "off";

const noop = () => () => {};

export function ProctorGuard({
  challengeId,
  title,
  backHref,
  initialStrikes,
  children,
}: {
  challengeId: string;
  title: string;
  backHref: string;
  initialStrikes: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [strikes, setStrikes] = useState(initialStrikes);
  const [camera, setCamera] = useState<CameraState>("starting");
  const [fullscreen, setFullscreen] = useState(true);
  const [warning, setWarning] = useState<ProctorLeave | null>(null);
  const [ending, setEnding] = useState(initialStrikes >= proctorStrikeLimit);
  const [confirmExit, setConfirmExit] = useState(false);

  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const kept = useRef<{ grey: Uint8ClampedArray | null; at: number }>({
    grey: null,
    at: 0,
  });
  // Away: a leave was counted and the candidate has not come back yet.
  // Leaving: the page itself is going (reload, Exit), so nothing counts.
  const state = useRef({ away: false, leaving: false, ending: false, armed: false });

  const canFullscreen = typeof document !== "undefined" && document.fullscreenEnabled;
  // The bar and the overlays go straight into <body>, above the site header.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  const submitAttempt = useCallback(() => {
    state.current.ending = true;
    setEnding(true);
    setWarning(null);
    document.querySelector<HTMLFormElement>("form[data-attempt-form]")?.requestSubmit();
  }, []);

  const leave = useCallback(
    async (kind: ProctorLeave) => {
      const now = state.current;
      if (!now.armed || now.away || now.leaving || now.ending) return;
      now.away = true;
      setWarning(kind);
      const result = await recordLeave({ challengeId, kind });
      if (!result) return;
      setStrikes(result.strikes);
      if (result.strikes >= proctorStrikeLimit) submitAttempt();
    },
    [challengeId, submitAttempt],
  );

  // Camera: on for the whole attempt, shown in the bar.
  // Each request for the camera gets a number. A stream that arrives after a
  // newer request, or after the test page went away, is stopped at once, so
  // no camera is ever left running without the page holding it.
  const request = useRef(0);

  const releaseCamera = useCallback(() => {
    request.current += 1;
    stopCamera(stream.current);
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);

  const startCamera = useCallback(async () => {
    const mine = ++request.current;
    setCamera("starting");
    try {
      const next = await openCamera();
      if (mine !== request.current) {
        stopCamera(next);
        return;
      }
      stopCamera(stream.current);
      stream.current = next;
      next.getVideoTracks().forEach((track) => {
        track.onended = () => setCamera("off");
      });
      if (video.current) video.current.srcObject = next;
      setCamera("on");
    } catch {
      if (mine === request.current) setCamera("off");
    }
  }, []);

  useEffect(() => {
    // Opening the camera on arrival; its state lands through the callbacks.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void startCamera();
    return releaseCamera;
  }, [startCamera, releaseCamera]);

  // Once the test page is gone for good (submitted, ended, Exit or any other
  // way out), the window leaves full screen. Checked a moment later, because
  // React may take the page down and put it straight back while developing.
  useEffect(
    () => () => {
      setTimeout(() => {
        if (document.querySelector("[data-proctor-bar]")) return;
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      }, 0);
    },
    [],
  );

  // A still every few seconds; kept when the picture changed or a minute
  // has passed since the last one.
  useEffect(() => {
    const id = setInterval(() => {
      if (!video.current || !cameraLive(stream.current) || state.current.ending) return;
      const still = takeStill(video.current);
      if (!still) return;
      const motion = motionBetween(kept.current.grey, still.grey);
      const now = Date.now();
      if (motion < keepAboveMotion && now - kept.current.at < keepAtLeastEveryMs) return;
      kept.current = { grey: still.grey, at: now };
      void recordFrame({ challengeId, motion, image: still.image });
    }, checkEveryMs);
    return () => clearInterval(id);
  }, [challengeId]);

  // Leaving: another tab, another window, or out of full screen.
  useEffect(() => {
    const comeBack = () => {
      const inFull = !canFullscreen || !!document.fullscreenElement;
      if (document.visibilityState === "visible" && document.hasFocus() && inFull)
        state.current.away = false;
    };
    const onVisibility = () => (document.hidden ? void leave("tab") : comeBack());
    const onBlur = () => void leave("window");
    const onFullscreen = () => {
      const inFull = !!document.fullscreenElement;
      setFullscreen(inFull);
      if (inFull) {
        state.current.armed = true;
        comeBack();
      } else void leave("fullscreen");
    };
    const onLeaving = () => (state.current.leaving = true);

    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", comeBack);
    window.addEventListener("pagehide", onLeaving);
    window.addEventListener("beforeunload", onLeaving);

    // Arrived already in full screen (from Start), or on a device without it.
    const inFull = !!document.fullscreenElement;
    // Read once on arrival; later changes come through the listeners.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFullscreen(inFull || !canFullscreen);
    state.current.armed = inFull || !canFullscreen;

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", comeBack);
      window.removeEventListener("pagehide", onLeaving);
      window.removeEventListener("beforeunload", onLeaving);
    };
  }, [canFullscreen, leave]);

  // The site's own links are out of reach during the test, keyboard included.
  useEffect(() => {
    const header = document.querySelector("header[data-site-header]");
    header?.setAttribute("inert", "");
    return () => header?.removeAttribute("inert");
  }, []);

  async function backToTest() {
    try {
      if (canFullscreen && !document.fullscreenElement)
        await document.documentElement.requestFullscreen();
      state.current.armed = true;
      state.current.away = false;
      setWarning(null);
    } catch {
      // The browser refused; the button stays for another try.
    }
  }

  async function exitTest() {
    setConfirmExit(false);
    if (strikes + 1 >= proctorStrikeLimit) {
      state.current.away = false;
      state.current.armed = true;
      await leave("exit");
      return;
    }
    const now = state.current;
    now.leaving = true;
    await Promise.all([recordLeave({ challengeId, kind: "exit" }), saveAttempt()]);
    releaseCamera();
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    router.push(backHref);
  }

  // Submitted, by the candidate or by the clock: the test is over, so the
  // camera goes off and leaving no longer counts.
  const onSubmitted = () => {
    state.current.ending = true;
    releaseCamera();
  };

  const left = proctorStrikeLimit - strikes;
  const blocked = ending || camera === "off" || warning !== null || !fullscreen;

  return (
    <>
      <div
        className={cn("contents", blocked && "[&>*]:blur-md [&>*]:select-none")}
        onSubmitCapture={onSubmitted}
      >
        {children}
      </div>

      {mounted &&
        createPortal(
          <>
            {/* Over the site header: a test has no way out but Exit. */}
            <div
              data-proctor-bar
              className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between gap-3 border-b bg-background px-4 sm:px-6"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-lg font-bold tracking-tight">.TrueApply</span>
                <span className="hidden items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground sm:inline-flex">
                  <ShieldAlert className="size-3.5" aria-hidden />
                  Proctored test
                </span>
                <span className="hidden truncate text-sm text-muted-foreground lg:inline">
                  {title}
                </span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <span
                  className={cn(
                    "flex h-8 items-center gap-2 rounded-full px-2.5 text-xs font-semibold",
                    strikes === 0
                      ? "bg-secondary text-foreground"
                      : "bg-red-50 text-red-600 ring-1 ring-red-200",
                  )}
                  title="Leaving full screen, another tab or another window is a warning. The third ends the test."
                >
                  <span className="hidden sm:inline">Warnings</span>
                  <span
                    className="flex gap-1"
                    aria-label={`${strikes} of ${proctorStrikeLimit}`}
                  >
                    {Array.from({ length: proctorStrikeLimit }, (_, index) => (
                      <span
                        key={index}
                        className={cn(
                          "size-2 rounded-full",
                          index < strikes ? "bg-red-500" : "bg-foreground/15",
                        )}
                      />
                    ))}
                  </span>
                </span>
                <span className="relative h-9 w-12 overflow-hidden rounded-lg bg-black ring-1 ring-border">
                  <video
                    ref={video}
                    autoPlay
                    muted
                    playsInline
                    aria-label="Your camera"
                    className="size-full -scale-x-100 object-cover"
                  />
                  <span
                    className={cn(
                      "absolute top-1 right-1 size-1.5 rounded-full",
                      camera === "on" ? "animate-pulse bg-red-500" : "bg-white/40",
                    )}
                    aria-hidden
                  />
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 px-3 text-sm"
                  onClick={() => setConfirmExit(true)}
                  disabled={ending}
                >
                  <LogOut data-icon="inline-start" />
                  Exit
                </Button>
              </div>
            </div>

            {blocked && (
              <div className="fixed inset-x-0 top-16 bottom-0 z-40 grid place-items-center bg-background/70 p-4">
                <div
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="proctor-title"
                  className="w-full max-w-md rounded-3xl border border-border bg-card p-6 text-center shadow-lift"
                >
                  {ending ? (
                    <>
                      <ShieldAlert className="mx-auto size-10 text-red-500" aria-hidden />
                      <h2 id="proctor-title" className="mt-3 text-lg font-semibold">
                        Your test has ended
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        You left the test {proctorStrikeLimit} times. Your code is being
                        submitted as it stands, and the company will see why the test
                        ended.
                      </p>
                    </>
                  ) : camera === "off" ? (
                    <>
                      <CameraOff className="mx-auto size-10 text-red-500" aria-hidden />
                      <h2 id="proctor-title" className="mt-3 text-lg font-semibold">
                        Turn your camera back on
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        This test needs your camera on the whole time. Allow camera access
                        in your browser, then try again. The clock is still running.
                      </p>
                      <Button
                        type="button"
                        className="mt-5 h-10 px-5"
                        onClick={startCamera}
                      >
                        <Camera data-icon="inline-start" />
                        Turn camera on
                      </Button>
                    </>
                  ) : warning ? (
                    <>
                      <span className="mx-auto grid size-12 place-items-center rounded-full bg-red-50 text-xl font-bold text-red-600 tabular-nums">
                        {strikes}/{proctorStrikeLimit}
                      </span>
                      <h2 id="proctor-title" className="mt-3 text-lg font-semibold">
                        Warning {strikes} of {proctorStrikeLimit}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {leaveCopy[warning]} This is recorded for the company.{" "}
                        {left === 1
                          ? "One more time and the test ends and your code is submitted."
                          : `${left} more times and the test ends.`}
                      </p>
                      <Button
                        type="button"
                        className="mt-5 h-10 px-5"
                        onClick={backToTest}
                      >
                        <Maximize data-icon="inline-start" />
                        Back to the test
                      </Button>
                    </>
                  ) : (
                    <>
                      <Maximize className="mx-auto size-10 text-primary" aria-hidden />
                      <h2 id="proctor-title" className="mt-3 text-lg font-semibold">
                        This test runs in full screen
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Stay in full screen until you submit. Leaving it, or switching tab
                        or window, is a warning; the third ends the test. The clock is
                        running.
                      </p>
                      <Button
                        type="button"
                        className="mt-5 h-10 px-5"
                        onClick={backToTest}
                      >
                        <Maximize data-icon="inline-start" />
                        Enter full screen
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
          </>,
          document.body,
        )}

      <Dialog open={confirmExit} onOpenChange={setConfirmExit}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Exit the test?
            </DialogTitle>
            <DialogDescription className="leading-relaxed">
              {strikes + 1 >= proctorStrikeLimit
                ? "This would be your last warning: exiting now ends the test and submits your code as it stands."
                : `Exiting counts as leaving the test (warning ${strikes + 1} of ${proctorStrikeLimit}). Your code is saved and the clock keeps running; you can come back before time is up.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-10 px-5 text-sm">
                Stay in the test
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              className="h-10 px-5 text-sm"
              onClick={exitTest}
            >
              {strikes + 1 >= proctorStrikeLimit ? "End and submit" : "Exit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
