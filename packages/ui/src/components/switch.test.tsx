import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Switch } from "./switch";

function nativeInput(html: string) {
  return html.match(/<input\b[^>]*type="checkbox"[^>]*>/)?.[0] ?? "";
}

describe("Switch", () => {
  it("renders the unchecked state", () => {
    const html = renderToStaticMarkup(<Switch />);
    expect(html).toContain('role="switch"');
    expect(html).toContain('data-state="unchecked"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain("aviala-switch");
    expect(html).toContain("aviala-switch__surface");
    expect(html).toContain("aviala-switch__thumb");
  });

  it("renders the checked state", () => {
    const html = renderToStaticMarkup(<Switch defaultChecked />);
    expect(html).toContain('data-state="checked"');
    expect(html).toContain('aria-checked="true"');
  });

  it("renders the small size", () => {
    const html = renderToStaticMarkup(<Switch size="small" />);
    expect(html).toContain("aviala-switch--small");
  });

  it("disables the control and its native input", () => {
    const html = renderToStaticMarkup(<Switch disabled />);
    expect(html).toContain('data-disabled="true"');
    expect(html).toContain('aria-disabled="true"');
    expect(nativeInput(html)).toContain('disabled=""');
  });

  it("keeps the native form control for a checked switch", () => {
    const html = renderToStaticMarkup(
      <Switch name="notifications" value="on" defaultChecked />
    );
    const input = nativeInput(html);
    expect(input).toContain('name="notifications"');
    expect(input).toContain('value="on"');
    expect(input).toContain('checked=""');
  });
});
