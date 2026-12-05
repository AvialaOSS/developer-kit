import { cn, useTheme } from "@aviala-design/spiral";
import {
  STUDIO_CATEGORIES,
  type StudioCategory,
  type StudioCategoryId,
} from "./categories";

export type StudioSidebarProps = {
  value: StudioCategoryId;
  onChange: (id: StudioCategoryId) => void;
};

function ThemeSummary() {
  const { mode, density, presetId, presets } = useTheme();
  const preset = presets.find((item) => item.id === presetId);

  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        <span aria-hidden className="size-1.5 rounded-full bg-primary" />
        Live theme
      </div>
      <p className="mt-1.5 truncate text-xs font-medium text-foreground">
        {preset?.name ?? "Custom palette"}
      </p>
      <p className="mt-0.5 text-[11px] capitalize text-muted-foreground">
        {mode} · {density === "mobile-friendly" ? "Mobile" : "Default"}
      </p>
    </div>
  );
}

function DesktopNav({
  value,
  onChange,
}: StudioSidebarProps) {
  return (
    <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-56 shrink-0 flex-col overflow-y-auto border-r border-border bg-background/60 px-3 py-6 lg:flex">
      <p className="px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        Components
      </p>
      <nav aria-label="Showcase categories" className="mt-3 flex flex-col gap-0.5">
        {STUDIO_CATEGORIES.map((category) => (
          <CategoryButton
            key={category.id}
            category={category}
            active={value === category.id}
            onClick={() => onChange(category.id)}
          />
        ))}
      </nav>
      <div className="mt-auto pt-6">
        <ThemeSummary />
      </div>
    </aside>
  );
}

function CategoryButton({
  category,
  active,
  onClick,
}: {
  category: StudioCategory;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        active
          ? "bg-muted text-foreground"
          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
      )}
    >
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center",
          active
            ? "text-foreground"
            : "text-muted-foreground group-hover:text-foreground"
        )}
      >
        {category.icon}
      </span>
      <span className="truncate">{category.label}</span>
      <span
        className={cn(
          "ml-auto rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
          active
            ? "bg-background text-foreground"
            : "text-muted-foreground/70"
        )}
      >
        {category.count}
      </span>
    </button>
  );
}

function MobileNav({ value, onChange }: StudioSidebarProps) {
  return (
    <div className="sticky top-14 z-30 border-b border-border bg-background/85 backdrop-blur-md lg:hidden">
      <nav
        aria-label="Showcase categories"
        className="studio-scroll flex gap-2 overflow-x-auto px-4 py-2.5"
      >
        {STUDIO_CATEGORIES.map((category) => {
          const active = value === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onChange(category.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                active
                  ? "border-transparent bg-foreground text-background"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {category.icon}
              {category.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function StudioSidebar(props: StudioSidebarProps) {
  return (
    <>
      <DesktopNav {...props} />
      <MobileNav {...props} />
    </>
  );
}