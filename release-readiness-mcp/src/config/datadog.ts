export interface DatadogConfig {
  apiKey: string;
  appKey: string;
  site: string;
}

export function isDatadogConfigured(): boolean {
  return Boolean(
    process.env.DATADOG_API_KEY?.trim() && process.env.DATADOG_APP_KEY?.trim()
  );
}

export function getDatadogConfig(): DatadogConfig | null {
  const apiKey = process.env.DATADOG_API_KEY?.trim();
  const appKey = process.env.DATADOG_APP_KEY?.trim();

  if (!apiKey || !appKey) {
    return null;
  }

  return {
    apiKey,
    appKey,
    site: process.env.DATADOG_SITE?.trim() || "datadoghq.com",
  };
}
