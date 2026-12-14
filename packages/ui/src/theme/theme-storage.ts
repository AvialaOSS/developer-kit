// Sandboxed frames may throw on the localStorage getter itself. Persistence
// is optional, so a blocked read or write must not interrupt React state.
export function readThemeSetting(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeThemeSetting(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // The current theme remains available in memory.
  }
}
