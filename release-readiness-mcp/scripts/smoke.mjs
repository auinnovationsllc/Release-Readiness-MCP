import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPlaywrightReport } from "../dist/connectors/playwrightReportConnector.js";
import { calculateReleaseReadiness } from "../dist/scoring/releaseScoring.js";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

async function main() {
  const reportPath = path.join(projectRoot, "reports/playwright-report.json");
  const raw = JSON.parse(await readFile(reportPath, "utf-8"));
  const report = await loadPlaywrightReport("reports/playwright-report.json", {
    resolveFrom: "project",
  });
  const result = calculateReleaseReadiness(report);

  if (!raw.summary && !raw.stats) {
    throw new Error("Sample report is missing expected fields");
  }

  if (result.score < 0 || result.score > 100) {
    throw new Error(`Invalid score: ${result.score}`);
  }

  if (!["PASS", "WARNING", "FAIL"].includes(result.status)) {
    throw new Error(`Invalid status: ${result.status}`);
  }

  console.log(
    `smoke ok: score=${result.score} status=${result.status} tests=${report.summary.total}`
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
