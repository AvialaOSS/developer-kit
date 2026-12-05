import type { ReactNode } from "react";

export type SectionHeaderProps = {
  kicker: string;
  title: string;
  description: string;
  meta?: ReactNode;
};

export function SectionHeader({
  kicker,
  title,
  description,
  meta,
}: SectionHeaderProps) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {kicker}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {meta ? (
        <span className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-[11px] text-muted-foreground">
          {meta}
        </span>
      ) : null}
    </header>
  );
}