/**
 * Placeholder for future Jira integration.
 * TODO: Connect to Jira API using JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN.
 */

export interface JiraReleaseSignal {
  unresolvedCriticalBugs: number;
  unresolvedHighBugs: number;
}

export async function getJiraReleaseSignalsMock(): Promise<JiraReleaseSignal> {
  return {
    unresolvedCriticalBugs: 0,
    unresolvedHighBugs: 0,
  };
}
