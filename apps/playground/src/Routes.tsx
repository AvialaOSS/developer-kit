import { ThemeProvider } from "@aviala-design/spiral";
import { App } from "./App";
import { IconGalleryPage } from "./pages/IconGalleryPage";
import { IconSyncPage } from "./pages/IconSyncPage";
import { lazy, Suspense } from "react";

const ThemePackagePage = lazy(() =>
  import("./pages/ThemePackagePage").then((module) => ({
    default: module.ThemePackagePage,
  }))
);

function resolvePathname(): string {
  const path = window.location.pathname.replace(/\/+$/, "");
  return path || "/";
}

export function Routes() {
  const path = resolvePathname();

  return (
    <ThemeProvider defaultMode="light" defaultPresetId="ald">
      {path === "/icons" ? (
        <IconGalleryPage />
      ) : path === "/icon-sync" ? (
        <IconSyncPage />
      ) : path === "/theme" ? (
        <Suspense fallback={<p role="status">正在加载业务主题预览…</p>}>
          <ThemePackagePage />
        </Suspense>
      ) : (
        <App />
      )}
    </ThemeProvider>
  );
}
