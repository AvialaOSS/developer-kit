import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RadioGroup, RadioGroupItem } from "./radio-group";

describe("RadioGroup", () => {
  it("renders the group and its options", () => {
    const html = renderToStaticMarkup(
      <RadioGroup
        name="plan"
        defaultValue="pro"
        direction="horizontal"
        aria-label="Plan"
      >
        <RadioGroupItem value="starter" aria-label="Starter" />
        <RadioGroupItem value="pro" aria-label="Pro" />
      </RadioGroup>
    );

    expect(html).toContain('role="radiogroup"');
    expect(html).toContain("aviala-radio-group");
    expect(html).toContain('data-direction="horizontal"');
    expect(html).toContain('aria-label="Plan"');
    expect(html.match(/data-slot="radio"/g)).toHaveLength(2);
    expect(html.match(/data-state="checked"/g)).toHaveLength(1);
    expect(html.match(/data-state="unchecked"/g)).toHaveLength(1);
    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html).toContain('name="plan"');
  });

  it("disables a single option", () => {
    const html = renderToStaticMarkup(
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" aria-label="A" />
        <RadioGroupItem value="b" aria-label="B" disabled />
      </RadioGroup>
    );

    const buttons = html.match(/<button\b[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).not.toContain('disabled=""');
    expect(buttons[1]).toContain('disabled=""');
    expect(buttons[1]).toContain('data-disabled="true"');
  });

  it("disables every option when the group is disabled", () => {
    const html = renderToStaticMarkup(
      <RadioGroup defaultValue="a" disabled>
        <RadioGroupItem value="a" aria-label="A" />
        <RadioGroupItem value="b" aria-label="B" />
      </RadioGroup>
    );

    const buttons = html.match(/<button\b[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button).toContain('disabled=""');
    }
  });

  it("submits the checked option through a native radio", () => {
    const html = renderToStaticMarkup(
      <RadioGroup name="shipping" defaultValue="express">
        <RadioGroupItem value="standard" aria-label="Standard" />
        <RadioGroupItem value="express" aria-label="Express" />
      </RadioGroup>
    );

    const checked = html.match(/<input\b[^>]*checked=""[^>]*>/)?.[0] ?? "";
    expect(checked).toContain('type="radio"');
    expect(checked).toContain('name="shipping"');
    expect(checked).toContain('value="express"');
  });
});
