import { useTheme } from "@aviala-design/spiral";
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
    <div className="studio-theme-summary">
      <div className="studio-theme-summary__label">
        <span aria-hidden className="studio-theme-summary__dot" />
        Live theme
      </div>
      <p className="studio-theme-summary__name">
        {preset?.name ?? "Custom palette"}
      </p>
      <p className="studio-theme-summary__meta">
        {mode} · {density === "mobile-friendly" ? "Mobile" : "Default"}
      </p>
    </div>
  );
}

function DesktopNav({ value, onChange }: StudioSidebarProps) {
  return (
    <aside className="studio-sidebar">
      <p className="studio-sidebar__label">Components</p>
      <nav aria-label="Showcase categories" className="studio-nav">
        {STUDIO_CATEGORIES.map((category) => (
          <CategoryButton
            key={category.id}
            category={category}
            active={value === category.id}
            onClick={() => onChange(category.id)}
          />
        ))}
      </nav>
      <div className="studio-sidebar__foot">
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
      data-active={active ? "true" : undefined}
      className="studio-nav__item"
    >
      <span className="studio-nav__icon">{category.icon}</span>
      <span className="studio-nav__label">{category.label}</span>
      <span className="studio-nav__count">{category.count}</span>
    </button>
  );
}

function MobileNav({ value, onChange }: StudioSidebarProps) {
  return (
    <div className="studio-mobile-nav">
      <nav
        aria-label="Showcase categories"
        className="studio-mobile-nav__track"
      >
        {STUDIO_CATEGORIES.map((category) => {
          const active = value === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onChange(category.id)}
              aria-current={active ? "page" : undefined}
              data-active={active ? "true" : undefined}
              className="studio-mobile-nav__item"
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