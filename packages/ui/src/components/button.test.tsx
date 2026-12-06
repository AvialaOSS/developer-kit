import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  it("renders the Spiral button with the native submit default", () => {
    const html = renderToStaticMarkup(<Button>Save</Button>);
    expect(html.match(/<button\b/g)).toHaveLength(1);
    expect(html).toContain('type="submit"');
    expect(html).toContain("aviala-button");
    expect(html).toContain("aviala-button__label");
  });

  it("keeps an explicit type, including button", () => {
    const html = renderToStaticMarkup(<Button type="button">Save</Button>);
    expect(html).toContain('type="button"');
  });

  it("disables the button without marking it busy", () => {
    const html = renderToStaticMarkup(<Button disabled>Save</Button>);
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('aria-busy="true"');
    expect(html).not.toContain("aviala-button__loading");
  });

  it("disables and marks the button busy while loading", () => {
    const html = renderToStaticMarkup(<Button loading>Save</Button>);
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("aviala-button__loading");
  });
});

describe("Button asChild", () => {
  it("keeps the link destination and renders the same visual layers as a button", () => {
    const html = renderToStaticMarkup(
      <Button asChild size="tiny" allRound>
        <a href="/settings" aria-label="Open settings">
          Settings
        </a>
      </Button>
    );
    expect(html).toContain('href="/settings"');
    expect(html).toContain('aria-label="Open settings"');
    expect(html).toContain('data-size="tiny"');
    expect(html).toContain("aviala-button--rounded");
    expect(html).toContain("aviala-button-surface");
    expect(html).toContain("aviala-typography");
    expect(html.match(/<a\b/g)).toHaveLength(1);
    expect(html).not.toContain("<button");
  });

  it("merges the slot and child class names onto the single child", () => {
    const html = renderToStaticMarkup(
      <Button asChild className="parent-class">
        <a href="/settings" className="child-class">
          Settings
        </a>
      </Button>
    );
    expect(html).toContain("parent-class");
    expect(html).toContain("child-class");
    expect(html.match(/<a\b/g)).toHaveLength(1);
  });

  it("does not mistake a custom link component for an icon-only child", () => {
    const Link = ({ children, ...props }: React.ComponentProps<"a">) => (
      <a {...props}>{children}</a>
    );
    const html = renderToStaticMarkup(
      <Button asChild>
        <Link href="/settings">Settings</Link>
      </Button>
    );
    expect(html).toContain("Settings</span>");
    expect(html).not.toContain('data-icon-only="true"');
    expect(html).toContain("aviala-button-surface");
  });
});
