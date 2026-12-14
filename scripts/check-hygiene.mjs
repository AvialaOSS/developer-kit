#!/usr/bin/env node
// Cross-platform repository hygiene guard (Windows/macOS/Linux, zero external deps).
// Replaces POSIX-only rg/comm checks and enforces Spiral v4 invariants in CI.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const KNOWN_GHOST_BASELINE = new Set([
  "aviala-design",
  "aviala-theme",
  "aviala-link--",
  "aviala-loading-ring-",
  "aviala-neutral-neutral-12",
]);

export const INLINE_SVG_EXEMPTIONS = new Set([
  "packages/ui/src/components/checkbox-check-icon.tsx",
  "packages/ui/src/components/loading.tsx",
  "packages/ui/src/components/overlay-pointer.tsx",
  "packages/ui/src/components/progress.tsx",
  "packages/ui/src/components/tab.tsx",
  "packages/ui/src/components/video/animated-icon-markup/next.ts",
  "packages/ui/src/components/video/animated-icon-markup/pause.ts",
  "packages/ui/src/components/video/animated-icon-markup/play.ts",
  "packages/ui/src/components/video/animated-icon-markup/previous.ts",
]);

export const HARDCODED_COLOR_EXEMPTIONS = new Set([
  "packages/ui/src/components/color-picker/color-picker-slider.tsx",
]);

function walkFiles(dir, predicate, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, predicate, out);
    else if (predicate(full)) out.push(full);
  }
  return out;
}

function toRelPosix(repoRoot, filePath) {
  return relative(repoRoot, filePath).replaceAll("\\", "/");
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

export function checkClassCssSync(repoRoot = DEFAULT_ROOT) {
  const uiFiles = walkFiles(
    join(repoRoot, "packages/ui/src"),
    (f) => f.endsWith(".tsx") && !f.endsWith(".test.tsx")
  );
  const cssFiles = walkFiles(join(repoRoot, "packages/tokens/src"), (f) =>
    f.endsWith(".css")
  );

  const emitted = new Set();
  for (const file of uiFiles) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/aviala-[a-z0-9_-]+/g)) {
      emitted.add(match[0]);
    }
  }

  const styled = new Set();
  for (const file of cssFiles) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/aviala-[a-z0-9_-]+/g)) {
      styled.add(match[0]);
    }
  }

  const ghostClasses = [...emitted]
    .filter((cls) => !styled.has(cls) && !KNOWN_GHOST_BASELINE.has(cls))
    .sort();
  const deadCssClasses = [...styled].filter((cls) => !emitted.has(cls)).sort();

  return {
    name: "class-css-sync",
    ok: ghostClasses.length === 0,
    emittedCount: emitted.size,
    styledCount: styled.size,
    ghostClasses,
    deadCssCount: deadCssClasses.length,
  };
}

export function checkHardcodedColors(repoRoot = DEFAULT_ROOT) {
  const files = walkFiles(
    join(repoRoot, "packages/ui/src"),
    (f) =>
      f.endsWith(".tsx") &&
      !f.endsWith(".stories.tsx") &&
      !f.endsWith(".test.tsx")
  );
  const hits = [];
  const colorRe = /#[0-9a-fA-F]{3,8}\b|rgba?\(/g;

  for (const file of files) {
    const rel = toRelPosix(repoRoot, file);
    if (HARDCODED_COLOR_EXEMPTIONS.has(rel)) continue;
    const cleaned = stripComments(readFileSync(file, "utf8"));
    const matches = [...cleaned.matchAll(colorRe)].map((m) => m[0]);
    if (matches.length > 0) {
      hits.push({ file: rel, samples: [...new Set(matches)].slice(0, 5) });
    }
  }

  return {
    name: "hardcoded-colors",
    ok: hits.length === 0,
    hits,
  };
}

export function checkInlineSvgExemptions(repoRoot = DEFAULT_ROOT) {
  const files = walkFiles(
    join(repoRoot, "packages/ui/src"),
    (f) =>
      (f.endsWith(".ts") || f.endsWith(".tsx")) &&
      !f.endsWith(".stories.tsx") &&
      !f.endsWith(".test.ts") &&
      !f.endsWith(".test.tsx")
  );
  const unexpected = [];
  for (const file of files) {
    const rel = toRelPosix(repoRoot, file);
    const text = stripComments(readFileSync(file, "utf8"));
    if (/<svg\b/i.test(text) && !INLINE_SVG_EXEMPTIONS.has(rel)) {
      unexpected.push(rel);
    }
  }
  return {
    name: "inline-svg-whitelist",
    ok: unexpected.length === 0,
    unexpected: unexpected.sort(),
  };
}

export function checkFormBundleIsolation(
  repoRoot = DEFAULT_ROOT,
  { requireDist = false } = {}
) {
  const targets = ["packages/ui/dist/index.js", "packages/ui/dist/index.cjs"];
  const checked = [];
  const leaks = [];
  for (const rel of targets) {
    const full = join(repoRoot, rel);
    if (!existsSync(full)) continue;
    checked.push(rel);
    const text = readFileSync(full, "utf8");
    if (text.includes("react-hook-form")) leaks.push(rel);
  }
  if (checked.length === 0) {
    return {
      name: "form-bundle-isolation",
      ok: !requireDist,
      skipped: !requireDist,
      reason: requireDist
        ? "packages/ui/dist/index.{js,cjs} missing (--require-dist)"
        : "packages/ui/dist not built yet",
      leaks: [],
    };
  }
  return {
    name: "form-bundle-isolation",
    ok: leaks.length === 0,
    skipped: false,
    checked,
    leaks,
  };
}

function parseFrontmatterName(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const nameMatch = match[1].match(/^name:\s*(.+)$/m);
  return nameMatch ? nameMatch[1].trim().replace(/^['"]|['"]$/g, "") : null;
}

export function checkSkillsSync(repoRoot = DEFAULT_ROOT) {
  const sourceDir = join(repoRoot, "skills");
  const mirrorDirs = [".cursor/skills", ".claude/skills"];
  const sourceSkills = existsSync(sourceDir)
    ? readdirSync(sourceDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

  const issues = [];
  for (const skill of sourceSkills) {
    const srcSkillMd = join(sourceDir, skill, "SKILL.md");
    if (!existsSync(srcSkillMd)) {
      issues.push(`skills/${skill}/SKILL.md missing`);
      continue;
    }
    const srcName = parseFrontmatterName(readFileSync(srcSkillMd, "utf8"));
    if (srcName !== skill) {
      issues.push(
        `skills/${skill}/SKILL.md frontmatter name="${srcName}" != "${skill}"`
      );
    }
    for (const mirror of mirrorDirs) {
      const mirrorMd = join(repoRoot, mirror, skill, "SKILL.md");
      if (!existsSync(mirrorMd)) {
        issues.push(`${mirror}/${skill}/SKILL.md missing`);
        continue;
      }
      const mirrorName = parseFrontmatterName(readFileSync(mirrorMd, "utf8"));
      if (mirrorName !== skill) {
        issues.push(
          `${mirror}/${skill}/SKILL.md frontmatter name="${mirrorName}" != "${skill}"`
        );
      }
    }
  }

  const sourceSet = new Set(sourceSkills);
  for (const mirror of mirrorDirs) {
    const mirrorRoot = join(repoRoot, mirror);
    if (!existsSync(mirrorRoot)) continue;
    for (const entry of readdirSync(mirrorRoot, { withFileTypes: true })) {
      if (entry.isDirectory() && !sourceSet.has(entry.name)) {
        issues.push(`Orphan redirector: ${mirror}/${entry.name}`);
      }
    }
  }

  return {
    name: "skills-sync",
    ok: issues.length === 0,
    skillCount: sourceSkills.length,
    issues,
  };
}

export function checkDocContracts(repoRoot = DEFAULT_ROOT) {
  const pkgPath = join(repoRoot, "packages/ui/package.json");
  const issues = [];
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    const reactPeer = pkg.peerDependencies?.react ?? "";
    if (!reactPeer.includes("19")) {
      issues.push(
        `Unexpected packages/ui peerDependencies.react: "${reactPeer}"`
      );
    }
  }

  const stalePatterns = [
    { re: /React\s*(?:≥|>=)\s*18/i, label: "stale React >=18 requirement" },
    {
      re: /the subpath split is Wave 4a/i,
      label: "stale unshipped Wave 4a warning",
    },
    {
      re: /built on shadcn\/ui,\s*Radix UI/i,
      label: "stale Radix UI runtime claim",
    },
  ];
  for (const rel of [
    "AGENTS.md",
    "CONSUMER.md",
    "README.md",
    "packages/ui/README.md",
  ]) {
    const full = join(repoRoot, rel);
    if (!existsSync(full)) {
      issues.push(`Missing active doc: ${rel}`);
      continue;
    }
    const text = readFileSync(full, "utf8");
    for (const { re, label } of stalePatterns) {
      if (re.test(text)) issues.push(`${rel}: contains ${label}`);
    }
  }

  return {
    name: "doc-contracts",
    ok: issues.length === 0,
    issues,
  };
}

export function runAllChecks(repoRoot = DEFAULT_ROOT, options = {}) {
  const results = [
    checkClassCssSync(repoRoot),
    checkHardcodedColors(repoRoot),
    checkInlineSvgExemptions(repoRoot),
    checkFormBundleIsolation(repoRoot, options),
    checkSkillsSync(repoRoot),
    checkDocContracts(repoRoot),
  ];
  return { ok: results.every((r) => r.ok), results };
}

export async function main(argv = process.argv.slice(2)) {
  const cleanedArgv = argv[0] === "--" ? argv.slice(1) : argv;
  const { values } = parseArgs({
    args: cleanedArgv,
    options: {
      "require-dist": { type: "boolean" },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
    strict: true,
    allowPositionals: false,
  });
  if (values.help) {
    console.log(
      "Usage: node scripts/check-hygiene.mjs [--require-dist] [--json]"
    );
    return;
  }
  const report = runAllChecks(DEFAULT_ROOT, {
    requireDist: Boolean(values["require-dist"]),
  });
  if (values.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    for (const item of report.results) {
      const badge = item.ok ? (item.skipped ? "SKIP" : "PASS") : "FAIL";
      console.log(`[${badge}] ${item.name}`);
      if (!item.ok || item.skipped) {
        console.log(`       ${JSON.stringify(item)}`);
      }
    }
  }
  if (!report.ok) process.exitCode = 1;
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
