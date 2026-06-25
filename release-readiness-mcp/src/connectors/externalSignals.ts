import { getDatadogReleaseSignals } from "./datadogConnector.js";
import { getGithubReleaseSignals } from "./githubConnector.js";
import { getJiraReleaseSignals } from "./jiraConnector.js";
import type { ExternalReleaseSignals } from "../scoring/releaseSignalEnrichment.js";

/** Fetches all external release signals in parallel. */
export async function getExternalReleaseSignals(): Promise<ExternalReleaseSignals> {
  const [github, jira, datadog] = await Promise.all([
    getGithubReleaseSignals(),
    getJiraReleaseSignals(),
    getDatadogReleaseSignals(),
  ]);

  return { github, jira, datadog };
}
