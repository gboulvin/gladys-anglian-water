// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST mirror the manifest `default` values.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  refresh_token: '',
  account_number: '',
  // Seconds between two cloud reads. The meter data lags by a day anyway, and
  // Home Assistant polls hourly.
  poll_frequency: 3600,
  // Reserved key (NOT in config_schema): only meaningful with two transports.
  // This integration is cloud-only, so the code does not read it.
  GLADYS_PREFER_LOCAL: true,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    refresh_token: String(raw.refresh_token ?? '').trim(),
    account_number: String(raw.account_number ?? '').trim(),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
    GLADYS_PREFER_LOCAL: raw.GLADYS_PREFER_LOCAL !== false,
  };
}

export const isConfigured = (config) => Boolean(config.refresh_token && config.account_number);
