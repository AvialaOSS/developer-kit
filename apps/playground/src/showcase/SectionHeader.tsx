import type { ReactNode } from "react";

export type SectionHeaderProps = {
  kicker: string;
  title: ReactNode;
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
    <header className="studio-section-header">
      <div className="studio-section-header__copy">
        <p className="studio-kicker">{kicker}</p>
        <h2 className="studio-section-header__title">{title}</h2>
        <p className="studio-section-header__desc">{description}</p>
      </div>
      {meta ? (
        <span className="studio-section-header__meta">{meta}</span>
      ) : null}
    </header>
  );
}
