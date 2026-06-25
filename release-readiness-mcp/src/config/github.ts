export interface GithubConfig {
  token: string;
  owner: string;
  repo: string;
  blockingLabel: string;
  deployEnvironment: string;
  deploymentLookbackDays: number;
}

export function isGithubConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_TOKEN?.trim() &&
      process.env.GITHUB_OWNER?.trim() &&
      process.env.GITHUB_REPO?.trim()
  );
}

export function getGithubConfig(): GithubConfig | null {
  const token = process.env.GITHUB_TOKEN?.trim();
  const owner = process.env.GITHUB_OWNER?.trim();
  const repo = process.env.GITHUB_REPO?.trim();

  if (!token || !owner || !repo) {
    return null;
  }

  const lookbackRaw = process.env.GITHUB_DEPLOYMENT_LOOKBACK_DAYS?.trim();
  const lookbackParsed = lookbackRaw ? Number.parseInt(lookbackRaw, 10) : 7;

  return {
    token,
    owner,
    repo,
    blockingLabel:
      process.env.GITHUB_BLOCKING_LABEL?.trim() || "release-blocker",
    deployEnvironment:
      process.env.GITHUB_DEPLOY_ENVIRONMENT?.trim() || "production",
    deploymentLookbackDays: Number.isFinite(lookbackParsed) ? lookbackParsed : 7,
  };
}
