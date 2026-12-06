import { Badge } from "@/components/ui/badge";

export function CoachHeading() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <Badge className="h-7 px-3 font-semibold">Career coach</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Career advice from your <span className="text-gradient-hero">real scores</span>.
        </h1>
      </div>
      <p className="max-w-sm text-sm text-muted-foreground">
        Ask about jobs, pay or what to learn next. The coach checks the open roles here
        and your verified challenge scores before it answers.
      </p>
    </div>
  );
}
