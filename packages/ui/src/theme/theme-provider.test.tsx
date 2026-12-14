import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "./theme-provider";
import { writeThemeSetting } from "./theme-storage";

function Probe() {
  const { mode, density } = useTheme();
  return <span>{mode + "/" + density}</span>;
}

function renderTheme() {
  return renderToStaticMarkup(
    <ThemeProvider storageKey="test" defaultMode="dark">
      <Probe />
    </ThemeProvider>
  );
}

describe("ThemeProvider storage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("mounts when a sandbox blocks the localStorage getter", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new DOMException("Sandboxed frame", "SecurityError");
      },
    });
    expect(renderTheme()).toContain("dark/default");
    expect(() => writeThemeSetting("test:mode", "light")).not.toThrow();
  });

  it("tolerates storage methods failing after the getter succeeds", () => {
    const denied = () => {
      throw new DOMException("Storage unavailable", "SecurityError");
    };
    vi.stubGlobal("window", {
      localStorage: { getItem: denied, setItem: denied, removeItem: denied },
    });
    expect(renderTheme()).toContain("dark/default");
    expect(() => writeThemeSetting("test:mode", "light")).not.toThrow();
    expect(() => writeThemeSetting("test:mode", null)).not.toThrow();
  });

  it("retains namespaced preferences when storage is available", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    });
    writeThemeSetting("test:mode", "light");
    writeThemeSetting("test:density", "mobile-friendly");
    expect(renderTheme()).toContain("light/mobile-friendly");
    writeThemeSetting("test:mode", null);
    expect(renderTheme()).toContain("dark/mobile-friendly");
  });
});
