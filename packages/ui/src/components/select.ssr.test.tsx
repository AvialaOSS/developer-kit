import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select";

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
});
