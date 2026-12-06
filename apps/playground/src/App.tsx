import { TooltipProvider } from "@aviala-design/spiral";
import { useEffect, useState } from "react";
import { StudioHeader } from "./showcase/StudioHeader";
import { StudioSidebar } from "./showcase/StudioSidebar";
import { findStudioPage, OVERVIEW_PAGE } from "./showcase/pages/registry";

const QUERY_KEY = "c";

function readSlug(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get(QUERY_KEY) ?? OVERVIEW_PAGE.slug;
}

function writeSlug(slug: string) {
  const url = new URL(window.location.href);
  if (slug === OVERVIEW_PAGE.slug) {
    url.searchParams.delete(QUERY_KEY);
  } else {
    url.searchParams.set(QUERY_KEY, slug);
  }
  window.history.pushState({ slug }, "", url);
}

export function App() {
  // Read the URL on first paint so a refresh or a shared link lands on the
  // same component page.
  const [slug, setSlug] = useState(readSlug);

  useEffect(() => {
    const onPopState = () => setSlug(readSlug());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const page = findStudioPage(slug);

  useEffect(() => {
    document.title = `${page.name} ${page.zh} · Spiral v4 Studio`;
  }, [page.name, page.zh]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page.slug]);

  const selectPage = (next: string) => {
    const resolved = findStudioPage(next);
    if (resolved.slug === page.slug) return;
    writeSlug(resolved.slug);
    setSlug(resolved.slug);
  };

  return (
    <TooltipProvider>
      <div className="studio-root">
        <StudioHeader />
        <div className="studio-body">
          <StudioSidebar value={page.slug} onChange={selectPage} />
          <main className="studio-main">
            <div className="studio-main__inner">
              {page.render()}
              <footer className="studio-footer">
                <span>Spiral v4 Studio · @aviala-design/spiral</span>
                <span className="studio-footer__meta">
                  {page.name} {page.zh} · UI SDK core · Aviala tokens
                </span>
              </footer>
            </div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
