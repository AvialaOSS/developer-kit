import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";

describe("Badge size", () => {
  it("keeps the default size free of a size class", () => {
    const html = renderToStaticMarkup(<Badge>9</Badge>);
    expect(html).toContain("aviala-badge");
    expect(html).not.toContain("aviala-badge--size-large");
    expect(html).toContain('data-size="default"');
  });

  it("renders the large size variant", () => {
    const html = renderToStaticMarkup(<Badge size="large">9</Badge>);
    expect(html).toContain("aviala-badge--size-large");
    expect(html).toContain('data-size="large"');
  });
});

describe("Badge style", () => {
  it("renders the light style variant", () => {
    const html = renderToStaticMarkup(<Badge style="light">9</Badge>);
    expect(html).toContain("aviala-badge--style-light");
    expect(html).toContain('data-style="light"');
  });

  it("keeps light text on the default tone even when primary is passed", () => {
    const html = renderToStaticMarkup(
      <Badge style="light" primary>
        9
      </Badge>
    );
    expect(html).not.toContain('data-tone="white"');
  });

  it("keeps the white tone for non-light primary badges", () => {
    const html = renderToStaticMarkup(<Badge primary>9</Badge>);
    expect(html).toContain('data-tone="white"');
  });

  it("preserves existing style / level / lineHeightFix behavior", () => {
    const html = renderToStaticMarkup(
      <Badge style="fail" level="text" lineHeightFix="off">
        9
      </Badge>
    );
    expect(html).toContain("aviala-badge--style-fail");
    expect(html).toContain("aviala-badge--level-text");
    expect(html).toContain('data-line-height-fix="off"');
  });

  it("resolves lineHeightFix defaults per level", () => {
    expect(renderToStaticMarkup(<Badge>9</Badge>)).toContain(
      'data-line-height-fix="text"'
    );
    expect(renderToStaticMarkup(<Badge level="text">9</Badge>)).toContain(
      'data-line-height-fix="subtitle"'
    );
  });
});
