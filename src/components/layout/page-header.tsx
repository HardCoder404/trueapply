import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const pill =
  "inline-flex h-7 shrink-0 items-center rounded-full bg-accent px-3 text-xs font-semibold text-accent-foreground";

// The small purple pill the reference uses above headings. Doubles as a section
// label (`as="h2"`) so the aria-labelledby wiring on sections keeps working.
export function Eyebrow({
  as: Tag = "span",
  id,
  className,
  children,
}: {
  as?: "span" | "p" | "h2" | "h3";
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag id={id} className={cn(pill, className)}>
      {children}
    </Tag>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-x-8 gap-y-5",
        className,
      )}
    >
      <div className="max-w-2xl min-w-0">
        <Eyebrow as="p">{eyebrow}</Eyebrow>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        {description && (
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-11 items-center gap-1.5 rounded-full pr-4 pl-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <span className="grid size-8 place-items-center rounded-full bg-secondary">
        <ArrowLeft className="size-4" />
      </span>
      <span className="truncate">{children}</span>
    </Link>
  );
}

// Section header row inside a page: pill label on the left, optional actions on the right.
export function SectionHeader({
  id,
  label,
  actions,
  className,
}: {
  id?: string;
  label: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <Eyebrow as="h2" id={id}>
        {label}
      </Eyebrow>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
