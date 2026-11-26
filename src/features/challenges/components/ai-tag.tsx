// Marks a score earned on the AI-allowed track, where the grade is about
// review and judgment rather than unaided writing.
export function AiTag() {
  return (
    <span
      title="Earned on a task where AI tools were allowed"
      className="rounded-full border border-current/30 px-1.5 text-[10px] leading-4 font-bold tracking-wide"
    >
      AI<span className="sr-only"> tools allowed</span>
    </span>
  );
}
