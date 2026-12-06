import { cn } from "@aviala-design/spiral";
import type { ReactNode } from "react";

export type ShowcaseCardProps = {
  title: string;
  description?: string;
  /** Small meta pill in the top-right of the card head. */
  tag?: string;
  children: ReactNode;
  /** Column span in the surrounding Studio grid. */
  span?: "full" | 2 | 3 | 4;
  /** Extra stage height for denser demos. */
  tall?: boolean;
  align?: "center" | "start";
};

/**
 * Studio card: a compact meta bar over a dot-grid stage. The stage is the
 * interactive canvas — demos render here with generous breathing room.
 */
export function ShowcaseCard({
  title,
  description,
  tag,
  children,
  span,
  tall = false,
  align = "center",
}: ShowcaseCardProps) {
  return (
    <section className="studio-card" data-span={span}>
      <header className="studio-card__head">
        <div className="studio-card__heading">
          <h3 className="studio-card__title">{title}</h3>
          {description ? (
            <p className="studio-card__desc">{description}</p>
          ) : null}
        </div>
        {tag ? <span className="studio-card__tag">{tag}</span> : null}
      </header>
      <div
        className={cn(
          "studio-card__stage studio-stage",
          tall && "studio-card__stage--tall"
        )}
        data-align={align}
      >
        {children}
      </div>
    </section>
  );
}
