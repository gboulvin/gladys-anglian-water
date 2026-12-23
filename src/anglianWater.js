// -----------------------------------------------------------------------------
// Anglian Water cloud client (the "My Account" app API, as used by the Home
// Assistant integration through the `pyanglianwater` library).
//
// Scope, stated honestly: this client refreshes an access token from a refresh
// token and reads the smart meter data. The interactive sign-in (Azure AD B2C
// pages, with an e-mail code when MFA is on) is NOT reimplemented: the user
// provides a refresh token. The network layer is injectable (`fetchImpl`) so
// the tests never touch the network.
// -----------------------------------------------------------------------------

import { createCipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';

const API_BASE = 'https://apims-waf.awis.systems';
const TOKEN_URL =
  'https://customeronlinejourney.b2clogin.com/customeronlinejourney.onmicrosoft.com/B2C_1A_SIGNUPORSIGNIN/oauth2/v2.0/token';
const CLIENT_ID = '7bba5f84-a1eb-4e58-9940-677a3d35598a';
// Public values embedded in the Anglian Water mobile app (same as pyanglianwater).
const SUBSCRIPTION_KEY = 'adbc43b29a87404cbc297fe6d7a3d10e';
const ACCOUNT_ID_SECRET = 'd8ssmJ1c$qZq441%nC^u0!P!w96K@RdF';
const USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 4 XL) AppleWebKit/537.36 Mobile Safari/537.36';

// `fetch` alone waits up to 5 minutes for a silent server: every request
// gives up after this deadline.
export const REQUEST_TIMEOUT_MS = 15_000;

export const GRANULARITY = { HOURLY: '10', DAILY: '20' };

// Smart meters publish with about a day of lag, up to four days in some areas.
export const MAX_LAG_DAYS = 4;

/**
 * The API expects the account number encrypted (AES-256-CBC, PBKDF2-SHA1 key,
 * salt + iv + ciphertext in base64, then written as hex char codes).
 */
export function encryptAccountId(accountNumber, random = randomBytes) {
  const salt = random(16);
  const iv = random(16);
  const key = pbkdf2Sync(ACCOUNT_ID_SECRET, salt, 100, 32, 'sha1');
  const cipher = createCipheriv('aes-256-cbc', key, iv);
  const encrypted = Buffer.concat([cipher.update(accountNumber, 'utf8'), cipher.final()]);
  const base64 = Buffer.concat([salt, iv, encrypted]).toString('base64');
  return Buffer.from(base64, 'ascii').toString('hex');
}

// The API gives London local times, sometimes without an offset.
function parseReadAt(value) {
  if (typeof value !== 'string') return null;
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

const dayKey = (date) => date.toISOString().slice(0, 10);

/**
 * Reduce a usage response (and the optional cost response) to what the
 * integration publishes, per meter serial number.
 * @returns {Map<string, object>} serial -> summary
 */
export function summarizeUsage(usage, costs, now = new Date()) {
  const result = usage?.result ?? usage ?? {};
  const records = Array.isArray(result) ? result : (result.records ?? []);
  const yesterday = dayKey(new Date(now.getTime() - 24 * 3600 * 1000));
  const meters = new Map();
  for (const record of records) {
    for (const meter of record.meters ?? []) {
      const serial = String(meter.meter_serial_number);
      const entry = meters.get(serial) ?? {
        serial,
        reading: null,
        latestConsumption: null,
        lastReadAt: null,
        yesterdayConsumption: 0,
        hasYesterday: false,
        yesterdayWaterCost: null,
        yesterdaySewerageCost: null,
      };
      const readAt = parseReadAt(meter.read_at);
      const consumption = Number(meter.consumption);
      if (readAt && (!entry.lastReadAt || readAt >= entry.lastReadAt)) {
        entry.lastReadAt = readAt;
        entry.reading = Number.isFinite(Number(meter.read)) ? Number(meter.read) : entry.reading;
        entry.latestConsumption = Number.isFinite(consumption) ? consumption : null;
      }
      if (readAt && dayKey(readAt) === yesterday && Number.isFinite(consumption)) {
        entry.yesterdayConsumption += consumption;
        entry.hasYesterday = true;
      }
      meters.set(serial, entry);
    }
  }
  const cost = costs?.result;
  for (const entry of meters.values()) {
    entry.lagDays = entry.lastReadAt
      ? Math.max(0, Math.floor((now.getTime() - entry.lastReadAt.getTime()) / 86400000))
      : null;
    if (cost && Number.isFinite(Number(cost.water_cost))) {
      entry.yesterdayWaterCost = Number(cost.water_cost);
    }
    if (cost && Number.isFinite(Number(cost.sewerage_cost))) {
      entry.yesterdaySewerageCost = Number(cost.sewerage_cost);
    }
  }
  return meters;
}

/**
 * @param {object} options
 * @param {string} options.refreshToken
 * @param {string} options.accountNumber
 * @param {typeof fetch} [options.fetchImpl]
 * @param {() => Date} [options.now]
 * @param {(token: string) => void} [options.onRefreshToken] called when the
 *   server rotates the refresh token, so the caller can persist it
 */
export function createClient({
  refreshToken,
  accountNumber,
  fetchImpl = fetch,
  now = () => new Date(),
  onRefreshToken = () => {},
}) {
  let currentRefreshToken = refreshToken;
  let accessToken = null;
  let expiresAt = 0;

  async function ensureToken() {
    if (accessToken && now().getTime() < expiresAt - 60000) return;
    if (!currentRefreshToken) throw new Error('No Anglian Water refresh token configured');
    const response = await fetchImpl(TOKEN_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': USER_AGENT },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: CLIENT_ID,
        refresh_token: currentRefreshToken,
      }).toString(),
    });
    if (!response.ok) {
      throw new Error(`Anglian Water refused the refresh token (HTTP ${response.status})`);
    }
    const data = await response.json();
    accessToken = data.access_token;
    expiresAt = now().getTime() + Number(data.expires_in ?? 3600) * 1000;
    if (data.refresh_token && data.refresh_token !== currentRefreshToken) {
      currentRefreshToken = data.refresh_token;
      onRefreshToken(currentRefreshToken);
    }
  }

  async function get(path) {
    await ensureToken();
    const response = await fetchImpl(`${API_BASE}${path}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Ocp-Apim-Subscription-Key': SUBSCRIPTION_KEY,
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
      },
    });
    if (response.status === 401) accessToken = null;
    if (!response.ok) throw new Error(`Anglian Water API error (HTTP ${response.status})`);
    return response.json();
  }

  const accountPath = () => `/myaccount/v1/accounts/${encryptAccountId(accountNumber)}`;

  return {
    /** Hourly readings, plus yesterday's cost when the tariff provides it. */
    async fetchMeters() {
      const usage = await get(`${accountPath()}/usage/smartmeter/frequency/${GRANULARITY.HOURLY}`);
      let costs = null;
      try {
        const start = new Date(now());
        start.setUTCHours(0, 0, 0, 0);
        start.setUTCDate(start.getUTCDate() - 1);
        const end = new Date(start.getTime() + 23 * 3600 * 1000);
        const iso = (d) => d.toISOString().slice(0, 19);
        costs = await get(
          `${accountPath()}/cost/usage/smart?frequency=${GRANULARITY.HOURLY}&start=${iso(start)}&end=${iso(end)}`,
        );
      } catch (err) {
        // A silent server is not a tariff without costs.
        if (err?.name === 'TimeoutError') throw err;
        // Costs only exist for some tariffs: consumption still matters.
      }
      return summarizeUsage(usage, costs, now());
    },
  };
}
