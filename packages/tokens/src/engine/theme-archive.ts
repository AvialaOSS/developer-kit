import { parseThemePackage, type ThemePackage } from "./theme-package";
import type { ProjectRelease } from "./project-theme";

// Version of the private npm wrapper, independent of the embedded Base release.
export const THEME_ARCHIVE_VERSION = "0.2.0";

/** A portable, unpublished npm package; its base snapshot stays outside ThemePackage. */
export function themePackageFiles(
  input: ThemePackage,
  base: ProjectRelease
): Record<string, string> {
  const theme = parseThemePackage(input);
  if (
    theme.base.projectId !== base.projectId ||
    theme.base.version !== base.version ||
    theme.base.contentHash !== base.contentHash
  )
    throw new Error("Theme package and base release do not match");
  const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
  return {
    "package.json": json({
      name: `@aviala-bot/${theme.meta.name}`,
      version: THEME_ARCHIVE_VERSION,
      private: true,
      description:
        theme.meta.description ?? "Local brand theme draft for Spiral v4",
      type: "module",
      sideEffects: false,
      main: "./index.cjs",
      module: "./index.js",
      types: "./index.d.ts",
      exports: {
        ".": {
          types: "./index.d.ts",
          import: "./index.js",
          require: "./index.cjs",
        },
        "./theme.json": "./theme.json",
        "./base-release.json": "./base-release.json",
      },
      files: [
        "index.js",
        "index.cjs",
        "index.d.ts",
        "theme.json",
        "base-release.json",
      ],
      peerDependencies: { "@aviala-design/spiral": "^4.0.0-next.0" },
    }),
    "theme.json": json(theme),
    "base-release.json": json(base),
    "index.js": [
      'import { defineTheme } from "@aviala-design/spiral";',
      'import themePackage from "./theme.json" with { type: "json" };',
      'import base from "./base-release.json" with { type: "json" };',
      "export default defineTheme({ package: themePackage, base });",
      "",
    ].join("\n"),
    "index.cjs": [
      'const { defineTheme } = require("@aviala-design/spiral");',
      "module.exports = defineTheme({",
      '  package: require("./theme.json"),',
      '  base: require("./base-release.json"),',
      "});",
      "",
    ].join("\n"),
    "index.d.ts":
      'import type { DefinedTheme } from "@aviala-design/spiral";\ndeclare const theme: DefinedTheme;\nexport default theme;\n',
  };
}

/** Minimal POSIX ustar archive of the six fixed package files, with npm's package/ prefix. */
export function themePackageTar(
  files: Record<string, string>
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const entries = Object.entries(files).map(([name, text]) => ({
    name: `package/${name}`,
    bytes: encoder.encode(text),
  }));
  const size = entries.reduce(
    (sum, { bytes }) => sum + 512 + Math.ceil(bytes.length / 512) * 512,
    1024
  );
  const tar = new Uint8Array(size);
  let offset = 0;
  for (const { name, bytes } of entries) {
    if (!/^package\/[a-z.-]+$/.test(name) || name.length > 100)
      throw new Error(`Invalid archive file name: ${name}`);
    const header = new Uint8Array(512);
    const text = (start: number, value: string) =>
      header.set(encoder.encode(value), start);
    const octal = (start: number, width: number, value: number) =>
      text(start, value.toString(8).padStart(width - 1, "0") + "\0");
    text(0, name);
    octal(100, 8, 0o644);
    octal(108, 8, 0);
    octal(116, 8, 0);
    octal(124, 12, bytes.length);
    octal(136, 12, 0);
    header.fill(32, 148, 156);
    text(156, "0");
    text(257, "ustar\0");
    text(263, "00");
    const checksum = header.reduce((sum, byte) => sum + byte, 0);
    text(148, checksum.toString(8).padStart(6, "0") + "\0 ");
    tar.set(header, offset);
    tar.set(bytes, offset + 512);
    offset += 512 + Math.ceil(bytes.length / 512) * 512;
  }
  return tar;
}
