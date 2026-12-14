#!/usr/bin/env node
// Launch or hand off an independent Devkit Spiral task across AI coding clients
// (Antigravity Connect RPC, Claude Code, Codex CLI, handoff-file, or clipboard).
import { spawn, spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { tokenCssName } from "./token-helper.mjs";

export const CONVERSATION_PATH =
  "/product.v1.ConversationService/CreateConversation";

const TASK_TYPES = ["new-component", "modify-component", "token-change"];
const TARGETS = [
  "auto",
  "antigravity",
  "claude",
  "codex",
  "handoff-file",
  "clipboard",
];

const DEVKIT_REQUIREMENTS = `## Devkit requirements (mandatory)

Work inside the Devkit monorepo and follow these skills exactly:
- skills/spiral-component/SKILL.md — component workflow, file layout, exports
- skills/spiral-tokens-css/SKILL.md — semantic effects CSS and class<->CSS sync
- skills/spiral-changelog/SKILL.md — changelog entry + changeset for user-visible changes
- AGENTS.md — monorepo rules, including:

1. Cross-platform hygiene check (class <-> CSS sync, hardcoded colors, inline SVG whitelist, /form isolation):
   pnpm check:hygiene
2. Gates: pnpm typecheck && pnpm lint && pnpm build (in PowerShell 5.1 run sequentially with ; and check $LASTEXITCODE) — all must pass.
3. Headless visual self-check: render the component (Storybook/playground), capture a screenshot, and compare it against the Figma screenshot referenced above before declaring the task done.`;

export function buildSpiralPrompt(spec) {
  if (!spec || typeof spec !== "object")
    throw new Error("spec must be a JSON object");
  if (!TASK_TYPES.includes(spec.taskType))
    throw new Error(`taskType must be one of: ${TASK_TYPES.join(", ")}`);
  if (!spec.component || typeof spec.component !== "string")
    throw new Error("spec.component is required");
  if (!spec.branch || typeof spec.branch !== "string")
    throw new Error("spec.branch is required");
  const figma = Array.isArray(spec.figma) ? spec.figma : [];
  if (!figma.length)
    throw new Error(
      "spec.figma must list at least one {url, nodeId} reference"
    );
  const tokens = Array.isArray(spec.tokens) ? spec.tokens : [];

  const figmaLines = figma
    .map((ref) => `- ${ref.url}${ref.nodeId ? ` (node ${ref.nodeId})` : ""}`)
    .join("\n");
  const tokenTable = tokens.length
    ? [
        "| Token path | CSS variable | Type | Value / alias target |",
        "| --- | --- | --- | --- |",
        ...tokens.map((token) => {
          const path = Array.isArray(token.path)
            ? token.path.join("/")
            : String(token.path ?? "");
          const css =
            token.cssName ??
            tokenCssName({
              path: Array.isArray(token.path) ? token.path : path.split("/"),
            });
          const kind = token.unit ? `${token.type}/${token.unit}` : token.type;
          const baseTarget =
            token.alias ??
            token.target ??
            (token.value === undefined ? "" : JSON.stringify(token.value));
          const value =
            token.alpha !== undefined && token.alias
              ? `${baseTarget} @ ${Math.round(token.alpha * 100)}%`
              : baseTarget;
          return `| ${path} | ${css} | ${kind ?? ""} | ${value} |`;
        }),
      ].join("\n")
    : "_No component-level token changes._";

  return `# Spiral task: ${spec.taskType} — ${spec.component}

You are an independent Devkit Spiral maintainer session. Implement the
component/token change described below; the ALD Base alignment (workspace
draft, Git commit, Figma variable writeback) has already been completed by the
upstream ald-align workflow.

## Figma references

${figmaLines}

## Component-level token mapping (drafted/committed upstream)

${tokenTable}

## Git

- Target branch: \`${spec.branch}\` — check it out before editing; do not commit to main.
${spec.workspaceId ? `- ALD workspace: ${spec.workspaceId}\n` : ""}${spec.commit ? `- Base commit: ${spec.commit}\n` : ""}
${DEVKIT_REQUIREMENTS}
${spec.notes ? `\n## Additional notes\n\n${spec.notes}\n` : ""}`;
}

export function buildConversationPayload({
  projectId,
  title,
  model,
  tags = ["ald-align", "spiral"],
  prompt,
}) {
  if (!prompt) throw new Error("prompt is required");
  const promptItems = Array.isArray(prompt)
    ? prompt
    : [{ text: String(prompt) }];
  return {
    ...(projectId ? { projectId } : {}),
    ...(title === undefined ? {} : { title }),
    ...(model === undefined ? {} : { model }),
    ...(Array.isArray(tags) && tags.length > 0 ? { tags } : {}),
    prompt: promptItems,
  };
}

export function resolveAddress(explicit) {
  const raw = explicit ?? process.env.ANTIGRAVITY_LS_ADDRESS;
  if (!raw || !String(raw).trim()) return null;
  const text = String(raw).trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(text) ? text : `http://${text}`;
}

export async function createConversation({
  address,
  csrfToken,
  projectId,
  title,
  model,
  prompt,
  fetchImpl = fetch,
}) {
  const base = resolveAddress(address);
  if (!base)
    throw new Error(
      "ANTIGRAVITY_LS_ADDRESS is not set. Re-run with --target handoff-file " +
        "or --dry-run to write/print the prompt for your client manually."
    );
  const payload = buildConversationPayload({ projectId, title, model, prompt });
  const url = `${base}${CONVERSATION_PATH}`;
  let response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "connect-protocol-version": "1",
        "x-antigravity-csrf-token":
          csrfToken ?? process.env.ANTIGRAVITY_CSRF_TOKEN ?? "",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    throw new Error(
      `Could not reach the Antigravity language server at ${url} ` +
        `(${error.message}). If the sandbox blocks localhost HTTP, re-run ` +
        "with --target handoff-file or --dry-run to hand off the prompt manually."
    );
  }
  const text = await response.text();
  if (!response.ok)
    throw new Error(
      `CreateConversation failed: HTTP ${response.status} ${text.slice(0, 400)}`
    );
  return { url, payload, response: text ? JSON.parse(text) : null };
}

export function copyToClipboard(text, platform = process.platform) {
  const candidates =
    platform === "win32"
      ? [["clip", []]]
      : platform === "darwin"
        ? [["pbcopy", []]]
        : [
            ["wl-copy", []],
            ["xclip", ["-selection", "clipboard"]],
            ["xsel", ["--clipboard", "--input"]],
          ];
  for (const [cmd, args] of candidates) {
    try {
      const res = spawnSync(cmd, args, {
        input: text,
        encoding: "utf8",
        stdio: ["pipe", "ignore", "ignore"],
        timeout: 5000,
      });
      if (res.status === 0) return true;
    } catch {
      // Try next clipboard utility
    }
  }
  return false;
}

function timestampSlug(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  );
}

export async function writeHandoffFile({
  component,
  prompt,
  outDir = ".spiral-handoffs",
  clipboard = true,
  dryRun = false,
}) {
  const slug = String(component)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const dir = resolve(outDir);
  const fileName = `${slug || "spiral"}-${timestampSlug()}.md`;
  const handoffFile = join(dir, fileName);
  let copiedToClipboard = false;
  if (!dryRun) {
    await mkdir(dir, { recursive: true });
    await writeFile(handoffFile, prompt, "utf8");
    if (clipboard) copiedToClipboard = copyToClipboard(prompt);
  }
  return {
    target: "handoff-file",
    handoffFile,
    copiedToClipboard,
    nextCommands: {
      claude: `claude -p "$(cat ${handoffFile})"`,
      codex: `codex exec "$(cat ${handoffFile})"`,
      cursor: `Open ${handoffFile} and paste into a new Cursor Agent chat in Devkit`,
      generic: `Open ${handoffFile} in a new Devkit Spiral session`,
    },
  };
}

export function launchCliTarget({
  target,
  prompt,
  handoffFile,
  dryRun = false,
}) {
  const spec =
    target === "claude"
      ? { cmd: "claude", args: ["-p", prompt] }
      : { cmd: "codex", args: ["exec", prompt] };
  if (dryRun) {
    return {
      target,
      handoffFile,
      command: `${spec.cmd} ${spec.args[0]} <prompt>`,
      dryRun: true,
    };
  }
  try {
    const child = spawn(spec.cmd, spec.args, {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    return {
      target,
      handoffFile,
      pid: child.pid ?? null,
      command: `${spec.cmd} ${spec.args[0]} <prompt>`,
    };
  } catch (error) {
    throw new Error(
      `Failed to launch ${spec.cmd} (${error.message}). ` +
        `The prompt was saved to ${handoffFile} so you can run it manually.`
    );
  }
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

const USAGE = `dispatch-spiral — launch or hand off an independent Devkit Spiral session

Usage: node dispatch-spiral.mjs --spec <json-file|-> [options]

Spec fields:
  taskType   "new-component" | "modify-component" | "token-change"
  component  component slug (e.g. "date-picker")
  figma      [{url, nodeId}] — Figma references incl. screenshot source
  branch     target Git branch (e.g. "feat/ald-date-picker")
  tokens     [{path, type, unit?, alias?|value?, cssName?}] — mapping table
  workspaceId?, commit?, notes?

Options:
  --target <mode>             auto | antigravity | claude | codex | handoff-file | clipboard (default: auto)
  --out-dir <dir>             handoff markdown directory (default: .spiral-handoffs)
  --no-clipboard              skip best-effort clipboard copy in handoff-file mode
  --title <text>              Antigravity conversation title
  --model <id>                Antigravity model override
  --address <host:port|url>   override $ANTIGRAVITY_LS_ADDRESS
  --csrf-token <token>        override $ANTIGRAVITY_CSRF_TOKEN
  --project-id <id>           override $ANTIGRAVITY_PROJECT_ID
  --dry-run                   print the resolved payload/handoff without side effects
`;

export async function main(argv = process.argv.slice(2)) {
  const { values } = parseArgs({
    args: argv,
    options: {
      spec: { type: "string" },
      target: { type: "string" },
      "out-dir": { type: "string" },
      "no-clipboard": { type: "boolean" },
      title: { type: "string" },
      model: { type: "string" },
      "dry-run": { type: "boolean" },
      address: { type: "string" },
      "csrf-token": { type: "string" },
      "project-id": { type: "string" },
      help: { type: "boolean", short: "h" },
    },
    strict: true,
    allowPositionals: false,
  });
  if (values.help || !values.spec) {
    console.log(USAGE);
    if (!values.spec && !values.help) process.exitCode = 1;
    return;
  }
  const target = values.target ?? "auto";
  if (!TARGETS.includes(target))
    throw new Error(`--target must be one of: ${TARGETS.join(", ")}`);

  const text =
    values.spec === "-"
      ? await readStdin()
      : await readFile(values.spec, "utf8");
  const spec = JSON.parse(text);
  const prompt = buildSpiralPrompt(spec);
  const projectId = values["project-id"] ?? process.env.ANTIGRAVITY_PROJECT_ID;
  const title = values.title ?? `Spiral: ${spec.taskType} ${spec.component}`;
  const address = resolveAddress(values.address);
  const resolvedTarget =
    target === "auto" ? (address ? "antigravity" : "handoff-file") : target;

  if (values["dry-run"]) {
    if (resolvedTarget === "antigravity" || values.address !== undefined) {
      console.log(
        JSON.stringify(
          {
            target: resolvedTarget,
            url: address ? `${address}${CONVERSATION_PATH}` : null,
            payload: buildConversationPayload({
              projectId: projectId ?? "<ANTIGRAVITY_PROJECT_ID>",
              title,
              model: values.model,
              prompt,
            }),
          },
          null,
          2
        )
      );
      return;
    }
    if (resolvedTarget === "handoff-file") {
      const handoff = await writeHandoffFile({
        component: spec.component,
        prompt,
        outDir: values["out-dir"] ?? ".spiral-handoffs",
        clipboard: !values["no-clipboard"],
        dryRun: true,
      });
      console.log(
        JSON.stringify({ ...handoff, dryRun: true, prompt }, null, 2)
      );
      return;
    }
    if (resolvedTarget === "clipboard") {
      console.log(
        JSON.stringify({ target: "clipboard", dryRun: true, prompt }, null, 2)
      );
      return;
    }
    console.log(
      JSON.stringify(
        launchCliTarget({
          target: resolvedTarget,
          prompt,
          handoffFile: join(
            resolve(values["out-dir"] ?? ".spiral-handoffs"),
            `${spec.component}.md`
          ),
          dryRun: true,
        }),
        null,
        2
      )
    );
    return;
  }

  if (resolvedTarget === "antigravity") {
    const result = await createConversation({
      address: values.address,
      csrfToken: values["csrf-token"],
      projectId,
      title,
      model: values.model,
      prompt,
    });
    console.log(JSON.stringify({ target: "antigravity", ...result }, null, 2));
    return;
  }

  if (resolvedTarget === "clipboard") {
    const ok = copyToClipboard(prompt);
    if (!ok)
      throw new Error(
        "Clipboard utility unavailable. Re-run with --target handoff-file instead."
      );
    console.log(
      JSON.stringify({ target: "clipboard", copiedToClipboard: true }, null, 2)
    );
    return;
  }

  const handoff = await writeHandoffFile({
    component: spec.component,
    prompt,
    outDir: values["out-dir"] ?? ".spiral-handoffs",
    clipboard: resolvedTarget === "handoff-file" && !values["no-clipboard"],
    dryRun: false,
  });

  if (resolvedTarget === "handoff-file") {
    console.log(JSON.stringify(handoff, null, 2));
    return;
  }

  const cliResult = launchCliTarget({
    target: resolvedTarget,
    prompt,
    handoffFile: handoff.handoffFile,
    dryRun: false,
  });
  console.log(JSON.stringify(cliResult, null, 2));
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(`error: ${error.message}`);
    process.exitCode = 1;
  });
}
