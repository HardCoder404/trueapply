import { Badge } from "@/components/ui/badge";

export function CoachHeading() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <Badge className="h-7 px-3 font-semibold">Career coach</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Advice with <span className="text-gradient-hero">receipts</span>.
        </h1>
      </div>
      <p className="max-w-sm text-sm text-muted-foreground">
        An agent that searches live roles and reads your verified scores before it
        answers, and shows you what it used.
      </p>
    </div>
  );
}
