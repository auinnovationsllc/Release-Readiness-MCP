/**
 * Placeholder for future Datadog integration.
 * TODO: Connect to Datadog API for production error rates and SLO burn alerts.
 */

export interface DatadogReleaseSignal {
  errorRatePercent: number;
  activeIncidents: number;
  sloBurnRate: number;
}

export async function getDatadogReleaseSignalsMock(): Promise<DatadogReleaseSignal> {
  return {
    errorRatePercent: 0.1,
    activeIncidents: 0,
    sloBurnRate: 0.05,
  };
}
