const steps = [2, 4, 6, 8, 10, 20, 40, 60, 80, 100];

// The top of a count axis: the next round number whose half is round too, so
// the middle gridline never lands on 2.5.
export function niceMax(value: number) {
  if (value <= 0) return 4;
  let scale = 1;
  while (value > 100 * scale) scale *= 10;
  return (steps.find((step) => step * scale >= value) ?? 100) * scale;
}

export const share = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 100) : 0;
