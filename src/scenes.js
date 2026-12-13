// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`). Scene TRIGGERS are fired by the
// meter service (src/meters.js) when new data arrives.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

/** Total of yesterday's consumption over every meter, in litres. */
export function yesterdayTotal(meters) {
  return [...meters.values()].reduce((sum, meter) => sum + meter.yesterdayConsumption, 0);
}

export const SCENE_ACTIONS = {
  // Read the cloud now, outside the user's refresh interval (at most once a minute).
  async refresh_data(gladys, { service }) {
    logger.info('Scene action refresh_data');
    const meters = await service.refresh({ force: true });
    return { meters: meters.size, yesterday_consumption: yesterdayTotal(meters) };
  },
};
