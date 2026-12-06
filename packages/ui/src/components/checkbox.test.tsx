import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Checkbox } from "./checkbox";

function nativeInput(html: string) {
  return html.match(/<input\b[^>]*type="checkbox"[^>]*>/)?.[0] ?? "";
}

describe("Checkbox", () => {
  it("renders the unchecked state", () => {
    const html = renderToStaticMarkup(<Checkbox />);
    expect(html).toContain('role="checkbox"');
    expect(html).toContain('data-state="unchecked"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('data-motion="boot"');
    expect(html).toContain("aviala-checkbox");
    expect(html).toContain("aviala-checkbox__surface");
    expect(html).toContain("aviala-checkbox__indicator");
  });

  it("renders the checked state", () => {
    const html = renderToStaticMarkup(<Checkbox defaultChecked />);
    expect(html).toContain('data-state="checked"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain("aviala-checkbox__check-icon");
  });

  it("renders the indeterminate state", () => {
    const html = renderToStaticMarkup(
      <Checkbox defaultChecked="indeterminate" />
    );
    expect(html).toContain('data-state="indeterminate"');
    expect(html).toContain('aria-checked="mixed"');
    expect(html).toContain("aviala-checkbox__indeterminate-mark");
  });

  it("disables the control and its native input", () => {
    const html = renderToStaticMarkup(<Checkbox disabled />);
    expect(html).toContain('data-disabled="true"');
    expect(html).toContain('aria-disabled="true"');
    expect(nativeInput(html)).toContain('disabled=""');
  });

  it("keeps the native form control for a checked checkbox", () => {
    const html = renderToStaticMarkup(
      <Checkbox name="terms" value="yes" defaultChecked />
    );
    const input = nativeInput(html);
    expect(input).toContain('name="terms"');
    expect(input).toContain('value="yes"');
    expect(input).toContain('checked=""');
  });
});
