import { readFileSync } from "node:fs";
import type { CSSProperties } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  SegmentatorGroup,
  SegmentatorItem,
  type SegmentatorAppearance,
  type SegmentatorMode,
} from "./segmentator";

const tokensCss = readFileSync(
  new URL(
    "../../../tokens/src/semantic/basic-input-effects.css",
    import.meta.url
  ),
  "utf8"
);

function renderGroup(
  mode: SegmentatorMode,
  appearance?: SegmentatorAppearance,
  style?: CSSProperties
) {
  return renderToStaticMarkup(
    <SegmentatorGroup
      mode={mode}
      appearance={appearance}
      defaultValue="a"
      aria-label="segmentator"
      style={style}
    >
      <SegmentatorItem value="a">A</SegmentatorItem>
      <SegmentatorItem value="b">B</SegmentatorItem>
    </SegmentatorGroup>
  );
}

const modeCases: SegmentatorMode[] = ["nested", "tiled"];

describe("Segmentator appearance", () => {
  it("defaults appearance to themed on the group and items", () => {
    const html = renderGroup("nested");
    expect(html.match(/data-appearance="themed"/g)).toHaveLength(3);
    expect(html).not.toContain('data-appearance="normal"');
  });

  it.each(modeCases)(
    "propagates appearance=normal to the group and items in %s mode",
    (mode) => {
      const html = renderGroup(mode, "normal");
      expect(html.match(/data-appearance="normal"/g)).toHaveLength(3);
      expect(html).not.toContain('data-appearance="themed"');
    }
  );

  it("keeps HTMLAttributes style working with CSS custom properties", () => {
    const style = {
      "--segmentator-selected-fg": "var(--text-text-normal-text-black)",
    } as CSSProperties;
    const html = renderGroup("tiled", "normal", style);
    expect(html).toContain('data-appearance="normal"');
    expect(html).toContain("--segmentator-selected-fg");
    expect(html).toContain("var(--text-text-normal-text-black)");
  });
});

describe("Segmentator normal appearance CSS", () => {
  const css: string = tokensCss;

  it("defines the normal thumb background and outer shadows for tiled mode", () => {
    expect(css).toContain(
      '.aviala-segmentator-thumb[data-mode="tiled"][data-appearance="normal"]'
    );
    expect(css).toContain(
      "--segmentator-button-color-tiled-normal-selected-background-default"
    );
    expect(css).toContain(
      "--segmentator-button-size-tiled-normal-selected-shadow-border-offset-x"
    );
    expect(css).toContain(
      "--segmentator-button-color-tiled-normal-selected-shadow-border"
    );
    expect(css).toContain(
      "--segmentator-button-size-tiled-normal-selected-shadow-drop-offset-x"
    );
    expect(css).toContain(
      "--segmentator-button-color-tiled-normal-selected-shadow-drop"
    );
  });

  it("defines the nested normal item text tokens", () => {
    expect(css).toContain(
      '.aviala-segmentator-item[data-mode="nested"][data-appearance="normal"]'
    );
    expect(css).toContain(
      "--segmentator-button-color-nested-normal-unselected-text-default"
    );
    expect(css).toContain(
      "--segmentator-button-color-nested-normal-selected-text-default"
    );
  });

  it("defines the tiled normal item background and text tokens", () => {
    expect(css).toContain(
      '.aviala-segmentator-item[data-mode="tiled"][data-appearance="normal"]'
    );
    for (const token of [
      "--segmentator-button-color-tiled-normal-unselected-background-default",
      "--segmentator-button-color-tiled-normal-unselected-background-hover",
      "--segmentator-button-color-tiled-normal-unselected-background-active",
      "--segmentator-button-color-tiled-normal-unselected-text-default",
      "--segmentator-button-color-tiled-normal-selected-text-default",
    ]) {
      expect(css).toContain(token);
    }
  });

  it("clips nested shadows at rest and stages unclipped shadow fade-out before re-clipping", () => {
    expect(css).toMatch(
      /\.aviala-segmentator-group\s*\{[\s\S]*?overflow:\s*hidden;/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group\[data-mode="tiled"\]:not\(\[data-overflowing="true"\]\),\s*\.aviala-segmentator-group\[data-mode="nested"\]\[data-unclipped\]:not\(\s*\[data-overflowing="true"\]\s*\)\s*\{\s*overflow:\s*visible;/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group\[data-mode="nested"\]\[data-unclipped="settling"\]\s*\.aviala-segmentator-thumb\s*\{[\s\S]*?box-shadow:\s*0 8px 20px transparent,\s*0 0 0 1px transparent,\s*0 1px 0 0 transparent;/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group:is\(\[data-pressing="true"\],\s*\[data-moving="true"\]\)\s*\.aviala-segmentator-thumb\[data-mode="nested"\][\s\S]*?--segmentator-button-color-tiled-normal-selected-shadow-border/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group:is\(\[data-pressing="true"\],\s*\[data-moving="true"\]\)\s*\.aviala-segmentator-thumb\[data-mode="tiled"\]:not\(\[data-appearance="normal"\]\)[\s\S]*?--segmentator-button-color-tiled-normal-selected-shadow-border/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group\[data-dragging="true"\]\s*\.aviala-segmentator-thumb\[data-mode="tiled"\]:not\(\[data-appearance="normal"\]\)\s*\{[\s\S]*?box-shadow:\s*inset\s+var\(--segmentator-button-size-tiled-selected-shadow-offset-x\)/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group\[data-overflowing="true"\]\s*\{[\s\S]*?overflow-x:\s*auto;/
    );
  });

  it("layers thumb above item background while keeping item content on top and preserving fade-out", () => {
    expect(css).toMatch(/\.aviala-segmentator-thumb\s*\{[\s\S]*?z-index:\s*1;/);
    expect(css).toMatch(
      /\.aviala-segmentator-item__content\s*\{[\s\S]*?z-index:\s*2;/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group:not\(\[data-pressing="true"\]\):not\(\s*\[data-dragging="true"\]\s*\)\s*\.aviala-segmentator-item\[data-selected="false"\]:hover:not\(:disabled\)/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-group:not\(\[data-pressing="true"\]\):not\(\s*\[data-dragging="true"\]\s*\)\s*\.aviala-segmentator-item\[data-selected="false"\]:active:not\(:disabled\)/
    );
    expect(css).toMatch(
      /\.aviala-segmentator-item\[data-drag-preview="true"\]\s*\{\s*background-color:\s*transparent;\s*color:/
    );
    expect(css).toContain("--segmentator-content-x");
    expect(css).toContain(
      '.aviala-segmentator-item[data-content-spring="true"]'
    );
  });
});
