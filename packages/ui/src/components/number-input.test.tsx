import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NumberInput } from "./number-input";

describe("NumberInput appearance", () => {
  it("defaults to the filled surface without an appearance class", () => {
    const html = renderToStaticMarkup(<NumberInput aria-label="count" />);
    expect(html).toContain('data-appearance="default"');
    expect(html).not.toContain("aviala-input--outline");
    expect(html).not.toContain("aviala-input--no-background");
  });

  it("renders the outline variant", () => {
    const html = renderToStaticMarkup(
      <NumberInput appearance="outline" aria-label="count" />
    );
    expect(html).toContain("aviala-input--outline");
    expect(html).toContain('data-appearance="outline"');
  });

  it("renders the no-background variant", () => {
    const html = renderToStaticMarkup(
      <NumberInput appearance="no-background" aria-label="count" />
    );
    expect(html).toContain("aviala-input--no-background");
    expect(html).toContain('data-appearance="no-background"');
  });
});

describe("NumberInput numberStyle alias", () => {
  it("keeps inputStyle working", () => {
    const html = renderToStaticMarkup(
      <NumberInput inputStyle="monospaced" aria-label="count" />
    );
    expect(html).toContain('data-input-style="monospaced"');
    expect(html).toContain('data-content="number"');
  });

  it("accepts numberStyle as an alias", () => {
    const html = renderToStaticMarkup(
      <NumberInput numberStyle="monospaced" aria-label="count" />
    );
    expect(html).toContain('data-input-style="monospaced"');
    expect(html).toContain('data-content="number"');
  });

  it("prefers numberStyle over inputStyle when both are passed", () => {
    const html = renderToStaticMarkup(
      <NumberInput
        inputStyle="default"
        numberStyle="monospaced"
        aria-label="count"
      />
    );
    expect(html).toContain('data-input-style="monospaced"');
    expect(html).toContain('data-content="number"');
  });

  it("falls back to inputStyle when numberStyle is omitted", () => {
    const html = renderToStaticMarkup(
      <NumberInput inputStyle="default" aria-label="count" />
    );
    expect(html).toContain('data-input-style="default"');
    expect(html).toContain('data-content="text"');
  });

  it("defaults to the default style", () => {
    const html = renderToStaticMarkup(<NumberInput aria-label="count" />);
    expect(html).toContain('data-input-style="default"');
    expect(html).toContain('data-content="text"');
  });
});
