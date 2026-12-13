// -----------------------------------------------------------------------------
// Device type: SMART WATER METER. One device per meter serial number (the id
// the platform gives, never a label), read-only sensors refreshed by polling.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'smart-meter';

// Feature keys are forever: Gladys keys history and scenes on them.
export const FEATURE = {
  READING: 'reading',
  YESTERDAY_CONSUMPTION: 'yesterday-consumption',
  LATEST_CONSUMPTION: 'latest-consumption',
  YESTERDAY_COST: 'yesterday-cost',
};

const sensor = (name, key, ids, extra) => ({
  name,
  external_id: ids.feature(key),
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

export function buildDevice(gladys, serial) {
  const ids = gladys.externalIds(DEVICE_TYPE, serial);
  const volume = DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR;
  return {
    name: `Anglian Water meter ${serial}`,
    external_id: ids.device,
    should_poll: true,
    // The user's own interval is applied by the poll dispatcher (src/meters.js).
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      sensor('Meter reading', FEATURE.READING, ids, {
        category: volume,
        type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.CUBIC_METER,
        min: 0,
        max: 99999999,
      }),
      sensor('Yesterday consumption', FEATURE.YESTERDAY_CONSUMPTION, ids, {
        category: volume,
        type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.LITER,
        min: 0,
        max: 10000000,
      }),
      sensor('Latest hourly consumption', FEATURE.LATEST_CONSUMPTION, ids, {
        category: volume,
        type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.LITER,
        min: 0,
        max: 10000000,
      }),
      sensor('Yesterday water cost', FEATURE.YESTERDAY_COST, ids, {
        category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
        type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.POUND_STERLING,
        min: 0,
        max: 100000,
      }),
    ],
  };
}

/** States to publish for one meter summary (a value the API lacks is skipped). */
export function buildStates(gladys, summary) {
  const ids = gladys.externalIds(DEVICE_TYPE, summary.serial);
  const candidates = [
    [FEATURE.READING, summary.reading],
    [FEATURE.YESTERDAY_CONSUMPTION, summary.hasYesterday ? summary.yesterdayConsumption : null],
    [FEATURE.LATEST_CONSUMPTION, summary.latestConsumption],
    [FEATURE.YESTERDAY_COST, summary.yesterdayWaterCost],
  ];
  return candidates
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}
