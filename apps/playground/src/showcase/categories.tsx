import {
  GeneralCard,
  GeneralSetting,
  GeneralTodoList,
  SymbolAdd,
  SymbolInfinite,
  TimeAndDateDate,
} from "@aviala-design/icons";
import type { ReactNode } from "react";

export type StudioCategoryId =
  | "overview"
  | "actions"
  | "form"
  | "pickers"
  | "overlays"
  | "lists";

export type StudioCategory = {
  id: StudioCategoryId;
  label: string;
  description: string;
  count: number;
  icon: ReactNode;
};

/**
 * Sidebar taxonomy for the studio. `count` is the number of showcase cards in
 * that section — keep it in sync when adding or removing a card.
 */
export const STUDIO_CATEGORIES: StudioCategory[] = [
  {
    id: "overview",
    label: "Overview",
    description: "A curated first look at the Spiral v4 component language.",
    count: 7,
    icon: <SymbolInfinite width={15} height={15} aria-hidden />,
  },
  {
    id: "actions",
    label: "Actions",
    description: "Every way to commit an action, from primary to quiet.",
    count: 5,
    icon: <SymbolAdd width={15} height={15} aria-hidden />,
  },
  {
    id: "form",
    label: "Form Controls",
    description: "Inputs, toggles and validation on a shared token foundation.",
    count: 7,
    icon: <GeneralSetting width={15} height={15} aria-hidden />,
  },
  {
    id: "pickers",
    label: "Pickers & Selects",
    description: "Focused panels for choosing values, dates and colors.",
    count: 6,
    icon: <TimeAndDateDate width={15} height={15} aria-hidden />,
  },
  {
    id: "overlays",
    label: "Overlays",
    description: "Hints, panels and surfaces that layer above the page.",
    count: 6,
    icon: <GeneralCard width={15} height={15} aria-hidden />,
  },
  {
    id: "lists",
    label: "Lists & Tokens",
    description: "Structural rows and the raw tokens underneath the system.",
    count: 4,
    icon: <GeneralTodoList width={15} height={15} aria-hidden />,
  },
];