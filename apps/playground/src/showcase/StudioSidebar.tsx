import {
  DirectionArrowRight,
  GeneralSearch,
  SymbolWrong,
} from "@aviala-design/icons";
import { useTheme } from "@aviala-design/spiral";
import { useId, useState } from "react";
import {
  OVERVIEW_ICON,
  OVERVIEW_PAGE,
  STUDIO_SECTIONS,
  type StudioComponentPage,
} from "./pages/registry";

export type StudioSidebarProps = {
  value: string;
  onChange: (slug: string) => void;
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

function matches(component: StudioComponentPage, query: string) {
  const haystack = [
    component.name,
    component.zh,
    component.slug,
    component.description,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function OverviewButton({
  active,
  onClick,
}: {
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      data-active={active ? "true" : undefined}
      className="studio-nav__item studio-nav__item--overview"
    >
      <span className="studio-nav__icon">{OVERVIEW_ICON}</span>
      <span className="studio-nav__item-name">{OVERVIEW_PAGE.name}</span>
      <span className="studio-nav__item-zh">{OVERVIEW_PAGE.zh}</span>
    </button>
  );
}

function ComponentButton({
  component,
  active,
  onClick,
}: {
  component: StudioComponentPage;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      data-active={active ? "true" : undefined}
      className="studio-nav__item studio-nav__item--component"
    >
      <span className="studio-nav__item-name">{component.name}</span>
      <span className="studio-nav__item-zh">{component.zh}</span>
    </button>
  );
}

function DesktopNav({ value, onChange }: StudioSidebarProps) {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const searchId = useId();
  const normalized = query.trim().toLowerCase();

  const visibleSections = STUDIO_SECTIONS.map((section) => ({
    ...section,
    components: normalized
      ? section.components.filter((component) => matches(component, normalized))
      : section.components,
  })).filter((section) => !normalized || section.components.length > 0);

  const toggleSection = (id: string) => {
    if (normalized) return;
    setCollapsed((current) => ({ ...current, [id]: !current[id] }));
  };

  return (
    <aside className="studio-sidebar">
      <div className="studio-sidebar__head">
        <p className="studio-sidebar__label">Components</p>
        <span className="studio-sidebar__total">
          {STUDIO_SECTIONS.reduce(
            (total, section) => total + section.components.length,
            0
          )}
        </span>
      </div>

      <div className="studio-search">
        <span aria-hidden className="studio-search__icon">
          <GeneralSearch width={13} height={13} />
        </span>
        <label htmlFor={searchId} className="studio-sr-only">
          Search components
        </label>
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search components"
          className="studio-search__input"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="studio-search__clear"
          >
            <SymbolWrong width={11} height={11} aria-hidden />
          </button>
        ) : null}
      </div>

      <nav aria-label="Component pages" className="studio-nav">
        <OverviewButton
          active={value === OVERVIEW_PAGE.slug}
          onClick={() => onChange(OVERVIEW_PAGE.slug)}
        />

        {visibleSections.map((section) => {
          const expanded = normalized ? true : !collapsed[section.id];
          return (
            <div key={section.id} className="studio-nav__group">
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                aria-expanded={expanded}
                className="studio-nav__section"
              >
                <span className="studio-nav__icon">{section.icon}</span>
                <span className="studio-nav__label">{section.label}</span>
                <span className="studio-nav__count">
                  {section.components.length}
                </span>
                <span
                  aria-hidden
                  data-expanded={expanded ? "true" : undefined}
                  className="studio-nav__chevron"
                >
                  <DirectionArrowRight width={11} height={11} />
                </span>
              </button>

              {expanded ? (
                <div className="studio-nav__items">
                  {section.components.map((component) => (
                    <ComponentButton
                      key={component.slug}
                      component={component}
                      active={value === component.slug}
                      onClick={() => onChange(component.slug)}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}

        {visibleSections.length === 0 ? (
          <p className="studio-nav__empty">No components match “{query}”.</p>
        ) : null}
      </nav>

      <div className="studio-sidebar__foot">
        <ThemeSummary />
      </div>
    </aside>
  );
}

function MobileNav({ value, onChange }: StudioSidebarProps) {
  const selectId = useId();

  return (
    <div className="studio-mobile-nav">
      <label htmlFor={selectId} className="studio-mobile-nav__label">
        Component
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="studio-mobile-nav__select"
      >
        <option value={OVERVIEW_PAGE.slug}>
          {OVERVIEW_PAGE.name} · {OVERVIEW_PAGE.zh}
        </option>
        {STUDIO_SECTIONS.map((section) => (
          <optgroup
            key={section.id}
            label={`${section.label} · ${section.english}`}
          >
            {section.components.map((component) => (
              <option key={component.slug} value={component.slug}>
                {component.name} · {component.zh}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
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
