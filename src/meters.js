// -----------------------------------------------------------------------------
// The service behind devices, scenes and widgets: one cached read of the cloud,
// published as states and scene events. Created once by index.js.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createLogger } from '@gladysassistant/integration-sdk';
import { MAX_LAG_DAYS, createClient } from './anglianWater.js';
import { isConfigured } from './config.js';
import { DEVICE_TYPE, buildDevice, buildStates } from './devices/smartMeter.js';

const logger = createLogger({ name: 'meters' });

// Scene trigger keys, as declared in the manifest. Forever.
export const NEW_READING_TRIGGER = 'new_reading';
export const DATA_DELAYED_TRIGGER = 'data_delayed';
export const SCENE_TRIGGER_KEYS = [NEW_READING_TRIGGER, DATA_DELAYED_TRIGGER];

// Gladys polls once a minute at most: never hit the cloud faster than this.
const MIN_REFRESH_MS = 60000;

export function createMeterService(
  gladys,
  { dataDir = '/data', fetchImpl = fetch, now = () => new Date() } = {},
) {
  const tokenFile = path.join(dataDir, 'token.json');
  let config = null;
  let client = null;
  let meters = new Map();
  let lastRefresh = 0;
  let inFlight = null;
  const seenReadAt = new Map(); // serial -> last read timestamp already announced
  const delayedFor = new Map(); // serial -> read timestamp the delay was announced for

  // The server may rotate the refresh token: keep the newest one in /data (the
  // only writable volume) and use it while the configured token is unchanged.
  async function loadToken(configured) {
    try {
      const saved = JSON.parse(await readFile(tokenFile, 'utf8'));
      return saved.from === configured ? saved.token : configured;
    } catch {
      return configured;
    }
  }

  async function configure(newConfig) {
    config = newConfig;
    meters = new Map();
    lastRefresh = 0;
    seenReadAt.clear();
    delayedFor.clear();
    if (!isConfigured(config)) {
      client = null;
      return;
    }
    client = createClient({
      refreshToken: await loadToken(config.refresh_token),
      accountNumber: config.account_number,
      fetchImpl,
      now,
      onRefreshToken: (token) => {
        mkdir(dataDir, { recursive: true })
          .then(() =>
            writeFile(tokenFile, JSON.stringify({ from: config.refresh_token, token }), {
              mode: 0o600,
            }),
          )
          .catch(() => logger.warn('Could not persist the rotated refresh token'));
      },
    });
  }

  async function announce(summary) {
    const readAt = summary.lastReadAt?.getTime() ?? null;
    const known = seenReadAt.has(summary.serial);
    if (readAt !== null && known && seenReadAt.get(summary.serial) !== readAt) {
      await gladys.publishSceneEvent(NEW_READING_TRIGGER, {
        device: gladys.externalIds(DEVICE_TYPE, summary.serial).device,
        reading: summary.reading,
        consumption: summary.latestConsumption ?? 0,
      });
    }
    seenReadAt.set(summary.serial, readAt);
    if (summary.lagDays !== null && summary.lagDays > MAX_LAG_DAYS) {
      if (delayedFor.get(summary.serial) !== readAt) {
        delayedFor.set(summary.serial, readAt);
        await gladys.publishSceneEvent(DATA_DELAYED_TRIGGER, {
          device: gladys.externalIds(DEVICE_TYPE, summary.serial).device,
          days_behind: summary.lagDays,
        });
      }
    } else {
      delayedFor.delete(summary.serial);
    }
  }

  async function doRefresh() {
    meters = await client.fetchMeters();
    lastRefresh = now().getTime();
    const states = [...meters.values()].flatMap((summary) => buildStates(gladys, summary));
    if (states.length > 0) await gladys.publishStates(states);
    for (const summary of meters.values()) await announce(summary);
    return meters;
  }

  return {
    configure,
    isConfigured: () => client !== null,
    getMeters: () => meters,

    /** Read the cloud (shared by concurrent callers). `force` skips the cache. */
    async refresh({ force = false } = {}) {
      if (!client) throw new Error('Anglian Water is not configured');
      if (inFlight) return inFlight;
      const interval = force
        ? MIN_REFRESH_MS
        : Math.max(MIN_REFRESH_MS, config.poll_frequency * 1000);
      if (lastRefresh && now().getTime() - lastRefresh < interval - MIN_REFRESH_MS / 2)
        return meters;
      inFlight = doRefresh().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },

    /** Devices to publish: one per meter found in the account. */
    async discover() {
      if (!client) return [];
      const found = await this.refresh({ force: true });
      return [...found.keys()].map((serial) => buildDevice(gladys, serial));
    },
  };
}
