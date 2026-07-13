import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_PLAYWRIGHT_PROJECT } from "../src/config/defaults.js";
import { resolveReportPath } from "../src/utils/paths.js";

describe("resolveReportPath", () => {
  it("resolves relative report paths from PLAYWRIGHT_PROJECT_PATH", () => {
    const resolved = resolveReportPath("reports/playwright-report.json", "cwd");

    expect(resolved).toBe(
      path.resolve(DEFAULT_PLAYWRIGHT_PROJECT, "reports/playwright-report.json")
    );
  });

  it("returns absolute paths unchanged", () => {
    const absolute = "/tmp/playwright-report.json";
    expect(resolveReportPath(absolute, "cwd")).toBe(absolute);
  });
});
