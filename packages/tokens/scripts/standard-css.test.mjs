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
