export type AppConfig = {
  port: number;
  microsoftAppId: string;
  microsoftAppPassword: string;
  microsoftAppType: string;
  microsoftAppTenantId?: string;
  dom6StatusUrl: string;
  dom6GameName: string;
  pollIntervalSeconds: number;
  timerWarningHours: number[];
  stateFile: string;
};

function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function env(name: string, fallback: string): string {
  return optionalEnv(name) ?? fallback;
}

function parsePositiveInt(name: string, fallback: number): number {
  const rawValue = optionalEnv(name);
  if (!rawValue) {
    return fallback;
  }

  const value = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return value;
}

function parseWarningHours(): number[] {
  const rawValue = env("TIMER_WARNING_HOURS", "24,6,1");
  const values = rawValue
    .split(",")
    .map((value) => Number.parseFloat(value.trim()))
    .filter((value) => Number.isFinite(value) && value > 0);

  if (values.length === 0) {
    throw new Error("TIMER_WARNING_HOURS must include at least one positive number.");
  }

  return [...new Set(values)].sort((left, right) => right - left);
}

export function loadConfig(): AppConfig {
  return {
    port: parsePositiveInt("PORT", 3978),
    microsoftAppId: env("MICROSOFT_APP_ID", ""),
    microsoftAppPassword: env("MICROSOFT_APP_PASSWORD", ""),
    microsoftAppType: env("MICROSOFT_APP_TYPE", "MultiTenant"),
    microsoftAppTenantId: optionalEnv("MICROSOFT_APP_TENANT_ID"),
    dom6StatusUrl: env(
      "DOM6_STATUS_URL",
      "http://ulm.illwinter.com/dom6/server/MS_DOM6_ThirdTimeCharm.html",
    ),
    dom6GameName: env("DOM6_GAME_NAME", "MS_DOM6_ThirdTimeCharm"),
    pollIntervalSeconds: parsePositiveInt("POLL_INTERVAL_SECONDS", 300),
    timerWarningHours: parseWarningHours(),
    stateFile: env("STATE_FILE", "data/state.json"),
  };
}
