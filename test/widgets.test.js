import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createMeterService } from '../src/meters.js';
import { WATER_USAGE_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { NOW, fakeFetch, tempDir } from './helpers.js';

const widget = WIDGETS[WATER_USAGE_WIDGET];

async function setup() {
  const gladys = createFakeGladys();
  const service = createMeterService(gladys, {
    dataDir: await tempDir(),
    fetchImpl: fakeFetch(),
    now: () => NOW,
  });
  await service.configure(normalizeConfig({ refresh_token: 'a', account_number: '1' }));
  return { gladys, service };
}

test('the content is valid, empty or filled', async () => {
  const { gladys, service } = await setup();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { service })), []);
  await service.refresh({ force: true });
  const content = await widget.get(gladys, { service });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'chart'));
});

test('the live tiles reference features the integration publishes', async () => {
  const { gladys, service } = await setup();
  const devices = await service.discover();
  const featureIds = new Set(devices.flatMap((d) => d.features.map((f) => f.external_id)));
  const tiles = (await widget.get(gladys, { service })).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the refresh button reads the cloud and answers a short toast', async () => {
  const { gladys, service } = await setup();
  const toast = await widget.action(gladys, { actionKey: 'refresh', service });
  assert.ok(toast.en.length <= 200);
  assert.equal(service.getMeters().size, 1);
});

test('an unknown widget action fails', async () => {
  const { gladys, service } = await setup();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', service }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
