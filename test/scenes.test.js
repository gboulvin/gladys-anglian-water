import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createMeterService } from '../src/meters.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { NOW, fakeFetch, tempDir } from './helpers.js';

test('refresh_data reads the cloud and returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const service = createMeterService(gladys, {
    dataDir: await tempDir(),
    fetchImpl: fakeFetch(),
    now: () => NOW,
  });
  await service.configure(normalizeConfig({ refresh_token: 'a', account_number: '1' }));
  const out = await SCENE_ACTIONS.refresh_data(gladys, { service });
  assert.deepEqual(out, { meters: 1, yesterday_consumption: 125 });
});

test('refresh_data fails when the integration is not configured', async () => {
  const gladys = createFakeGladys();
  const service = createMeterService(gladys, { dataDir: await tempDir() });
  await service.configure(normalizeConfig());
  await assert.rejects(SCENE_ACTIONS.refresh_data(gladys, { service }), /not configured/);
});
