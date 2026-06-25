import { getJiraConfig, isJiraConfigured } from "../config/jira.js";

export interface JiraReleaseSignal {
  unresolvedCriticalBugs: number;
  unresolvedHighBugs: number;
  source: "live" | "mock";
  configured: boolean;
  projectKey: string;
  openIssueKeys: string[];
  message?: string;
}

interface JiraSearchResponse {
  issues: Array<{
    key: string;
    fields?: {
      priority?: { name?: string };
      summary?: string;
    };
  }>;
}

async function jiraFetch<T>(
  path: string,
  config: NonNullable<ReturnType<typeof getJiraConfig>>
): Promise<T> {
  const auth = Buffer.from(`${config.email}:${config.apiToken}`).toString("base64");
  const response = await fetch(`${config.baseUrl}${path}`, {
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Jira API ${response.status} for ${path}: ${body.slice(0, 200)}`
    );
  }

  return response.json() as Promise<T>;
}

export async function getJiraReleaseSignalsMock(): Promise<JiraReleaseSignal> {
  return {
    unresolvedCriticalBugs: 0,
    unresolvedHighBugs: 0,
    source: "mock",
    configured: false,
    projectKey: "",
    openIssueKeys: [],
    message:
      "Jira not configured. Set JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, and JIRA_PROJECT_KEY.",
  };
}

export async function getJiraReleaseSignals(): Promise<JiraReleaseSignal> {
  const config = getJiraConfig();

  if (!config) {
    return getJiraReleaseSignalsMock();
  }

  try {
    const jql = encodeURIComponent(
      `project = "${config.projectKey}" AND statusCategory != Done AND priority in (Highest, High, Critical)`
    );
    const data = await jiraFetch<JiraSearchResponse>(
      `/rest/api/3/search?jql=${jql}&maxResults=50&fields=priority,summary`,
      config
    );

    let critical = 0;
    let high = 0;
    const openIssueKeys: string[] = [];

    for (const issue of data.issues) {
      const priority = issue.fields?.priority?.name?.toLowerCase() ?? "";
      openIssueKeys.push(issue.key);

      if (priority.includes("highest") || priority.includes("critical")) {
        critical += 1;
      } else {
        high += 1;
      }
    }

    return {
      unresolvedCriticalBugs: critical,
      unresolvedHighBugs: high,
      source: "live",
      configured: true,
      projectKey: config.projectKey,
      openIssueKeys: openIssueKeys.slice(0, 5),
      message: `Live data from Jira project ${config.projectKey}.`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[release-readiness-mcp] Jira connector error: ${message}`);

    const mock = await getJiraReleaseSignalsMock();
    return {
      ...mock,
      configured: true,
      message: `Jira configured but API call failed: ${message}`,
    };
  }
}

export { isJiraConfigured };
