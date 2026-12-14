import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const outFlag = process.argv.indexOf("--out");
const outDir = path.resolve(
  repoRoot,
  (outFlag >= 0 && process.argv[outFlag + 1]) || "docs-next-dist"
);

const SITE = "https://avialaoss.github.io/developer-kit";

const readJson = (rel) =>
  JSON.parse(readFileSync(path.join(repoRoot, rel), "utf8"));

const uiPkg = readJson("packages/ui/package.json");
const tokensPkg = readJson("packages/tokens/package.json");
const catalog = readJson("packages/ui/dist/component-catalog.json");
const props = readJson("packages/ui/dist/props.json");
const aldProject = readJson(
  "packages/tokens/source/theme-engine/ald.project.json"
);

function tokenCssName(token) {
  return (
    token.cssName ??
    "--" +
      token.path
        .join("-")
        .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .toLowerCase()
  );
}

function describeTokenValue(value, tokensById) {
  if (!value || typeof value !== "object") return value ?? null;
  if (value.kind === "alias") {
    const target = tokensById.get(value.targetId);
    return {
      kind: "alias",
      targetId: value.targetId,
      targetPath: target ? target.path.join("/") : null,
    };
  }
  if (value.kind === "literal") return { kind: "literal", value: value.value };
  return { kind: value.kind };
}

function buildTokenIndex() {
  const collectionsById = new Map(
    (aldProject.collections ?? []).map((c) => [c.id, c])
  );
  const tokensById = new Map((aldProject.tokens ?? []).map((t) => [t.id, t]));
  const componentNames = new Set();
  const tokens = [];
  for (const token of aldProject.tokens ?? []) {
    if (token.layer !== "component") continue;
    if (token.path?.[0]) componentNames.add(token.path[0]);
    const collection = collectionsById.get(token.collectionId);
    tokens.push({
      id: token.id,
      path: token.path.join("/"),
      cssName: tokenCssName(token),
      type: token.type,
      ...(token.unit === undefined ? {} : { unit: token.unit }),
      collection: collection?.name ?? token.collectionId,
      value: describeTokenValue(
        token.valuesByMode?.[collection?.defaultModeId],
        tokensById
      ),
    });
  }
  return {
    schemaVersion: 1,
    projectId: aldProject.id,
    draftRevision: aldProject.draftRevision ?? 0,
    tokensVersion: tokensPkg.version,
    collections: (aldProject.collections ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      axis: c.axis,
      modes: (c.modes ?? []).map((m) => m.name),
      defaultModeId: c.defaultModeId,
    })),
    components: [...componentNames].sort(),
    tokens,
  };
}

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

function buildLlmsTxt() {
  const names = catalog.components.map((c) => c.name).join(", ");
  return `# Spiral v4 (@aviala-design/spiral) — Coding Agent Guide

> Standalone docs for the Spiral v4 experimental prerelease (\`next\` dist-tag).
> Human docs: ${SITE}/

## Versions

- @aviala-design/spiral: ${uiPkg.version} (install via the \`next\` dist-tag)
- @aviala-design/tokens: ${tokensPkg.version} (transitive dependency)
- Install: \`pnpm add @aviala-design/spiral@next\`
- Requires React >=19 and react-dom >=19 (peer dependencies).

## Setup (one CSS import, no Tailwind)

\`\`\`tsx
import "@aviala-design/spiral/styles.css";
import { ThemeProvider, Button } from "@aviala-design/spiral";

export function App() {
  return (
    <ThemeProvider defaultMode="light" defaultPresetId="ald">
      <Button mode="primary">Hello Spiral</Button>
    </ThemeProvider>
  );
}
\`\`\`

- Import styles.css exactly once at the app entry. No tailwindcss, no @source scanning.
- Wrap Spiral UI in ThemeProvider. defaultPresetId="ald" uses the built-in ALD theme.

## Entrypoints

| Import | Contents | Extra peers |
| --- | --- | --- |
| @aviala-design/spiral | Components, ThemeProvider, defineTheme, hooks | react >=19, react-dom >=19 |
| @aviala-design/spiral/form | Form, FormField, form bindings | react-hook-form >=7.50 |
| @aviala-design/spiral/styles.css | All CSS: tokens, effects, ALD theme, utilities | — |
| @aviala-design/spiral/component-catalog.json | Machine-readable component index | — |
| @aviala-design/spiral/props.json | Machine-readable props reference | — |
| ${SITE}/token-index.json | Compact ALD component-token index (for ThemeCat / designers) | — |

## v3 -> v4 breaking changes

- Primitives migrated from Radix UI to @ui-sdk/core + @ui-sdk/react (bundled dependencies; do not install Radix yourself).
- React >=19 required (was >=18).
- @aviala-design/tokens@next: CSS variables renamed --special-effort-* -> --special-effect-*; effects split into basicEffect / specialEffect.
- initKeyboardFocus() is auto-initialized by ThemeProvider; do not call it manually.
- Custom themes: defineTheme({ package, base }) returns a frozen registry entry; pass it via <ThemeProvider themes={[entry]}> (optionally defaultThemeId). ThemeCat 0.2.0 packages can also be passed directly via <ThemeProvider theme={omniWeb}>.
- Preset color palettes are now 12-step ramps.
- Upload list rendering split into UploadList / UploadListItem.
- SegmentatorGroup adds appearance="normal" ("themed" | "normal", default "themed").

## Forbidden consumer patterns

- Do not import individual *-effects.css files as the default path; styles.css only.
- Do not add Tailwind just to make Spiral work.
- Do not import Form / FormField from the main entry; use /form + react-hook-form.
- Do not hardcode hex/rgb colors; use the token CSS variables.
- Do not run monorepo scripts (icons:export, changeset, playground) in an app repo.

## Components (${catalog.components.length})

${names}

All components import from @aviala-design/spiral except FormField
(@aviala-design/spiral/form). Full imports, subparts and provider hints:
${SITE}/component-catalog.json

Props (name, type, defaultValue, required, description) per component and part:
${SITE}/props.json

Compact ALD component-token index (for ThemeCat sync without cloning Devkit):
${SITE}/token-index.json

Both files also ship inside the npm package:
node_modules/@aviala-design/spiral/dist/component-catalog.json
node_modules/@aviala-design/spiral/dist/props.json
`;
}

function buildIndexHtml() {
  const dataJson = JSON.stringify({ catalog, props }).replace(/</g, "\\u003c");
  const agentPrompt = `你正在使用 Spiral v4（@aviala-design/spiral@next，要求 React >=19）。请先阅读 ${SITE}/llms.txt；若无法联网，读取本地 node_modules/@aviala-design/spiral/dist/component-catalog.json 与 node_modules/@aviala-design/spiral/dist/props.json。只 import 一次 "@aviala-design/spiral/styles.css"，用 <ThemeProvider defaultMode="light" defaultPresetId="ald"> 包裹组件；表单组件从 @aviala-design/spiral/form 导入（需 react-hook-form >=7.50）。不要引入 Tailwind，不要硬编码颜色。`;

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Spiral v4 (@next 实验版) — Aviala Design</title>
    <meta
      name="description"
      content="Spiral v4 实验版文档：安装、v3 → v4 变化、Coding Agent 指南、组件与 Props 速查。"
    />
    <script>
      try {
        var t = localStorage.getItem("spiral-next-docs-theme");
        if (t === "light" || t === "dark") {
          document.documentElement.setAttribute("data-theme", t);
        }
      } catch (e) {}
    </script>
    <style>
      :root {
        --bg: #f7f8fa;
        --fg: #1a1d21;
        --muted: #5b6470;
        --card: #ffffff;
        --border: #e3e6ea;
        --accent: #2563eb;
        --code-bg: #f0f2f5;
      }
      :root[data-theme="dark"] {
        --bg: #101318;
        --fg: #e6e9ee;
        --muted: #9aa4b2;
        --card: #171b22;
        --border: #2a3038;
        --accent: #6ea8ff;
        --code-bg: #1f242d;
      }
      @media (prefers-color-scheme: dark) {
        :root:not([data-theme="light"]) {
          --bg: #101318;
          --fg: #e6e9ee;
          --muted: #9aa4b2;
          --card: #171b22;
          --border: #2a3038;
          --accent: #6ea8ff;
          --code-bg: #1f242d;
        }
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        background: var(--bg);
        color: var(--fg);
        font-family:
          -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
          "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        line-height: 1.65;
      }
      main {
        max-width: 960px;
        margin: 0 auto;
        padding: 24px 20px 64px;
      }
      a {
        color: var(--accent);
        text-decoration: none;
      }
      a:hover {
        text-decoration: underline;
      }
      code,
      pre {
        font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo,
          Consolas, monospace;
        font-size: 0.875em;
      }
      code {
        background: var(--code-bg);
        border-radius: 4px;
        padding: 1px 5px;
      }
      pre {
        background: var(--code-bg);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 14px 16px;
        overflow-x: auto;
        line-height: 1.55;
      }
      pre code {
        background: none;
        padding: 0;
      }
      header h1 {
        margin: 0;
        font-size: 1.6rem;
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .header-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
      }
      .badge {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--accent);
        border: 1px solid var(--accent);
        border-radius: 999px;
        padding: 2px 10px;
        white-space: nowrap;
      }
      .versions {
        color: var(--muted);
        margin: 8px 0 0;
        font-size: 0.9rem;
      }
      .links {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 16px;
        margin-top: 12px;
        font-size: 0.9rem;
      }
      section {
        margin-top: 40px;
      }
      h2 {
        font-size: 1.25rem;
        border-bottom: 1px solid var(--border);
        padding-bottom: 8px;
      }
      h4 {
        margin: 18px 0 6px;
      }
      ul {
        padding-left: 22px;
      }
      li {
        margin: 6px 0;
      }
      button {
        font: inherit;
        font-size: 0.8rem;
        color: var(--fg);
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 6px;
        padding: 4px 12px;
        cursor: pointer;
      }
      button:hover {
        border-color: var(--accent);
        color: var(--accent);
      }
      .code-block {
        position: relative;
      }
      .code-block .copy-btn {
        position: absolute;
        top: 8px;
        right: 8px;
      }
      .search-row {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 14px 0;
        flex-wrap: wrap;
      }
      #component-search {
        flex: 1;
        min-width: 220px;
        font: inherit;
        color: var(--fg);
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 8px 12px;
      }
      #component-search:focus {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
      }
      #component-count {
        color: var(--muted);
        font-size: 0.85rem;
        white-space: nowrap;
      }
      details.card {
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 10px;
        margin: 10px 0;
      }
      details.card summary {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        padding: 12px 16px;
        cursor: pointer;
        list-style: none;
      }
      details.card summary::-webkit-details-marker {
        display: none;
      }
      details.card summary::before {
        content: "▸";
        color: var(--muted);
        transition: transform 0.15s;
      }
      details.card[open] summary::before {
        transform: rotate(90deg);
      }
      .card-name {
        font-weight: 600;
      }
      .card-import {
        color: var(--muted);
        font-size: 0.8rem;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas,
          monospace;
      }
      .tag {
        font-size: 0.7rem;
        color: var(--accent);
        border: 1px solid var(--accent);
        border-radius: 999px;
        padding: 0 8px;
      }
      .card-body {
        padding: 0 16px 16px;
        border-top: 1px solid var(--border);
      }
      .desc {
        color: var(--muted);
        font-size: 0.9rem;
      }
      .table-wrap {
        overflow-x: auto;
      }
      table {
        border-collapse: collapse;
        width: 100%;
        font-size: 0.85rem;
        margin: 10px 0;
      }
      th,
      td {
        text-align: left;
        border: 1px solid var(--border);
        padding: 6px 10px;
        vertical-align: top;
      }
      th {
        background: var(--code-bg);
        white-space: nowrap;
      }
      footer {
        margin-top: 48px;
        color: var(--muted);
        font-size: 0.8rem;
        border-top: 1px solid var(--border);
        padding-top: 16px;
      }
      @media (max-width: 600px) {
        main {
          padding: 16px 12px 48px;
        }
        header h1 {
          font-size: 1.3rem;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <header>
        <div class="header-row">
          <h1>Spiral v4 <span class="badge">@next 实验版</span></h1>
          <button id="theme-toggle" type="button">深色模式</button>
        </div>
        <p class="versions">
          @aviala-design/spiral <code>${escapeHtml(uiPkg.version)}</code> ·
          @aviala-design/tokens <code>${escapeHtml(tokensPkg.version)}</code>
        </p>
        <nav class="links">
          <a href="./llms.txt">llms.txt</a>
          <a href="./component-catalog.json">component-catalog.json</a>
          <a href="./props.json">props.json</a>
          <a href="./token-index.json">token-index.json</a>
          <a href="https://www.npmjs.com/package/@aviala-design/spiral/v/next">npm</a>
          <a href="https://github.com/AvialaOSS/developer-kit/tree/next">GitHub</a>
        </nav>
      </header>

      <section id="quick-start">
        <h2>快速开始（30 秒）</h2>
        <p>要求 <strong>React &gt;=19</strong>（react / react-dom）。</p>
        <div class="code-block">
          <button class="copy-btn" type="button" data-copy="install-code">复制</button>
          <pre id="install-code"><code>pnpm add @aviala-design/spiral@next</code></pre>
        </div>
        <p>
          只需引入一个 CSS 文件（已包含 tokens、组件特效与默认 ALD
          主题），<strong>无需 Tailwind</strong>：
        </p>
        <div class="code-block">
          <button class="copy-btn" type="button" data-copy="quickstart-code">复制</button>
          <pre id="quickstart-code"><code>import "@aviala-design/spiral/styles.css";
import { ThemeProvider, Button } from "@aviala-design/spiral";

export function App() {
  return (
    &lt;ThemeProvider defaultMode="light" defaultPresetId="ald"&gt;
      &lt;Button mode="primary"&gt;Hello Spiral&lt;/Button&gt;
    &lt;/ThemeProvider&gt;
  );
}</code></pre>
        </div>
        <p>
          表单组件走独立子路径 <code>@aviala-design/spiral/form</code>，需安装
          <code>react-hook-form</code>（&gt;=7.50）：
        </p>
        <div class="code-block">
          <button class="copy-btn" type="button" data-copy="form-code">复制</button>
          <pre id="form-code"><code>pnpm add react-hook-form
import { Form, FormField } from "@aviala-design/spiral/form";</code></pre>
        </div>
        <p>
          自定义主题：用 <code>defineTheme</code> 校验主题包并注册到
          <code>ThemeProvider</code>：
        </p>
        <div class="code-block">
          <button class="copy-btn" type="button" data-copy="theme-code">复制</button>
          <pre id="theme-code"><code>import { defineTheme, ThemeProvider } from "@aviala-design/spiral";

const ocean = defineTheme({ package: themePackage, base: baseRelease });

&lt;ThemeProvider themes={[ocean]} defaultThemeId={ocean.id}&gt;
  {/* Spiral UI */}
&lt;/ThemeProvider&gt;</code></pre>
        </div>
      </section>

      <section id="breaking-changes">
        <h2>v3 → v4 核心变化</h2>
        <ul>
          <li>
            底层原语从 Radix UI 迁移到 <code>@ui-sdk/core</code> +
            <code>@ui-sdk/react</code>（已内置，无需自行安装 Radix）。
          </li>
          <li>React 版本要求提升到 <code>&gt;=19</code>。</li>
          <li>
            <code>@aviala-design/tokens@next</code>：CSS 变量
            <code>--special-effort-*</code> 更名为
            <code>--special-effect-*</code>；特效拆分为
            <code>basicEffect</code> / <code>specialEffect</code>。
          </li>
          <li>
            <code>initKeyboardFocus()</code> 由 <code>ThemeProvider</code>
            自动初始化，无需手动调用。
          </li>
          <li>
            自定义主题改用 <code>defineTheme()</code> +
            <code>ThemeProvider</code> 的 <code>themes</code> 注册表。
          </li>
          <li>预设色板升级为 12 阶色阶。</li>
          <li>
            上传列表拆分为 <code>UploadList</code> /
            <code>UploadListItem</code>。
          </li>
          <li>
            <code>SegmentatorGroup</code> 新增
            <code>appearance="normal"</code> 变体（默认仍为 <code>"themed"</code>）。
          </li>
        </ul>
      </section>

      <section id="coding-agent">
        <h2>给 Coding Agent 使用</h2>
        <p>把下面的提示词一键复制给你的 Coding Agent：</p>
        <div class="code-block">
          <button class="copy-btn" type="button" data-copy="agent-prompt">复制</button>
          <pre id="agent-prompt"><code>${escapeHtml(agentPrompt)}</code></pre>
        </div>
        <p>机器可读端点：</p>
        <ul>
          <li><a href="${SITE}/llms.txt">${SITE}/llms.txt</a></li>
          <li>
            <a href="${SITE}/component-catalog.json">${SITE}/component-catalog.json</a>
          </li>
          <li><a href="${SITE}/props.json">${SITE}/props.json</a></li>
          <li><a href="${SITE}/token-index.json">${SITE}/token-index.json</a></li>
        </ul>
      </section>

      <section id="components">
        <h2>组件与 Props 速查</h2>
        <div class="search-row">
          <input
            id="component-search"
            type="search"
            placeholder="搜索组件 / 导出名 / Prop…"
            aria-label="搜索组件"
          />
          <span id="component-count"></span>
        </div>
        <div id="component-list"></div>
        <p id="component-empty" class="desc" hidden>没有匹配的组件。</p>
      </section>

      <footer>
        由 <code>scripts/build-next-docs.mjs</code> 生成 · 数据来源
        <code>packages/ui/dist/component-catalog.json</code> 与
        <code>packages/ui/dist/props.json</code>
      </footer>
    </main>

    <script type="application/json" id="spiral-data">${dataJson}</script>
    <script>
      (function () {
        "use strict";
        var data = JSON.parse(
          document.getElementById("spiral-data").textContent
        );
        var components = data.catalog.components;
        var propsMap = data.props;

        function esc(value) {
          return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
        }

        function propTable(list) {
          if (!list || !list.length) return "";
          var rows = list
            .map(function (p) {
              return (
                "<tr><td><code>" +
                esc(p.name) +
                "</code></td><td><code>" +
                esc(p.type) +
                "</code></td><td>" +
                (p.defaultValue != null
                  ? "<code>" + esc(p.defaultValue) + "</code>"
                  : "—") +
                "</td><td>" +
                (p.required ? "yes" : "no") +
                "</td><td>" +
                esc(p.description || "") +
                "</td></tr>"
              );
            })
            .join("");
          return (
            '<div class="table-wrap"><table><thead><tr><th>name</th><th>type</th><th>defaultValue</th><th>required</th><th>description</th></tr></thead><tbody>' +
            rows +
            "</tbody></table></div>"
          );
        }

        function renderCard(c) {
          var entry = propsMap[c.name] || {};
          var names = [c.exportName].concat(c.parts || []);
          var importLine =
            "import { " + names.join(", ") + ' } from "' + c.import + '";';
          var html = '<details class="card">';
          html +=
            '<summary><span class="card-name">' + esc(c.name) + "</span>";
          if (c.isProvider) html += '<span class="tag">Provider</span>';
          html +=
            '<span class="card-import">' + esc(c.import) + "</span></summary>";
          html += '<div class="card-body">';
          if (entry.description) {
            html += '<p class="desc">' + esc(entry.description) + "</p>";
          }
          html += "<pre><code>" + esc(importLine) + "</code></pre>";
          if (c.parts && c.parts.length) {
            html +=
              '<p class="desc">子组件：<code>' +
              c.parts.map(esc).join("</code>、<code>") +
              "</code></p>";
          }
          html += propTable(entry.props);
          if (!entry.props || !entry.props.length) {
            html += '<p class="desc">（无公开 Props）</p>';
          }
          (entry.parts || []).forEach(function (part) {
            html += "<h4>" + esc(part.displayName) + "</h4>";
            if (part.description) {
              html += '<p class="desc">' + esc(part.description) + "</p>";
            }
            html += propTable(part.props);
          });
          html += "</div></details>";
          return html;
        }

        var listEl = document.getElementById("component-list");
        var countEl = document.getElementById("component-count");
        var emptyEl = document.getElementById("component-empty");
        var searchEl = document.getElementById("component-search");

        listEl.innerHTML = components.map(renderCard).join("");

        var cards = listEl.querySelectorAll("details.card");
        var entries = [];
        for (var i = 0; i < components.length; i++) {
          var c = components[i];
          var entry = propsMap[c.name] || {};
          var words = [c.name, c.exportName].concat(c.parts || []);
          (entry.props || []).forEach(function (p) {
            words.push(p.name);
          });
          (entry.parts || []).forEach(function (part) {
            words.push(part.displayName);
            (part.props || []).forEach(function (p) {
              words.push(p.name);
            });
          });
          entries.push({ el: cards[i], text: words.join(" ").toLowerCase() });
        }

        function applyFilter() {
          var q = searchEl.value.trim().toLowerCase();
          var shown = 0;
          entries.forEach(function (item) {
            var match = !q || item.text.indexOf(q) !== -1;
            item.el.hidden = !match;
            item.el.open = Boolean(q && match);
            if (match) shown++;
          });
          countEl.textContent = shown + " / " + components.length;
          emptyEl.hidden = shown !== 0;
        }
        searchEl.addEventListener("input", applyFilter);
        applyFilter();

        var root = document.documentElement;
        var toggle = document.getElementById("theme-toggle");
        var media = window.matchMedia("(prefers-color-scheme: dark)");
        function effective() {
          var t = root.getAttribute("data-theme");
          if (t === "light" || t === "dark") return t;
          return media.matches ? "dark" : "light";
        }
        function syncLabel() {
          toggle.textContent =
            effective() === "dark" ? "浅色模式" : "深色模式";
        }
        toggle.addEventListener("click", function () {
          var next = effective() === "dark" ? "light" : "dark";
          root.setAttribute("data-theme", next);
          try {
            localStorage.setItem("spiral-next-docs-theme", next);
          } catch (e) {}
          syncLabel();
        });
        syncLabel();

        Array.prototype.forEach.call(
          document.querySelectorAll(".copy-btn"),
          function (btn) {
            btn.addEventListener("click", function () {
              var target = document.getElementById(
                btn.getAttribute("data-copy")
              );
              if (!target) return;
              var text = target.textContent;
              function done() {
                var old = btn.textContent;
                btn.textContent = "已复制";
                setTimeout(function () {
                  btn.textContent = old;
                }, 1500);
              }
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done, function () {});
              } else {
                var ta = document.createElement("textarea");
                ta.value = text;
                document.body.appendChild(ta);
                ta.select();
                try {
                  document.execCommand("copy");
                  done();
                } catch (e) {}
                document.body.removeChild(ta);
              }
            });
          }
        );
      })();
    </script>
  </body>
</html>
`;
}

const tokenIndex = buildTokenIndex();
mkdirSync(outDir, { recursive: true });
copyFileSync(
  path.join(repoRoot, "packages/ui/dist/component-catalog.json"),
  path.join(outDir, "component-catalog.json")
);
copyFileSync(
  path.join(repoRoot, "packages/ui/dist/props.json"),
  path.join(outDir, "props.json")
);
writeFileSync(
  path.join(outDir, "token-index.json"),
  JSON.stringify(tokenIndex)
);
writeFileSync(path.join(outDir, ".nojekyll"), "");
writeFileSync(path.join(outDir, "llms.txt"), buildLlmsTxt());
writeFileSync(path.join(outDir, "index.html"), buildIndexHtml());

console.log(
  `Built next docs → ${path.relative(repoRoot, outDir)} ` +
    `(${catalog.components.length} components, ${tokenIndex.tokens.length} component tokens, spiral ${uiPkg.version}, tokens ${tokensPkg.version}).`
);
