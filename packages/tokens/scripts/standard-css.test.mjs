import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildStandardThemeCss,
  loadStandardProject,
  standardCssOptions,
} from "./standard-css.mjs";
import {
  buildAldThemeCss,
  buildCombinedStylesCss,
  buildComponentTokenCss,
} from "./css-lib.mjs";
import { projectApi } from "./project-api.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

test("production static modes match the canonical runtime declarations", () => {
  const project = loadStandardProject(root);
  const css = buildAldThemeCss(root);
  const blocks = [...css.matchAll(/([^{}]+)\{([^{}]+)\}/g)];
  assert.equal(blocks.length, 9);
  const declarations = (body) =>
    Object.fromEntries(
      [...body.matchAll(/\s*(--[\w-]+): ([^;]+);/g)].map(([, name, value]) => [
        name,
        value,
      ])
    );
  const common = declarations(blocks[0][2]);
  assert.ok(blocks[0][1].includes('[data-theme="ald"]'));
  assert.ok(Object.keys(common).length > 1694);
  let index = 1;
  for (const color of ["Light", "Dark"])
    for (const density of ["Default", "Mobile Friendly"])
      for (const effects of ["ON", "OFF"]) {
        const [, selector, body] = blocks[index++];
        assert.ok(
          selector.includes(
            color === "Dark" ? '[data-mode="dark"]' : ':not([data-mode="dark"])'
          )
        );
        const actual = { ...common, ...declarations(body) };
        const expected = projectApi.projectCssVariables(
          project,
          { color, density, effects },
          standardCssOptions(project)
        );
        assert.deepEqual(actual, { ...expected });
        assert.deepEqual(
          Object.keys(actual).sort(),
          [
            ...new Set([
              ...project.tokens.map(projectApi.tokenCssName),
              ...project.cssCompatibility.map((alias) => alias.name),
            ]),
          ].sort()
        );
        for (const value of Object.values(actual))
          for (const [, reference] of value.matchAll(/var\((--[\w-]+)/g))
            assert.ok(reference in actual, reference);
      }
  assert.doesNotMatch(css, /NaN|undefined|Infinity/);
});

test("all public static entry points consume the standard project", () => {
  const rootCss = buildStandardThemeCss(root, ":root");
  assert.equal(buildComponentTokenCss(root), rootCss);
  const combined = buildCombinedStylesCss(root);
  assert.ok(combined.includes(rootCss));
  assert.ok(
    combined.includes("--control-theme-lightbackground"),
    "legacy definitions remain separate"
  );
});

test("outline and outlineCustom button strokes stay flush with background border-radius", () => {
  const buttonCss = readFileSync(
    new URL("../src/semantic/button-effects.css", import.meta.url),
    "utf8"
  );
  assert.match(
    buttonCss,
    /\.aviala-button--mode-outline::after\s*\{[\s\S]*?inset:\s*0;[\s\S]*?border-radius:\s*inherit;/
  );
  assert.match(
    buttonCss,
    /\.aviala-button--mode-outlineCustom::after\s*\{[\s\S]*?inset:\s*0;[\s\S]*?border-radius:\s*inherit;/
  );
});

test("BaseInput shows the Default gradient only on focus and themes all appearances", () => {
  const css = readFileSync(
    new URL("../src/semantic/input-effects.css", import.meta.url),
    "utf8"
  );
  const tokens = buildComponentTokenCss(root);
  const base = '.aviala-input[data-input-kind="text"]';
  const rule = (selector) => {
    const start = css.indexOf(selector);
    assert.notEqual(start, -1, selector);
    return css.slice(css.indexOf("{", start), css.indexOf("}", start));
  };
  const focus = rule(base + ':focus-within:not([data-error="true"])');
  assert.match(focus, /--input-surface-shadow/);
  assert.doesNotMatch(focus, /inset|border|ring-shadow/);
  const filled = base + '[data-appearance="default"]';
  const ring = rule(filled + "::before {");
  assert.match(ring, /opacity: 0/);
  assert.match(ring, /var\(--base-input-color-border-active\)/);
  assert.match(ring, /--base-input-color-border-bottom-active/);
  assert.ok(
    tokens.includes(
      "--base-input-color-border-bottom-active: var(--border-border-theme-primary-hover);"
    )
  );
  assert.match(rule(filled + ":focus-within:not("), /opacity: 1/);

  for (const appearance of ["outline", "no-background"]) {
    const selector = base + ".aviala-input--" + appearance;
    for (const [state, suffix, top, bottom] of [
      ["default", " {", "neutral-2", "neutral-3"],
      ["hover", ":hover", "neutral-3", "neutral-4"],
      ["active", ":focus-within", "theme-primary", "theme-primary-hover"],
    ]) {
      const body = rule(selector + suffix).replace(/\s/g, "");
      for (const [stop, color] of [
        ["top", top],
        ["bottom", bottom],
      ]) {
        const name = `--base-input-color-${appearance}-border-${stop}-${state}`;
        assert.ok(
          tokens.includes(`${name}: var(--border-border-${color});`),
          name
        );
        assert.ok(body.includes(`--_input-border-${stop}:var(${name});`), name);
      }
    }
    assert.doesNotMatch(
      rule(selector + ":is("),
      /--_input-border-\w+:\s*transparent/
    );
  }
});

test("Radio dot size, Input outline error ring, DatePicker range gap, and Alert/Feedback title weight stay aligned", () => {
  const inputCss = readFileSync(
    new URL("../src/semantic/input-effects.css", import.meta.url),
    "utf8"
  );
  assert.doesNotMatch(
    inputCss,
    /\.aviala-radio\[data-state="checked"\]\s*\{[^}]*?padding:/
  );
  assert.match(
    inputCss,
    /\.aviala-input--outline\[data-error="true"\]::before,\s*\.aviala-input--no-background\[data-error="true"\]::before\s*\{\s*opacity:\s*0;/
  );

  const datepickerCss = readFileSync(
    new URL("../src/semantic/datepicker-effects.css", import.meta.url),
    "utf8"
  );
  assert.doesNotMatch(
    datepickerCss,
    /\.aviala-datepicker-day\[data-range-pos="(?:head|middle|last)"\]::(?:before|after)[^}]*?_legacy-datepicker-day-bg-in-range/
  );

  const alertCss = readFileSync(
    new URL("../src/semantic/alert-effects.css", import.meta.url),
    "utf8"
  );
  const feedbackCss = readFileSync(
    new URL("../src/semantic/feedback-effects.css", import.meta.url),
    "utf8"
  );
  assert.match(alertCss, /--typography-title-weight-text/);
  assert.match(feedbackCss, /--typography-title-weight-text/);
});

test("TimePickerInput slot-padding-y matches BaseInput and TimePicker scroll panel clips cleanly", () => {
  const themeCss = buildStandardThemeCss(root);
  assert.match(
    themeCss,
    /--time-picker-input-size-regular-slot-padding-y:\s*var\(--padding-small\);/
  );
  assert.match(
    themeCss,
    /--time-picker-input-size-big-slot-padding-y:\s*var\(--padding-default\);/
  );

  const datepickerCss = readFileSync(
    new URL("../src/semantic/datepicker-effects.css", import.meta.url),
    "utf8"
  );
  assert.match(
    datepickerCss,
    /\.aviala-timepicker-panel\s*\{[^}]*?overflow:\s*hidden;/
  );
  assert.match(
    datepickerCss,
    /\.aviala-datepicker-time\s+\.aviala-datepicker-time__wheel:last-child\s*\{[^}]*?border-inline-end:\s*0;/
  );
  assert.match(
    datepickerCss,
    /\.aviala-datepicker-time__wheel-scroll\s*\{[^}]*?box-sizing:\s*border-box;/
  );
});

test("DatePicker/TimePicker closed triggers do not paint active bg on focus and range rows use continuous pill", () => {
  const datepickerCss = readFileSync(
    new URL("../src/semantic/datepicker-effects.css", import.meta.url),
    "utf8"
  );
  assert.doesNotMatch(
    datepickerCss,
    /\.aviala-(?:date|time)picker-trigger:(?:focus-visible|focus-within)[^}]*?background-color:/
  );
  assert.match(
    datepickerCss,
    /\.aviala-datepicker-row__range\s*\{[^}]*?inset-inline-start:[^}]*?width:[^}]*?opacity:/
  );
  assert.match(
    datepickerCss,
    /\.aviala-datepicker-calendar__grid\[data-mode="range"\]\s+\.aviala-datepicker-day\[data-range-pos\]\s*\{[^}]*?background-color:\s*transparent;/
  );
  assert.doesNotMatch(
    datepickerCss,
    /\.aviala-datepicker-day\[data-range-pos="(?:head|middle|last)"\]::(?:before|after)/
  );
});

test("ScrollPicker clip item inherits typography size and focus-effects uses spatial overlay + outline fallback", () => {
  const extrasCss = readFileSync(
    new URL("../src/semantic/information-collect-extras.css", import.meta.url),
    "utf8"
  );
  assert.doesNotMatch(
    extrasCss,
    /\.aviala-scroll-picker-column__clip-item\.aviala-typography\s*\{[^}]*?font:\s*inherit;/
  );

  const focusCss = readFileSync(
    new URL("../src/semantic/focus-effects.css", import.meta.url),
    "utf8"
  );
  assert.match(focusCss, /\.aviala-focus-overlay\s*\{[^}]*?position:\s*fixed;/);
  assert.match(
    focusCss,
    /scroll-margin-block:\s*var\(--focus-scroll-margin-block\);/
  );
  assert.match(focusCss, /outline:\s*var\(--focus-ring-width\)\s+solid/);
  assert.doesNotMatch(focusCss, /@keyframes\s+aviala-focus-ring-settle/);
});

test("Select trigger outline/no-background, menu slots, and dangerous item use token variables", () => {
  const inputCss = readFileSync(
    new URL("../src/semantic/input-effects.css", import.meta.url),
    "utf8"
  );
  assert.match(
    inputCss,
    /\.aviala-select-trigger--outline\s*\{[^}]*?--select-input-color-outline-background-default/
  );
  assert.match(
    inputCss,
    /\.aviala-select-trigger--no-background\s*\{[^}]*?--select-input-color-no-background-background-default/
  );
  assert.match(
    inputCss,
    /\.aviala-select-header,\s*\.aviala-select-footer\s*\{[^}]*?--select-menu-size-slot-gap[^}]*?--select-menu-size-slot-padding-y/
  );
  assert.match(
    inputCss,
    /\.aviala-select-header\s*\{[^}]*?--select-menu-color-slot-divider-default/
  );
  assert.match(
    inputCss,
    /\.aviala-select-footer\s*\{[^}]*?--select-menu-color-slot-divider-default/
  );
  assert.match(
    inputCss,
    /\.aviala-select-item\[data-variant="dangerous"\]\s*\{[^}]*?--select-menu-item-color-dangerous-text-default[^}]*?--select-menu-item-color-dangerous-background-default/
  );

  const aldCss = readFileSync(
    new URL("../dist/ald-theme.css", import.meta.url),
    "utf8"
  );
  assert.match(
    aldCss,
    /--base-input-color-outline-background-default:\s*var\(--control-neutral-white-only-background\);/
  );
  assert.match(
    aldCss,
    /--number-input-color-outline-background-default:\s*var\(--control-neutral-white-only-background\);/
  );
  assert.match(
    aldCss,
    /--select-input-color-outline-background-default:\s*var\(--control-neutral-white-only-background\);/
  );
});

test("Cascader trigger outline/no-background and dangerous/people items use token variables", () => {
  const cascaderCss = readFileSync(
    new URL("../src/semantic/cascader-effects.css", import.meta.url),
    "utf8"
  );
  const inputCss = readFileSync(
    new URL("../src/semantic/input-effects.css", import.meta.url),
    "utf8"
  );
  assert.match(
    cascaderCss,
    /\n\.aviala-cascader-trigger--outline\s*\{[^}]*?--cascader-input-color-outline-background-default[^}]*?--cascader-input-color-outline-border-top-default[^}]*?--cascader-input-color-outline-border-bottom-default/
  );
  assert.match(
    cascaderCss,
    /\n\.aviala-cascader-trigger--no-background\s*\{[^}]*?--cascader-input-color-no-background-background-default/
  );
  assert.match(
    inputCss,
    /\.aviala-cascader-trigger--outline::before,\s*\.aviala-cascader-trigger--no-background::before\s*\{[^}]*?mask/
  );
  assert.match(
    cascaderCss,
    /\.aviala-cascader-item\[data-variant="dangerous"\]\s*\{[^}]*?--cascader-menu-item-color-dangerous-text-default[^}]*?--cascader-menu-item-color-dangerous-background-default/
  );
  assert.match(
    cascaderCss,
    /\.aviala-cascader-item\[data-layout="people"\][^{]*\{[^}]*?--cascader-menu-item-size-people-padding-x-start/
  );
  assert.match(
    cascaderCss,
    /\.aviala-cascader-item__more\s*\{[^}]*?--cascader-menu-item-size-function-height[^}]*?--cascader-menu-item-color-function-divider-default[^}]*?--cascader-menu-item-size-function-padding-x-end/
  );
  assert.match(
    cascaderCss,
    /html\[data-aviala-kbd\]\s*\.aviala-cascader-item\[data-highlighted="true"\]/
  );
  assert.match(
    cascaderCss,
    /\.aviala-cascader-item\[data-disabled="true"\]\s*\{[^}]*?pointer-events:\s*none/
  );

  const aldCss = readFileSync(
    new URL("../dist/ald-theme.css", import.meta.url),
    "utf8"
  );
  assert.match(
    aldCss,
    /--cascader-input-color-outline-background-default:\s*var\(--control-neutral-white-only-background\);/
  );
  assert.match(
    aldCss,
    /--cascader-menu-item-color-dangerous-text-default:\s*var\(--text-text-fail-primary-black\);/
  );
});
