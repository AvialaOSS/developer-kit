import type { ProjectRelease } from "@aviala-design/tokens/project";
import aldProjectJson from "../../../../../packages/tokens/source/theme-engine/ald.project.json?raw";
import { createPreviewBaseRelease } from "./brand-theme";

let pending: Promise<ProjectRelease> | undefined;

/** One in-memory base release for every preview pane and export. */
export function loadPreviewBaseRelease(): Promise<ProjectRelease> {
  pending ??= createPreviewBaseRelease(aldProjectJson);
  return pending;
}
