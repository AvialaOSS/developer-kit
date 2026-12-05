import { TooltipProvider } from "@aviala-design/spiral";
import { useState } from "react";
import type { StudioCategoryId } from "./showcase/categories";
import { StudioHeader } from "./showcase/StudioHeader";
import { StudioSidebar } from "./showcase/StudioSidebar";
import { ActionsSection } from "./showcase/sections/ActionsSection";
import { FormControlsSection } from "./showcase/sections/FormControlsSection";
import { ListsTokensSection } from "./showcase/sections/ListsTokensSection";
import { OverlaysSection } from "./showcase/sections/OverlaysSection";
import { OverviewSection } from "./showcase/sections/OverviewSection";
import { PickersSection } from "./showcase/sections/PickersSection";

function Section({ category }: { category: StudioCategoryId }) {
  switch (category) {
    case "actions":
      return <ActionsSection />;
    case "form":
      return <FormControlsSection />;
    case "pickers":
      return <PickersSection />;
    case "overlays":
      return <OverlaysSection />;
    case "lists":
      return <ListsTokensSection />;
    case "overview":
    default:
      return <OverviewSection />;
  }
}

export function App() {
  const [category, setCategory] = useState<StudioCategoryId>("overview");

  const selectCategory = (next: StudioCategoryId) => {
    setCategory(next);
    window.scrollTo(0, 0);
  };

  return (
    <TooltipProvider>
      <div className="studio-root">
        <StudioHeader />
        <div className="studio-body">
          <StudioSidebar value={category} onChange={selectCategory} />
          <main className="studio-main">
            <div className="studio-main__inner">
              <Section category={category} />
              <footer className="studio-footer">
                <span>Spiral v4 Studio · @aviala-design/spiral</span>
                <span className="studio-footer__meta">
                  UI SDK core · Aviala tokens
                </span>
              </footer>
            </div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}