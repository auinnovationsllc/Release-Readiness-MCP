import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runReleaseReviewAgent } from "../dist/agent/releaseReviewAgent.js";
import {
  formatReleaseReviewReport,
  serializeReleaseReviewResult,
} from "../dist/agent/formatReleaseReview.js";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

function parseArgs(argv) {
  const options = {
    releaseVersion: "upcoming release",
    runTests: false,
    json: false,
    outputPath: "",
    failBelowScore: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--run-tests") {
      options.runTests = true;
      continue;
    }

    if (arg === "--json") {
      options.json = true;
      continue;
    }

    if (arg === "--release-version") {
      options.releaseVersion = argv[index + 1] ?? options.releaseVersion;
      index += 1;
      continue;
    }

    if (arg === "--output") {
      options.outputPath = argv[index + 1] ?? "";
      index += 1;
      continue;
    }

    if (arg === "--fail-below-score") {
      const score = Number.parseInt(argv[index + 1] ?? "", 10);
      options.failBelowScore = Number.isFinite(score) ? score : null;
      index += 1;
    }
  }

  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const result = await runReleaseReviewAgent({
    releaseVersion: options.releaseVersion,
    runPlaywrightTests: options.runTests,
  });

  const output =
    options.json === true
      ? serializeReleaseReviewResult(result)
      : formatReleaseReviewReport(result);

  console.log(output);

  const outputPath = options.outputPath
    ? path.resolve(options.outputPath)
    : path.join(projectRoot, "reports/release-review.json");

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, serializeReleaseReviewResult(result), "utf-8");
  console.error(`[release-agent] wrote ${outputPath}`);

  if (
    options.failBelowScore !== null &&
    result.readiness.score < options.failBelowScore
  ) {
    console.error(
      `[release-agent] score ${result.readiness.score} is below threshold ${options.failBelowScore}`
    );
    process.exit(1);
  }

  if (result.goNoGo === "NO-GO") {
    process.exit(2);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
