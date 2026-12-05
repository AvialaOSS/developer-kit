import { cn } from "@aviala-design/spiral";
import type { ReactNode } from "react";

export type ShowcaseCardProps = {
  title: string;
  description?: string;
  /** Small meta pill in the top-right of the card head. */
  tag?: string;
  children: ReactNode;
  className?: string;
  stageClassName?: string;
  align?: "center" | "start";
};

/**
 * Studio card: a compact meta bar over a dot-grid stage. The stage is the
 * interactive canvas — demos should render here with generous breathing room.
 */
export function ShowcaseCard({
  title,
  description,
  tag,
  children,
  className,
  stageClassName,
  align = "center",
}: ShowcaseCardProps) {
  return (
    <section
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm",
        className
      )}
    >
      <header className="flex items-start justify-between gap-3 border-b border-border/70 px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-[13px] font-medium tracking-tight text-foreground">
            {title}
          </h3>
          {description ? (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {tag ? (
          <span className="mt-0.5 shrink-0 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            {tag}
          </span>
        ) : null}
      </header>
      <div
        className={cn(
          "studio-stage flex min-h-28 flex-1 justify-center p-6",
          align === "start" ? "items-start" : "items-center",
          stageClassName
        )}
      >
        {children}
      </div>
    </section>
  );
}