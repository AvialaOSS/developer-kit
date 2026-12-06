import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";
import { Input, inputRootVariants } from "./input";

describe("Input appearance", () => {
  it("defaults to the filled surface without an appearance class", () => {
    const html = renderToStaticMarkup(<Input aria-label="name" />);
    expect(html).toContain("aviala-input");
    expect(html).not.toContain("aviala-input--outline");
    expect(html).not.toContain("aviala-input--no-background");
    expect(html).toContain('data-appearance="default"');
  });

  it("renders the outline variant", () => {
    const html = renderToStaticMarkup(
      <Input appearance="outline" aria-label="name" />
    );
    expect(html).toContain("aviala-input--outline");
    expect(html).toContain('data-appearance="outline"');
  });

  it("renders the no-background variant", () => {
    const html = renderToStaticMarkup(
      <Input appearance="no-background" aria-label="name" />
    );
    expect(html).toContain("aviala-input--no-background");
    expect(html).toContain('data-appearance="no-background"');
  });

  it("keeps inputRootVariants backwards compatible", () => {
    const classes = inputRootVariants({ fullWidth: true });
    expect(classes).toContain("aviala-input");
    expect(classes).toContain("w-full");
    expect(classes).not.toContain("aviala-input--outline");
    expect(classes).not.toContain("aviala-input--no-background");
  });

  it("preserves size and error attributes alongside appearance", () => {
    const html = renderToStaticMarkup(
      <Input appearance="outline" size="big" error aria-label="name" />
    );
    expect(html).toContain('data-size="big"');
    expect(html).toContain('data-error="true"');
    expect(html).toContain("aviala-input--outline");
  });

  it("renders badge areas with text/large/lhf-off and appearance-adaptive style", () => {
    const defaultHtml = renderToStaticMarkup(
      <Input leftBadge="New" rightBadge={<Badge style="success">Live</Badge>} />
    );
    expect(defaultHtml).toContain("aviala-badge--level-text");
    expect(defaultHtml).toContain("aviala-badge--size-large");
    expect(defaultHtml).toContain("aviala-badge--lhf-off");
    expect(defaultHtml).toContain("aviala-badge--style-light");
    expect(defaultHtml).toContain("aviala-badge--style-success");

    const outlineHtml = renderToStaticMarkup(
      <Input appearance="outline" leftBadge="New" />
    );
    expect(outlineHtml).toContain("aviala-badge--style-normal");
  });
});
