import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import type { PlaywrightReport } from "../../types/releaseTypes.js";
import { resolveProjectPath } from "../../utils/paths.js";
import type { KnowledgeDocument } from "../types.js";

export async function loadKnowledgeSources(options?: {
  knowledgeDir?: string;
  includePlaywrightReport?: boolean;
  reportPath?: string;
}): Promise<KnowledgeDocument[]> {
  const knowledgeDir =
    options?.knowledgeDir ?? resolveProjectPath("resources/knowledge");
  const documents: KnowledgeDocument[] = [];

  documents.push(await loadMarkdownDocument("resources/qa-gates.md", "qa-gates"));
  documents.push(
    ...(await loadReleaseHistoryDocuments("resources/release-history.json"))
  );
  documents.push(...(await loadKnowledgeMarkdownTree(knowledgeDir)));

  if (options?.includePlaywrightReport !== false) {
    documents.push(
      ...(await loadPlaywrightFailureDocuments(
        options?.reportPath ?? "reports/playwright-report.json"
      ))
    );
  }

  return documents.filter((document) => document.content.trim().length > 0);
}

async function loadMarkdownDocument(
  relativePath: string,
  sourceType: KnowledgeDocument["sourceType"]
): Promise<KnowledgeDocument> {
  const absolutePath = resolveProjectPath(relativePath);
  const content = await readFile(absolutePath, "utf-8");
  const title = path.basename(relativePath, path.extname(relativePath));

  return {
    source: relativePath,
    sourceType,
    title,
    content,
  };
}

async function loadReleaseHistoryDocuments(
  relativePath: string
): Promise<KnowledgeDocument[]> {
  const absolutePath = resolveProjectPath(relativePath);
  const raw = await readFile(absolutePath, "utf-8");
  const entries = JSON.parse(raw) as Array<{
    release: string;
    score: number;
    status: string;
    date: string;
  }>;

  return entries.map((entry) => ({
    source: relativePath,
    sourceType: "release-history" as const,
    title: `Release ${entry.release}`,
    content: [
      `Release ${entry.release} readiness score was ${entry.score}/100.`,
      `Status: ${entry.status}.`,
      `Recorded on ${entry.date}.`,
    ].join(" "),
    metadata: {
      release: entry.release,
      tags: [entry.status.toLowerCase()],
    },
  }));
}

async function loadKnowledgeMarkdownTree(
  knowledgeDir: string
): Promise<KnowledgeDocument[]> {
  const documents: KnowledgeDocument[] = [];

  async function walk(currentDir: string, relativeDir: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const absoluteEntryPath = path.join(currentDir, entry.name);
      const relativeEntryPath = path.join(relativeDir, entry.name);

      if (entry.isDirectory()) {
        await walk(absoluteEntryPath, relativeEntryPath);
        continue;
      }

      if (!entry.name.endsWith(".md")) {
        continue;
      }

      const content = await readFile(absoluteEntryPath, "utf-8");
      const sourceType = inferSourceType(relativeEntryPath);

      documents.push({
        source: path.posix.join("resources/knowledge", relativeEntryPath),
        sourceType,
        title: path.basename(entry.name, ".md"),
        content,
      });
    }
  }

  await walk(knowledgeDir, "");
  return documents;
}

function inferSourceType(relativePath: string): KnowledgeDocument["sourceType"] {
  if (relativePath.includes("runbooks")) {
    return "runbook";
  }
  if (relativePath.includes("rca")) {
    return "rca";
  }
  return "runbook";
}

async function loadPlaywrightFailureDocuments(
  reportPath: string
): Promise<KnowledgeDocument[]> {
  try {
    const absolutePath = resolveProjectPath(reportPath);
    const raw = await readFile(absolutePath, "utf-8");
    const report = JSON.parse(raw) as PlaywrightReport;
    return extractPlaywrightFailureDocuments(report, reportPath);
  } catch {
    return [];
  }
}

export function extractPlaywrightFailureDocuments(
  report: PlaywrightReport,
  reportPath: string
): KnowledgeDocument[] {
  const interestingTests = report.tests.filter(
    (test) => test.status === "failed" || test.status === "flaky"
  );

  return interestingTests.map((test) => ({
    source: reportPath,
    sourceType: "playwright-failure" as const,
    title: test.name,
    content: [
      `Test: ${test.name}`,
      `File: ${test.file}`,
      `Status: ${test.status}`,
      test.critical ? "Critical: yes" : "Critical: no",
      test.error ? `Error: ${stripAnsi(test.error)}` : "Error: not provided",
      test.tags?.length ? `Tags: ${test.tags.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    metadata: {
      testName: test.name,
      tags: test.tags,
    },
  }));
}

function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}
