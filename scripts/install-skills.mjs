#!/usr/bin/env node
// Install Spiral / ALD / ThemeCat skills from Devkit/skills/ into user-global
// directories for Antigravity, Claude Code, Cursor, or Codex.
import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS_SRC = join(REPO_ROOT, "skills");

export function clientDestinations(home = homedir()) {
  return {
    antigravity: join(home, ".agents", "skills"),
    claude: join(home, ".claude", "skills"),
    cursor: join(home, ".cursor", "skills"),
    codex: join(home, ".codex", "skills"),
  };
}

export async function installSkills({
  client = "all",
  only,
  dryRun = false,
  home = homedir(),
  skillsSrc = SKILLS_SRC,
} = {}) {
  const destMap = clientDestinations(home);
  const targets =
    client === "all"
      ? Object.entries(destMap)
      : destMap[client]
        ? [[client, destMap[client]]]
        : null;
  if (!targets) {
    throw new Error(
      `Unknown --client "${client}". Expected one of: all, ${Object.keys(destMap).join(", ")}`
    );
  }

  const entries = await readdir(skillsSrc, { withFileTypes: true });
  const filterSet = only?.length ? new Set(only) : null;
  const skills = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !filterSet || filterSet.has(name))
    .sort();

  if (filterSet) {
    for (const requested of filterSet) {
      if (!skills.includes(requested)) {
        throw new Error(`Skill "${requested}" not found in ${skillsSrc}`);
      }
    }
  }

  const installed = [];
  for (const [clientName, destRoot] of targets) {
    if (!dryRun) await mkdir(destRoot, { recursive: true });
    for (const skill of skills) {
      const from = join(skillsSrc, skill);
      const to = join(destRoot, skill);
      if (!dryRun) {
        await rm(to, { recursive: true, force: true });
        await cp(from, to, { recursive: true });
      }
      installed.push({ client: clientName, skill, from, to });
    }
  }
  return { dryRun, skills, count: installed.length, installed };
}

const USAGE = `install-skills — sync Devkit/skills/ into AI client global skill folders

Usage: node scripts/install-skills.mjs [options]

Options:
  --client <name>   antigravity | claude | cursor | codex | all (default: all)
  --only <list>     comma-separated skill names (e.g. ald-align,themecat-sync)
  --dry-run         print planned destinations without copying files
`;

export async function main(argv = process.argv.slice(2)) {
  const { values } = parseArgs({
    args: argv,
    options: {
      client: { type: "string" },
      only: { type: "string" },
      "dry-run": { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
    strict: true,
    allowPositionals: false,
  });
  if (values.help) {
    console.log(USAGE);
    return;
  }
  const only = values.only
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const result = await installSkills({
    client: values.client ?? "all",
    only,
    dryRun: Boolean(values["dry-run"]),
  });
  console.log(JSON.stringify(result, null, 2));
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
