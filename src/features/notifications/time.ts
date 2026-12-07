const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

function startOfDay(time: number) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

// "Just now", "12 min ago", "3 h ago", "2 d ago", then the date itself.
export function timeAgo(date: Date, now: number) {
  const gone = Math.max(0, now - date.getTime());
  if (gone < minute) return "Just now";
  if (gone < hour) return `${Math.floor(gone / minute)} min ago`;
  if (gone < day) return `${Math.floor(gone / hour)} h ago`;
  if (gone < 7 * day) return `${Math.floor(gone / day)} d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

// The heading a notification sits under in the panel.
export function dayGroup(date: Date, now: number) {
  const today = startOfDay(now);
  const time = date.getTime();
  if (time >= today) return "Today";
  if (time >= today - day) return "Yesterday";
  if (time >= today - 6 * day) return "This week";
  return "Earlier";
}
