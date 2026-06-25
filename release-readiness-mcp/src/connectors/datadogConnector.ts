import { getDatadogConfig, isDatadogConfigured } from "../config/datadog.js";

export interface DatadogReleaseSignal {
  errorRatePercent: number;
  activeIncidents: number;
  sloBurnRate: number;
  source: "live" | "mock";
  configured: boolean;
  message?: string;
}

interface DatadogQueryResponse {
  series?: Array<{
    pointlist?: Array<[number, number | null]>;
  }>;
}

interface DatadogIncidentsResponse {
  data?: Array<{ id: string }>;
}

async function datadogFetch<T>(
  path: string,
  config: NonNullable<ReturnType<typeof getDatadogConfig>>
): Promise<T> {
  const response = await fetch(`https://api.${config.site}${path}`, {
    headers: {
      "DD-API-KEY": config.apiKey,
      "DD-APPLICATION-KEY": config.appKey,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Datadog API ${response.status} for ${path}: ${body.slice(0, 200)}`
    );
  }

  return response.json() as Promise<T>;
}

function latestMetricValue(data: DatadogQueryResponse): number {
  const points = data.series?.[0]?.pointlist ?? [];
  for (let i = points.length - 1; i >= 0; i -= 1) {
    const value = points[i]?.[1];
    if (value !== null && value !== undefined) {
      return value;
    }
  }
  return 0;
}

export async function getDatadogReleaseSignalsMock(): Promise<DatadogReleaseSignal> {
  return {
    errorRatePercent: 0,
    activeIncidents: 0,
    sloBurnRate: 0,
    source: "mock",
    configured: false,
    message:
      "Datadog not configured. Set DATADOG_API_KEY and DATADOG_APP_KEY.",
  };
}

export async function getDatadogReleaseSignals(): Promise<DatadogReleaseSignal> {
  const config = getDatadogConfig();

  if (!config) {
    return getDatadogReleaseSignalsMock();
  }

  try {
    const errorQuery = encodeURIComponent(
      "sum:trace.web.errors{*}.as_rate() / sum:trace.web.hits{*}.as_rate() * 100"
    );
    const sloQuery = encodeURIComponent("avg:monitor.slo.burn_rate{*}.rollup(avg, 300)");

    const [errorData, sloData, incidents] = await Promise.all([
      datadogFetch<DatadogQueryResponse>(
        `/api/v1/query?from=${Math.floor(Date.now() / 1000) - 3600}&to=${Math.floor(Date.now() / 1000)}&query=${errorQuery}`,
        config
      ),
      datadogFetch<DatadogQueryResponse>(
        `/api/v1/query?from=${Math.floor(Date.now() / 1000) - 3600}&to=${Math.floor(Date.now() / 1000)}&query=${sloQuery}`,
        config
      ).catch(() => ({ series: [] })),
      datadogFetch<DatadogIncidentsResponse>(
        "/api/v2/incidents?filter[status]=active",
        config
      ).catch(() => ({ data: [] })),
    ]);

    const errorRatePercent = Math.max(0, latestMetricValue(errorData));
    const sloBurnRate = Math.max(0, latestMetricValue(sloData));
    const activeIncidents = incidents.data?.length ?? 0;

    return {
      errorRatePercent,
      activeIncidents,
      sloBurnRate,
      source: "live",
      configured: true,
      message: `Live data from Datadog (${config.site}).`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[release-readiness-mcp] Datadog connector error: ${message}`);

    const mock = await getDatadogReleaseSignalsMock();
    return {
      ...mock,
      configured: true,
      message: `Datadog configured but API call failed: ${message}`,
    };
  }
}

export { isDatadogConfigured };
