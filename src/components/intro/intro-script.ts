// Runs inline, straight after the intro markup and before the page paints.
// It decides whether this visit sees the intro, then drives every step with
// the Web Animations API. It only animates nodes and sets attributes on
// <html>, so React hydration never sees a difference.
//
// The function is serialised with toString(), so it must not reference
// anything outside its own body.
function runIntro() {
  const root = document.documentElement;
  const el = document.getElementById("intro");
  if (!el) return;

  try {
    if (sessionStorage.getItem("trueapply-intro")) return;
    sessionStorage.setItem("trueapply-intro", "1");
  } catch {
    return;
  }
  // Automated browsers and the proctored test page go straight in.
  if (navigator.webdriver || location.pathname.startsWith("/challenges/")) {
    return;
  }
  root.dataset.intro = "play";

  const OUT = "cubic-bezier(.16,1,.3,1)";
  const IN_OUT = "cubic-bezier(.65,0,.35,1)";
  const one = (selector: string) => el.querySelector(selector) as HTMLElement;
  const all = (selector: string) =>
    Array.from(el.querySelectorAll(selector)) as HTMLElement[];
  const play = (
    node: Element,
    frames: Keyframe[],
    duration: number,
    delay = 0,
    easing = OUT,
    fill: FillMode = "both",
  ) => node.animate(frames, { duration, delay, easing, fill });
  const fade = (nodes: Element[], at: number, duration = 350) =>
    nodes.forEach((node) =>
      play(node, [{ opacity: 1 }, { opacity: 0 }], duration, at, "ease", "forwards"),
    );
  const pop = (node: Element, at: number) =>
    play(
      node,
      [
        { transform: "scale(0)", opacity: 0 },
        { transform: "scale(1.08)", opacity: 1, offset: 0.6 },
        { transform: "none", opacity: 1 },
      ],
      450,
      at,
    );

  const wm = one(".intro-wm");
  const dot = one(".intro-dot");
  const tag = one(".intro-tag");
  const bg = one(".intro-bg");
  const fx = one(".intro-fx");
  const left = one(".intro-half-l");
  const right = one(".intro-half-r");
  const top = one(".intro-top");
  const glow = one(".intro-aura");
  const rays = one(".intro-rays");
  const chips = all(".intro-chip");
  const shield = [left, right, top];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
  let leaving = false;

  function leave() {
    if (leaving) return;
    leaving = true;
    el!.removeEventListener("click", skip);
    window.removeEventListener("keydown", skip);
    play(
      fx,
      [{ opacity: getComputedStyle(fx).opacity }, { opacity: 0 }],
      240,
      0,
      "ease",
      "forwards",
    );
    play(
      tag,
      [{ opacity: getComputedStyle(tag).opacity }, { opacity: 0 }],
      240,
      0,
      "ease",
      "forwards",
    );

    // Fly into the header logo when one is on screen, otherwise fade out.
    const target = Array.from(
      document.querySelectorAll<HTMLElement>("[data-wordmark]"),
    ).find((node) => {
      const box = node.getBoundingClientRect();
      return box.width > 0 && box.bottom > 0 && box.top < innerHeight / 3;
    });
    const targetDot = target?.querySelector("[data-wordmark-dot]");
    let length = 720;
    if (target && targetDot && !reduce) {
      const a = wm.getBoundingClientRect();
      const from = dot.getBoundingClientRect();
      const to = targetDot.getBoundingClientRect();
      const scale = to.width / from.width;
      const dx = to.left - a.left - (from.left - a.left) * scale;
      const dy = to.top - a.top - (from.top - a.top) * scale;
      play(
        wm,
        [
          { transform: "none" },
          { transform: `translate(${dx}px,${dy}px) scale(${scale})` },
        ],
        780,
        100,
        "cubic-bezier(.75,0,.2,1)",
        "forwards",
      );
      play(bg, [{ opacity: 1 }, { opacity: 0 }], 560, 320, "ease", "forwards");
      // Hide the real logo only while the copy flies onto it.
      play(target, [{ opacity: 0 }, { opacity: 0 }], 880, 0, "linear", "none");
      length = 900;
    } else {
      play(
        wm,
        [
          { opacity: 1, filter: "blur(0)" },
          { opacity: 0, filter: "blur(6px)" },
        ],
        460,
        0,
        IN_OUT,
        "forwards",
      );
      play(bg, [{ opacity: 1 }, { opacity: 0 }], 520, 200, "ease", "forwards");
    }
    window.setTimeout(() => {
      root.dataset.intro = "done";
    }, length);
  }

  function skip() {
    if (leaving) return;
    timers.forEach(clearTimeout);
    el!.getAnimations({ subtree: true }).forEach((animation) => animation.finish());
    shield.forEach((node) =>
      play(node, [{ opacity: 0 }, { opacity: 0 }], 1, 0, "linear", "forwards"),
    );
    leave();
  }
  el.addEventListener("click", skip);
  window.addEventListener("keydown", skip);

  if (reduce) {
    play(fx, [{ opacity: 0 }, { opacity: 0 }], 1, 0, "linear", "forwards");
    later(leave, 900);
    return;
  }

  const fs = parseFloat(getComputedStyle(wm).fontSize);
  const height = fs * 3.3;
  const width = (height * 32) / 38;
  const chipBox = chips[1].getBoundingClientRect();
  const chipX = (chipBox.left + chipBox.right) / 2 - innerWidth / 2;

  // The two chips appear, each fires its half of the shield.
  chips.forEach((chip, i) => {
    pop(chip, i * 120);
    play(
      chip,
      [
        { transform: "none" },
        { transform: "scale(.9)", offset: 0.3 },
        { transform: "none" },
      ],
      300,
      330 + i * 120,
      "ease",
      "forwards",
    );
  });
  [left, right].forEach((half, i) => {
    const side = i ? 1 : -1;
    play(
      half,
      [
        {
          opacity: 0,
          transform: `translateX(${side * chipX}px) rotate(${side * 20}deg) scale(.6)`,
        },
        {
          opacity: 1,
          transform: `translateX(${side * 0.3 * fs}px) rotate(${side * 3}deg)`,
          offset: 0.75,
        },
        { opacity: 1, transform: "none" },
      ],
      800,
      350 + i * 120,
      "cubic-bezier(.2,.8,.2,1)",
    );
  });
  all(".intro-streak").forEach((streak, i) =>
    play(
      streak,
      [
        { transform: "scaleX(0)", opacity: 1 },
        { transform: "none", opacity: 0.9, offset: 0.6 },
        { transform: "none", opacity: 0 },
      ],
      800,
      350 + i * 120,
    ),
  );

  // They meet: light down the seam, sparks, rings, rays, then the tick.
  const join = 1270;
  fade(chips, join - 350);
  [left, right].forEach((half, i) =>
    play(
      half,
      [
        { transform: "none" },
        { transform: `translateX(${i ? 3 : -3}px) scale(1.03)`, offset: 0.25 },
        { transform: "none" },
      ],
      320,
      join,
      "ease",
      "forwards",
    ),
  );
  play(
    one(".intro-seam"),
    [
      { strokeDashoffset: 1, opacity: 1 },
      { strokeDashoffset: 0, opacity: 1, offset: 0.45 },
      { strokeDashoffset: 0, opacity: 0 },
    ],
    650,
    join,
    OUT,
  );
  all(".intro-spark").forEach((spark) => {
    const angle = Number(spark.dataset.a);
    const reach = Number(spark.dataset.r) * fs;
    play(
      spark,
      [
        { transform: "none", opacity: 0 },
        { transform: "none", opacity: 1, offset: 0.05 },
        {
          transform: `translate(${Math.cos(angle) * reach}px,${Math.sin(angle) * reach}px) scale(.3)`,
          opacity: 0,
        },
      ],
      Number(spark.dataset.t),
      join + 40,
    );
  });
  all(".intro-ring").forEach((ring, i) =>
    play(
      ring,
      [
        { transform: "scale(1)", opacity: 0.8 },
        { transform: "scale(2.6)", opacity: 0 },
      ],
      750,
      join + 40 + i * 160,
      OUT,
      "forwards",
    ),
  );
  play(
    glow,
    [
      { opacity: 0, transform: "scale(.6)" },
      { opacity: 1, transform: "none" },
    ],
    700,
    join,
  );
  play(
    rays,
    [
      { opacity: 0, transform: "scale(.6)" },
      { opacity: 1, transform: "rotate(35deg)" },
    ],
    1700,
    join,
  );
  all(".intro-glyph").forEach((glyph) =>
    play(glyph, [{ opacity: 0.95 }, { opacity: 0 }], 220, join + 120, "ease", "forwards"),
  );
  play(
    one(".intro-tick"),
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    480,
    join + 260,
    IN_OUT,
  );
  play(
    one(".intro-sheen"),
    [{ transform: "none" }, { transform: "translateX(46px)" }],
    800,
    join + 700,
    "ease-in-out",
  );
  shield.forEach((node) =>
    play(
      node,
      [
        { transform: "none" },
        { transform: "scale(1.04)", offset: 0.5 },
        { transform: "none" },
      ],
      650,
      join + 750,
      "ease-in-out",
      "forwards",
    ),
  );

  // The shield dives into the dot and the name slides out.
  const out = join + 1500;
  fade([rays, glow], out - 150, 400);
  later(() => {
    // The dot is still squashed by its landing animation, which keeps its
    // bottom centre fixed, so take its size from layout.
    const box = left.getBoundingClientRect();
    const squashed = dot.getBoundingClientRect();
    const size = dot.offsetWidth;
    const x = (squashed.left + squashed.right) / 2 - (box.left + box.right) / 2;
    const y = squashed.bottom - size / 2 - (box.top + box.bottom) / 2;
    shield.forEach((node) => {
      play(
        node,
        [
          { transform: "none" },
          {
            transform: `translate(${x}px,${y}px) scale(${size / width},${size / height})`,
          },
        ],
        560,
        0,
        IN_OUT,
        "forwards",
      );
      play(node, [{ opacity: 1 }, { opacity: 0 }], 1, 560, "linear", "forwards");
    });
  }, out);
  play(
    dot,
    [
      { opacity: 0, transform: "scale(1.5,.6)" },
      { opacity: 1, transform: "scale(1.5,.6)", offset: 0.01 },
      { opacity: 1, transform: "none" },
    ],
    320,
    out + 560,
  );
  all(".intro-ch").forEach((ch, i) =>
    play(
      ch,
      [
        { opacity: 0, transform: "translateX(-.45em)" },
        { opacity: 1, transform: "none" },
      ],
      560,
      out + 580 + i * 34,
    ),
  );
  play(
    tag,
    [
      { opacity: 0, transform: "translateY(.7em)" },
      { opacity: 1, transform: "none" },
    ],
    650,
    out + 1000,
  );
  later(leave, out + 1600);
}

export const introScript = `(${runIntro.toString()})()`;
