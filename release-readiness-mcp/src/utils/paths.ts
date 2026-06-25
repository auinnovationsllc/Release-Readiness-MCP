import path from "node:path";
import { fileURLToPath } from "node:url";

/** Absolute path to the MCP server project root. */
export const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.."
);

export type PathResolveBase = "cwd" | "project";

/**
 * Resolve a report or file path for MCP tools.
 * - Absolute paths are returned unchanged.
 * - Relative paths resolve from process.cwd() by default (tool behavior).
 * - Use resolveFrom: "project" for bundled MCP server resources only.
 */
export function resolveReportPath(
  reportPath: string,
  resolveFrom: PathResolveBase = "cwd"
): string {
  if (path.isAbsolute(reportPath)) {
    return path.normalize(reportPath);
  }

  const base = resolveFrom === "cwd" ? process.cwd() : projectRoot;
  return path.resolve(base, reportPath);
}

/** Resolve paths relative to the MCP server project root (resources, QA gates). */
export function resolveProjectPath(relativeOrAbsolute: string): string {
  return resolveReportPath(relativeOrAbsolute, "project");
}
