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
      <div className="min-h-screen bg-background font-sans text-foreground antialiased">
        <StudioHeader />
        <div className="mx-auto w-full max-w-[1600px] lg:flex lg:items-start">
          <StudioSidebar value={category} onChange={selectCategory} />
          <main className="min-w-0 flex-1">
            <div className="mx-auto w-full max-w-5xl px-6 py-8 lg:py-10">
              <Section category={category} />
              <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5 text-[11px] text-muted-foreground">
                <span>Spiral v4 Studio · @aviala-design/spiral</span>
                <span className="font-mono">UI SDK core · Aviala tokens</span>
              </footer>
            </div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}