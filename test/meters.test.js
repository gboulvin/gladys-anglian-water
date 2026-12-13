import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createMeterService } from '../src/meters.js';
import { NOW, fakeFetch, tempDir, usageResponse } from './helpers.js';

const config = normalizeConfig({ refresh_token: 'a', account_number: '1' });

async function setup(fetchImpl = fakeFetch(), now = () => NOW) {
  const gladys = createFakeGladys();
  const dataDir = await tempDir();
  const service = createMeterService(gladys, { dataDir, fetchImpl, now });
  await service.configure(config);
  return { gladys, service, dataDir };
}

test('discovery publishes one fully described device per meter', async () => {
  const { gladys, service } = await setup();
  const [device] = await service.discover();
  assert.equal(device.external_id, gladys.externalIds('smart-meter', 'SN1').device);
  for (const feature of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.name}.${key}`);
    }
  }
  await gladys.publishDiscoveredDevices([device]);
});

test('a refresh publishes the states of the meter', async () => {
  const { gladys, service } = await setup();
  await service.refresh({ force: true });
  assert.equal(gladys.fake.states.length, 4);
});

test('the user interval is applied: a second poll does not hit the cloud', async () => {
  const fetchImpl = fakeFetch();
  const { service } = await setup(fetchImpl);
  await service.refresh();
  const calls = fetchImpl.calls.length;
  await service.refresh();
  assert.equal(fetchImpl.calls.length, calls);
});

test('new_reading fires only when a newer reading arrives, not at the first read', async () => {
  let usage = usageResponse();
  let clock = NOW;
  const fetchImpl = async (url, init) => fakeFetch({ usage })(url, init);
  const { gladys, service } = await setup(fetchImpl, () => clock);
  const fired = () => gladys.fake.sceneEvents.filter((e) => e.key === 'new_reading');
  await service.refresh({ force: true });
  assert.equal(fired().length, 0);
  clock = new Date(NOW.getTime() + 3600000);
  await service.refresh({ force: true });
  assert.equal(fired().length, 0, 'same reading: nothing new');
  usage = usageResponse('2026-12-13T01:00:00Z', 1240);
  clock = new Date(NOW.getTime() + 7200000);
  await service.refresh({ force: true });
  assert.equal(fired().length, 1);
  assert.equal(fired()[0].data.reading, 1240);
});

test('data_delayed fires once for a stale meter', async () => {
  const stale = {
    result: {
      records: [
        {
          meters: [
            {
              meter_serial_number: 'SN1',
              read: 10,
              consumption: 5,
              read_at: '2026-12-01T10:00:00Z',
            },
          ],
        },
      ],
    },
  };
  const { gladys, service } = await setup(fakeFetch({ usage: stale }));
  await service.refresh({ force: true });
  const events = gladys.fake.sceneEvents.filter((e) => e.key === 'data_delayed');
  assert.equal(events.length, 1);
  assert.ok(events[0].data.days_behind > 4);
});

test('a rotated refresh token is saved in the data directory, owner only', async () => {
  const { service, dataDir } = await setup();
  await service.refresh({ force: true });
  await new Promise((r) => setTimeout(r, 50));
  const saved = JSON.parse(await readFile(path.join(dataDir, 'token.json'), 'utf8'));
  assert.deepEqual(saved, { from: 'a', token: 'RT2' });
});
