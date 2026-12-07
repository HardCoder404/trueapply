import { describe, expect, it } from "vitest";

import { introScript } from "@/components/intro/intro-script";

// The intro script is inlined as a string, so it must run on its own. These
// tests run it against small stand-ins for the browser globals it touches.
function run({ seen = false, webdriver = false, path = "/", reducedMotion = true } = {}) {
  const store = new Map<string, string>(seen ? [["trueapply-intro", "1"]] : []);
  const dataset: Record<string, string> = {};
  const timers: number[] = [];
  const node = {
    animate: () => ({ finish() {} }),
    addEventListener() {},
    removeEventListener() {},
    getAnimations: () => [],
  };
  const document = {
    documentElement: { dataset },
    getElementById: (id: string) =>
      id === "intro"
        ? { ...node, querySelector: () => node, querySelectorAll: () => [node, node] }
        : null,
  };
  const globals = {
    document,
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
    navigator: { webdriver },
    location: { pathname: path },
    matchMedia: () => ({ matches: reducedMotion }),
    window: {
      setTimeout: (_fn: () => void, ms: number) => timers.push(ms),
      addEventListener() {},
      removeEventListener() {},
    },
  };
  new Function(...Object.keys(globals), introScript)(...Object.values(globals));
  return { dataset, store, timers };
}

describe("entry intro script", () => {
  it("plays on the first page of a visit and remembers it", () => {
    const result = run();
    expect(result.dataset.intro).toBe("play");
    expect(result.store.get("trueapply-intro")).toBe("1");
  });

  it("does not play again in the same visit", () => {
    expect(run({ seen: true }).dataset.intro).toBeUndefined();
  });

  it("skips automated browsers and the proctored test page", () => {
    expect(run({ webdriver: true }).dataset.intro).toBeUndefined();
    expect(run({ path: "/challenges/abc" }).dataset.intro).toBeUndefined();
  });

  it("only fades out when reduced motion is on", () => {
    expect(run({ reducedMotion: true }).timers).toEqual([900]);
  });
});
