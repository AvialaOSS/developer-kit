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
  cn,
  Popover,
  PopoverContent,
  PopoverTrigger,
  useTheme,
} from "@aviala-design/spiral";
import { generateTheme } from "@aviala-design/tokens";
import { useMemo } from "react";

const MODE_OPTIONS = [
  { id: "light", label: "Light mode", icon: <WeatherSunny width={13} height={13} aria-hidden /> },
  { id: "dark", label: "Dark mode", icon: <WeatherMoon width={13} height={13} aria-hidden /> },
] as const;

const DENSITY_OPTIONS = [
  { id: "default", label: "Default", icon: <DeviceComputer width={13} height={13} aria-hidden /> },
  { id: "mobile-friendly", label: "Mobile", icon: <DevicePhone width={13} height={13} aria-hidden /> },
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
    <header className="sticky top-0 z-50 h-14 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-3 px-3 sm:px-6">
        <a
          href="/"
          aria-label="Spiral studio home"
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="flex size-7 items-center justify-center rounded-lg border border-border bg-foreground text-background shadow-sm">
            <SymbolInfinite width={16} height={16} aria-hidden />
          </span>
          <span className="flex items-baseline gap-2">
            <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">
              Spiral
            </span>
            <span className="hidden rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
              v4 · UI SDK
            </span>
          </span>
        </a>

        <div className="flex items-center gap-1 sm:gap-2">
          <div
            role="group"
            aria-label="Color mode"
            className="flex items-center rounded-full border border-border bg-muted/40 p-0.5"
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
                  onClick={() => setMode(option.id)}
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    active
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {option.icon}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Density"
            className="flex items-center rounded-full border border-border bg-muted/40 p-0.5"
          >
            {DENSITY_OPTIONS.map((option) => {
              const active = density === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-label={option.label}
                  aria-pressed={active}
                  title={option.label}
                  onClick={() => setDensity(option.id)}
                  className={cn(
                    "flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    active
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className="inline-flex">{option.icon}</span>
                  <span className="hidden sm:inline">{option.label}</span>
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
                leftIcon={<EditColorPicker width={13} height={13} aria-hidden />}
                className="px-2 md:pr-3"
              >
                <span className="hidden md:inline">Theme</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72" side="bottom" align="end">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium">Theme</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Preset surfaces and primary hue.
                  </p>
                </div>
                <span className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] capitalize text-muted-foreground">
                  {mode}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Presets
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {presets.map((preset) => {
                    const active = presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => applyPreset(preset.id)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                          active
                            ? "border-primary/50 bg-primary/5 text-foreground"
                            : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                        )}
                      >
                        <span
                          aria-hidden
                          className="size-2.5 shrink-0 rounded-full border border-border/60"
                          style={{ background: preset.primary }}
                        />
                        <span className="truncate">{preset.name}</span>
                        {active ? (
                          <SymbolRight
                            width={11}
                            height={11}
                            aria-hidden
                            className="ml-auto shrink-0 text-primary"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="my-4 h-px bg-border" />

              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Primary hue
                </p>
                <div className="mt-2 flex items-center gap-2">
                  {hueFamilies.map((swatch) => (
                    <button
                      key={swatch.label}
                      type="button"
                      onClick={() => setPrimaryColor(swatch.color)}
                      aria-label={`Use ${swatch.label} as primary`}
                      title={swatch.label}
                      className="size-6 rounded-full border border-border transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
                      style={{ background: swatch.color }}
                    />
                  ))}
                </div>
              </div>

              <p className="mt-4 rounded-lg border border-border bg-muted/30 px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
                {isStaticTheme ? (
                  "ALD is a frozen Figma theme. Pick a preset or hue to switch to the generated palette."
                ) : (
                  <>
                    Primary{" "}
                    <code className="font-mono text-foreground">
                      {primaryColor}
                    </code>
                  </>
                )}
              </p>
            </PopoverContent>
          </Popover>

          <span aria-hidden className="hidden h-5 w-px bg-border sm:block" />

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
            <a href="/icon-sync" aria-label="Sync console" title="Sync console" />
          </Button>
        </div>
      </div>
    </header>
  );
}