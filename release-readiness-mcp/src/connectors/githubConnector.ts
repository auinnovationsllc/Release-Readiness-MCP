import { getGithubConfig, isGithubConfigured } from "../config/github.js";

const GITHUB_API = "https://api.github.com";

export interface GithubReleaseSignal {
  openBlockingIssues: number;
  recentDeploymentFailures: number;
  /** Whether data came from the GitHub API or the offline mock fallback. */
  source: "live" | "mock";
  configured: boolean;
  blockingLabel: string;
  blockingIssueTitles: string[];
  recentFailedWorkflowRuns: number;
  message?: string;
}

interface GithubIssue {
  title: string;
  number: number;
  pull_request?: unknown;
}

interface GithubDeployment {
  id: number;
  created_at: string;
  environment: string;
}

interface GithubDeploymentStatus {
  state: string;
  created_at: string;
}

interface GithubWorkflowRun {
  created_at: string;
  conclusion: string | null;
  status: string;
}

async function githubFetch<T>(
  path: string,
  token: string
): Promise<T> {
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `GitHub API ${response.status} for ${path}: ${body.slice(0, 200)}`
    );
  }

  return response.json() as Promise<T>;
}

function isWithinLookback(isoDate: string, lookbackDays: number): boolean {
  const created = new Date(isoDate).getTime();
  const cutoff = Date.now() - lookbackDays * 24 * 60 * 60 * 1000;
  return created >= cutoff;
}

async function fetchOpenBlockingIssues(
  config: ReturnType<typeof getGithubConfig>
): Promise<{ count: number; titles: string[] }> {
  const label = encodeURIComponent(config!.blockingLabel);
  const issues = await githubFetch<GithubIssue[]>(
    `/repos/${config!.owner}/${config!.repo}/issues?state=open&labels=${label}&per_page=100`,
    config!.token
  );

  const blockingIssues = issues.filter((issue) => !issue.pull_request);

  return {
    count: blockingIssues.length,
    titles: blockingIssues.slice(0, 5).map((issue) => `#${issue.number} ${issue.title}`),
  };
}

async function fetchRecentDeploymentFailures(
  config: NonNullable<ReturnType<typeof getGithubConfig>>
): Promise<number> {
  const env = encodeURIComponent(config.deployEnvironment);
  const deployments = await githubFetch<GithubDeployment[]>(
    `/repos/${config.owner}/${config.repo}/deployments?environment=${env}&per_page=10`,
    config.token
  );

  const recentDeployments = deployments.filter((deployment) =>
    isWithinLookback(deployment.created_at, config.deploymentLookbackDays)
  );

  let failureCount = 0;

  for (const deployment of recentDeployments) {
    const statuses = await githubFetch<GithubDeploymentStatus[]>(
      `/repos/${config.owner}/${config.repo}/deployments/${deployment.id}/statuses`,
      config.token
    );

    const latest = statuses[0];
    if (
      latest &&
      (latest.state === "failure" || latest.state === "error")
    ) {
      failureCount += 1;
    }
  }

  return failureCount;
}

async function fetchRecentFailedWorkflowRuns(
  config: NonNullable<ReturnType<typeof getGithubConfig>>
): Promise<number> {
  const runs = await githubFetch<{ workflow_runs: GithubWorkflowRun[] }>(
    `/repos/${config.owner}/${config.repo}/actions/runs?status=completed&per_page=20`,
    config.token
  );

  return runs.workflow_runs.filter(
    (run) =>
      run.conclusion === "failure" &&
      isWithinLookback(run.created_at, config.deploymentLookbackDays)
  ).length;
}

export async function getGithubReleaseSignalsMock(): Promise<GithubReleaseSignal> {
  return {
    openBlockingIssues: 0,
    recentDeploymentFailures: 0,
    source: "mock",
    configured: false,
    blockingLabel: "release-blocker",
    blockingIssueTitles: [],
    recentFailedWorkflowRuns: 0,
    message:
      "GitHub not configured. Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO.",
  };
}

export async function getGithubReleaseSignals(): Promise<GithubReleaseSignal> {
  const config = getGithubConfig();

  if (!config) {
    return getGithubReleaseSignalsMock();
  }

  try {
    const blocking = await fetchOpenBlockingIssues(config);

    let deploymentFailures = 0;
    let failedWorkflowRuns = 0;

    try {
      deploymentFailures = await fetchRecentDeploymentFailures(config);
    } catch {
      // Repos without GitHub Environments/deployments fall back to Actions.
      failedWorkflowRuns = await fetchRecentFailedWorkflowRuns(config);
    }

    const recentDeploymentFailures =
      deploymentFailures > 0 ? deploymentFailures : failedWorkflowRuns;

    return {
      openBlockingIssues: blocking.count,
      recentDeploymentFailures,
      source: "live",
      configured: true,
      blockingLabel: config.blockingLabel,
      blockingIssueTitles: blocking.titles,
      recentFailedWorkflowRuns: failedWorkflowRuns,
      message: `Live data from ${config.owner}/${config.repo}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[release-readiness-mcp] GitHub connector error: ${message}`);

    const mock = await getGithubReleaseSignalsMock();
    return {
      ...mock,
      configured: true,
      message: `GitHub configured but API call failed: ${message}`,
    };
  }
}

export { isGithubConfigured };
