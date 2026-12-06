import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Slider } from "./slider";

function hiddenInputs(html: string) {
  return html.match(/<input\b[^>]*type="hidden"[^>]*>/g) ?? [];
}

function namedHiddenInputs(html: string, name: string) {
  return hiddenInputs(html).filter((input) => input.includes(`name="${name}"`));
}

describe("Slider", () => {
  it("renders a single horizontal thumb with its form input", () => {
    const html = renderToStaticMarkup(
      <form>
        <Slider name="value" defaultValue={[40]} />
      </form>
    );

    expect(html).toContain('data-orientation="horizontal"');
    expect(html).toContain('data-type="default"');
    expect(html).toContain('data-size="default"');
    expect(html).toContain("aviala-slider");
    expect(html).toContain("aviala-slider__track");
    expect(html).toContain("aviala-slider__range");
    expect(
      html.match(/class="aviala-slider__thumb aviala-focus-ring"/g)
    ).toHaveLength(1);

    const inputs = namedHiddenInputs(html, "value");
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toContain('value="40"');
  });

  it("renders a range with two thumbs", () => {
    const html = renderToStaticMarkup(
      <form>
        <Slider name="value" type="range" defaultValue={[20, 60]} />
      </form>
    );

    expect(html).toContain('data-type="range"');
    expect(
      html.match(/class="aviala-slider__thumb aviala-focus-ring"/g)
    ).toHaveLength(2);
    const inputs = namedHiddenInputs(html, "value");
    expect(inputs).toHaveLength(2);
    expect(inputs[0]).toContain('value="20"');
    expect(inputs[1]).toContain('value="60"');
  });

  it("marks a vertical slider", () => {
    const html = renderToStaticMarkup(
      <Slider orientation="vertical" defaultValue={[70]} />
    );
    expect(html).toContain('data-orientation="vertical"');
  });

  it("disables the form and thumb inputs", () => {
    const html = renderToStaticMarkup(
      <form>
        <Slider name="value" type="range" defaultValue={[20, 60]} disabled />
      </form>
    );

    const inputs = namedHiddenInputs(html, "value");
    expect(inputs).toHaveLength(2);
    for (const input of inputs) expect(input).toContain('disabled=""');
    const thumbInputs = html.match(/<input\b[^>]*type="range"[^>]*>/g) ?? [];
    expect(thumbInputs).toHaveLength(2);
    for (const input of thumbInputs) expect(input).toContain('disabled=""');
  });

  it("renders a value tooltip for every thumb", () => {
    const html = renderToStaticMarkup(
      <Slider
        type="range"
        defaultValue={[20, 60]}
        showValueTooltip
        formatValueTooltip={(value) => `${value}%`}
      />
    );

    expect(html).toContain('data-value-tooltip="true"');
    expect(html.match(/class="aviala-slider__value-tooltip"/g)).toHaveLength(2);
    expect(html).toContain("20%");
    expect(html).toContain("60%");
  });
});
