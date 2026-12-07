const dayMs = 86_400_000;

export function lakhsToInr(lakhs: number) {
  return Math.round(lakhs * 100_000);
}

export function inrToLakhs(inr: number) {
  return inr / 100_000;
}

export function formatLakhs(inr: number) {
  const lakhs = inrToLakhs(inr);
  return `₹${Number(lakhs.toFixed(2))}L`;
}

export function formatSalaryRange(min: number, max: number) {
  return `${formatLakhs(min)} – ${formatLakhs(max)}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatDate(date: Date) {
  return dateFormatter.format(date);
}

const dayFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

// "20 Nov", for chart axes where the year is noise.
export function formatDay(date: Date) {
  return dayFormatter.format(date);
}

// Hours under two days, days after that.
export function formatHours(hours: number | null) {
  if (hours == null) return "—";
  return hours < 48 ? `${Math.round(hours)} h` : `${Math.round(hours / 24)} d`;
}

export function daysBetween(from: Date, to: Date) {
  return Math.ceil((to.getTime() - from.getTime()) / dayMs);
}

export function daysSince(date: Date, now = new Date()) {
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / dayMs));
}

export function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 60)
    .replace(/-$/, "");
}

// "razorpay.com" from "https://www.razorpay.com/careers".
export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// Years of experience a role asks for: "Fresher", "2–5 yrs", "8+ yrs".
export function experienceRange(min: number, max: number | null) {
  if (max === 0) return "Fresher";
  if (max == null) return min === 0 ? "Any experience" : `${min}+ yrs`;
  return `${min}–${max} yrs`;
}
