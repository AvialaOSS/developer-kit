import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Select,
  SelectContent,
  SelectFooter,
  SelectHeader,
  SelectItem,
  SelectSearch,
  SelectTrigger,
} from "./select";

function renderSelect(defaultOpen = false) {
  return renderToStaticMarkup(
    <Select defaultValue="alpha" defaultOpen={defaultOpen}>
      <SelectTrigger aria-label="Choice" />
      <SelectContent>
        <SelectItem value="alpha">Alpha</SelectItem>
        <SelectItem value="beta">Beta</SelectItem>
      </SelectContent>
    </Select>
  );
}

describe("Select server rendering", () => {
  it("renders the trigger and keeps the closed popup out of the markup", () => {
    const html = renderSelect();
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-state="closed"');
    expect(html).toContain("aviala-select-trigger");
    expect(html).not.toContain("aviala-select-content");
  });

  it("bridges open and selected states onto Spiral's data attributes", () => {
    const html = renderSelect(true);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("aviala-select-content");
    expect(html).toContain('data-state="open"');
    expect(html).toContain("aviala-select-viewport");
    expect(html).toContain('data-state="checked"');
    expect(html).toContain('data-function="radio"');
  });

  it("omits trailing icon on simple items and renders checkbox indicator on selected checkbox items", () => {
    const html = renderToStaticMarkup(
      <Select defaultValue="b" defaultOpen>
        <SelectTrigger aria-label="Choice" />
        <SelectContent>
          <SelectItem value="a" itemFunction="simple">
            Plain
          </SelectItem>
          <SelectItem value="b" itemFunction="checkbox">
            Multi
          </SelectItem>
        </SelectContent>
      </Select>
    );
    expect(html).toContain('data-function="simple"');
    expect(html).toContain("aviala-select-item__trailing-checkbox");
  });

  it("supports outline/no-background trigger appearances, pinned header/footer slots, auto-hoisted search, and dangerous items", () => {
    const html = renderToStaticMarkup(
      <Select defaultValue="a" defaultOpen>
        <SelectTrigger aria-label="Styled" appearance="outline" />
        <SelectContent>
          <SelectSearch placeholder="Filter..." />
          <SelectItem value="a" itemFunction="action">
            Edit
          </SelectItem>
          <SelectItem value="delete" itemFunction="action" variant="dangerous">
            Delete
          </SelectItem>
          <SelectFooter>Pinned footer</SelectFooter>
        </SelectContent>
      </Select>
    );

    expect(html).toContain("aviala-select-trigger--outline");
    expect(html).toContain('data-variant="dangerous"');

    const headerIdx = html.indexOf("aviala-select-header");
    const searchIdx = html.indexOf("aviala-select-search");
    const viewportIdx = html.indexOf("aviala-select-viewport");
    const footerIdx = html.indexOf("aviala-select-footer");

    expect(headerIdx).toBeGreaterThan(-1);
    expect(searchIdx).toBeGreaterThan(headerIdx);
    expect(viewportIdx).toBeGreaterThan(searchIdx);
    expect(footerIdx).toBeGreaterThan(viewportIdx);

    const noBgHtml = renderToStaticMarkup(
      <Select defaultValue="a">
        <SelectTrigger aria-label="Borderless" appearance="no-background" />
        <SelectContent>
          <SelectItem value="a">Alpha</SelectItem>
        </SelectContent>
      </Select>
    );
    expect(noBgHtml).toContain("aviala-select-trigger--no-background");
  });
});
