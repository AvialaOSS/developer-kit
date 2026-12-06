import type { ReactNode } from "react";
import { SectionHeader } from "../SectionHeader";

export type PageShellProps = {
  /** Category kicker, e.g. "信息展示 · Information display". */
  kicker: string;
  /** English component name. */
  name: string;
  /** Chinese component label. */
  zh: string;
  description: string;
  /** Marks components that run on the UI SDK core. */
  uiSdk?: boolean;
  children: ReactNode;
};

/**
 * Every component page shares the same frame: one SectionHeader with the
 * category, bilingual title and a one-line description, then the page's
 * ShowcaseCards in the standard Studio grid.
 */
export function PageShell({
  kicker,
  name,
  zh,
  description,
  uiSdk,
  children,
}: PageShellProps) {
  return (
    <div>
      <SectionHeader
        kicker={kicker}
        title={
          <>
            {name}
            <span className="studio-title-zh">{zh}</span>
          </>
        }
        description={description}
        meta={uiSdk ? "UI SDK" : undefined}
      />
      <div className="studio-grid">{children}</div>
    </div>
  );
}
