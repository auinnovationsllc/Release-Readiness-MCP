import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_PLAYWRIGHT_PROJECT } from "../config/defaults.js";

/** Absolute path to the MCP server project root. */
export const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.."
);

export type PathResolveBase = "cwd" | "project";

/**
 * Resolve a report or file path for MCP tools.
 * - Absolute paths are returned unchanged.
 * - Relative paths resolve from PLAYWRIGHT_PROJECT_PATH (or monorepo default).
 *   MCP clients such as Cursor may not honor mcp.json "cwd", so we avoid process.cwd().
 * - Use resolveFrom: "project" for bundled MCP server resources only.
 */
export function resolveReportPath(
  reportPath: string,
  resolveFrom: PathResolveBase = "cwd"
): string {
  if (path.isAbsolute(reportPath)) {
    return path.normalize(reportPath);
  }

  const base = resolveFrom === "cwd" ? DEFAULT_PLAYWRIGHT_PROJECT : projectRoot;
  return path.resolve(base, reportPath);
}

/** Resolve paths relative to the MCP server project root (resources, QA gates). */
export function resolveProjectPath(relativeOrAbsolute: string): string {
  return resolveReportPath(relativeOrAbsolute, "project");
}
