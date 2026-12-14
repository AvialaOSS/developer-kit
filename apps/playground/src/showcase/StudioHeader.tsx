import {
  DevicePhone,
  DeviceComputer,
  EditColorPicker,
  GeneralRefresh,
  SymbolApps,
  SymbolInfinite,
  SymbolRight,
  WeatherMoon,
  WeatherSunny,
} from "@aviala-design/icons";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  useTheme,
} from "@aviala-design/spiral";
import { generateTheme } from "@aviala-design/tokens";
import { useMemo } from "react";

const MODE_OPTIONS = [
  {
    id: "light",
    label: "Light mode",
    icon: <WeatherSunny width={13} height={13} aria-hidden />,
  },
  {
    id: "dark",
    label: "Dark mode",
    icon: <WeatherMoon width={13} height={13} aria-hidden />,
  },
] as const;

const DENSITY_OPTIONS = [
  {
    id: "default",
    label: "Default",
    icon: <DeviceComputer width={13} height={13} aria-hidden />,
  },
  {
    id: "mobile-friendly",
    label: "Mobile",
    icon: <DevicePhone width={13} height={13} aria-hidden />,
  },
] as const;

export function StudioHeader() {
  const {
    mode,
    setMode,
    density,
    setDensity,
    primaryColor,
    setPrimaryColor,
    presets,
    presetId,
    applyPreset,
    isStaticTheme,
  } = useTheme();

  // Swatches come from the palette engine so no color literals live in the
  // playground. They stay meaningful even while the active preset is frozen.
  const hueFamilies = useMemo(() => {
    const vars = generateTheme({ mode, primary: primaryColor });
    return [
      { label: "Primary", color: vars["--aviala-primary-primary-9"] },
      { label: "Info", color: vars["--aviala-info-info-9"] },
      { label: "Success", color: vars["--aviala-success-success-9"] },
      { label: "Warning", color: vars["--aviala-warning-warning-9"] },
      { label: "Error", color: vars["--aviala-error-error-9"] },
    ].filter(
      (swatch): swatch is { label: string; color: string } =>
        typeof swatch.color === "string"
    );
  }, [mode, primaryColor]);

  return (
    <header className="studio-header">
      <div className="studio-header__bar">
        <a href="/" aria-label="Spiral studio home" className="studio-brand">
          <span className="studio-brand__mark">
            <SymbolInfinite width={16} height={16} aria-hidden />
          </span>
          <span className="studio-brand__lockup">
            <span className="studio-brand__name">Spiral</span>
            <span className="studio-brand__tag">v4 · UI SDK</span>
          </span>
        </a>

        <div className="studio-header__controls">
          <div
            role="group"
            aria-label="Color mode"
            className="studio-segmented"
          >
            {MODE_OPTIONS.map((option) => {
              const active = mode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-label={option.label}
                  title={option.label}
                  aria-pressed={active}
                  data-active={active ? "true" : undefined}
                  onClick={() => setMode(option.id)}
                  className="studio-segmented__button"
                >
                  <span className="studio-segmented__icon">{option.icon}</span>
                </button>
              );
            })}
          </div>

          <div role="group" aria-label="Density" className="studio-segmented">
            {DENSITY_OPTIONS.map((option) => {
              const active = density === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-label={option.label}
                  title={option.label}
                  aria-pressed={active}
                  data-active={active ? "true" : undefined}
                  onClick={() => setDensity(option.id)}
                  className="studio-segmented__button"
                >
                  <span className="studio-segmented__icon">{option.icon}</span>
                  <span className="studio-segmented__label">
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                mode="default"
                size="small"
                aria-label="Theme"
                leftIcon={
                  <EditColorPicker width={13} height={13} aria-hidden />
                }
              >
                <span className="studio-segmented__label">Theme</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="studio-theme-menu"
              side="bottom"
              align="end"
            >
              <div className="studio-theme-menu__head">
                <div>
                  <p className="studio-theme-menu__title">Theme</p>
                  <p className="studio-theme-menu__hint">
                    Preset surfaces and primary hue.
                  </p>
                </div>
                <span className="studio-theme-menu__badge">{mode}</span>
              </div>

              <div className="studio-theme-group">
                <p className="studio-theme-group__label">Presets</p>
                <div className="studio-preset-grid">
                  {presets.map((preset) => {
                    const active = presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={active}
                        data-active={active ? "true" : undefined}
                        onClick={() => applyPreset(preset.id)}
                        className="studio-preset"
                      >
                        <span
                          aria-hidden
                          className="studio-preset__dot"
                          style={{ background: preset.primary }}
                        />
                        <span className="studio-preset__name">
                          {preset.name}
                        </span>
                        {active ? (
                          <SymbolRight
                            width={11}
                            height={11}
                            aria-hidden
                            className="studio-preset__check"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="studio-theme-hr" aria-hidden />

              <div>
                <p className="studio-theme-group__label">Primary hue</p>
                <div className="studio-swatches">
                  {hueFamilies.map((swatch) => (
                    <button
                      key={swatch.label}
                      type="button"
                      onClick={() => setPrimaryColor(swatch.color)}
                      aria-label={`Use ${swatch.label} as primary`}
                      title={swatch.label}
                      className="studio-swatch-button"
                      style={{ background: swatch.color }}
                    />
                  ))}
                </div>
              </div>

              <p className="studio-theme-note">
                {isStaticTheme ? (
                  "ALD is a frozen Figma theme. Pick a preset or hue to switch to the generated palette."
                ) : (
                  <>
                    Primary <code>{primaryColor}</code>
                  </>
                )}
              </p>
            </PopoverContent>
          </Popover>

          <Button asChild mode="noBackground" size="small">
            <a href="/theme">业务主题</a>
          </Button>

          <span aria-hidden className="studio-divider" />

          <Button
            asChild
            mode="noBackground"
            size="small"
            iconOnly
            leftIcon={<SymbolApps width={14} height={14} aria-hidden />}
          >
            <a href="/icons" aria-label="Icon gallery" title="Icon gallery" />
          </Button>
          <Button
            asChild
            mode="noBackground"
            size="small"
            iconOnly
            leftIcon={<GeneralRefresh width={14} height={14} aria-hidden />}
          >
            <a
              href="/icon-sync"
              aria-label="Sync console"
              title="Sync console"
            />
          </Button>
        </div>
      </div>
    </header>
  );
}
