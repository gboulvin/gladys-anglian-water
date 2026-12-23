import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv, pbkdf2Sync } from 'node:crypto';
import { createClient, encryptAccountId, summarizeUsage } from '../src/anglianWater.js';
import { NOW, costResponse, fakeFetch, usageResponse } from './helpers.js';

test('the account id round-trips through the documented AES scheme', () => {
  const hex = encryptAccountId('ACC-42');
  const base64 = Buffer.from(hex, 'hex').toString('ascii');
  const bundle = Buffer.from(base64, 'base64');
  const key = pbkdf2Sync(
    'd8ssmJ1c$qZq441%nC^u0!P!w96K@RdF',
    bundle.subarray(0, 16),
    100,
    32,
    'sha1',
  );
  const decipher = createDecipheriv('aes-256-cbc', key, bundle.subarray(16, 32));
  const plain = Buffer.concat([decipher.update(bundle.subarray(32)), decipher.final()]);
  assert.equal(plain.toString(), 'ACC-42');
});

test('summarizeUsage totals yesterday and keeps the latest reading', () => {
  const meter = summarizeUsage(usageResponse(), costResponse, NOW).get('SN1');
  assert.equal(meter.yesterdayConsumption, 125);
  assert.equal(meter.reading, 1234.5);
  assert.equal(meter.latestConsumption, 25);
  assert.equal(meter.lagDays, 0);
  assert.equal(meter.yesterdayWaterCost, 0.42);
});

test('summarizeUsage copes with an empty answer and a missing cost', () => {
  assert.equal(summarizeUsage({ result: { records: [] } }, null, NOW).size, 0);
  const meter = summarizeUsage(usageResponse(), null, NOW).get('SN1');
  assert.equal(meter.yesterdayWaterCost, null);
});

test('the client refreshes the token, reads usage and costs, and reports a rotated token', async () => {
  const fetchImpl = fakeFetch();
  const rotated = [];
  const client = createClient({
    refreshToken: 'RT1',
    accountNumber: '1',
    fetchImpl,
    now: () => NOW,
    onRefreshToken: (token) => rotated.push(token),
  });
  const meters = await client.fetchMeters();
  assert.equal(meters.get('SN1').yesterdayConsumption, 125);
  assert.deepEqual(rotated, ['RT2']);
  const api = fetchImpl.calls.filter((c) => c.url.includes('apims-waf'));
  assert.equal(api.length, 2);
  assert.equal(api[0].init.headers.Authorization, 'Bearer AT');
  assert.equal(fetchImpl.calls.filter((c) => c.url.includes('/oauth2/')).length, 1, 'token reused');
});

test('a refused refresh token is an error without the token in the message', async () => {
  const client = createClient({
    refreshToken: 'SECRET-RT',
    accountNumber: '1',
    fetchImpl: fakeFetch({ tokenStatus: 400 }),
    now: () => NOW,
  });
  await assert.rejects(
    client.fetchMeters(),
    (err) => /HTTP 400/.test(err.message) && !err.message.includes('SECRET'),
  );
});

test('a missing cost endpoint does not fail the read', async () => {
  const client = createClient({
    refreshToken: 'RT1',
    accountNumber: '1',
    fetchImpl: fakeFetch({ costs: null }),
    now: () => NOW,
  });
  assert.equal((await client.fetchMeters()).get('SN1').yesterdayWaterCost, null);
});

test('every request of the client carries a deadline', async () => {
  const fetchImpl = fakeFetch();
  const client = createClient({
    refreshToken: 'RT1',
    accountNumber: '1',
    fetchImpl,
    now: () => NOW,
  });
  await client.fetchMeters();
  assert.equal(fetchImpl.calls.length, 3);
  for (const call of fetchImpl.calls) assert.ok(call.init.signal instanceof AbortSignal, call.url);
});

test('a timed-out cost request is an error, not a tariff without costs', async () => {
  const base = fakeFetch();
  const fetchImpl = async (url, init) => {
    if (url.includes('/cost/usage/')) {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    }
    return base(url, init);
  };
  const client = createClient({
    refreshToken: 'RT1',
    accountNumber: '1',
    fetchImpl,
    now: () => NOW,
  });
  await assert.rejects(client.fetchMeters(), { name: 'TimeoutError' });
});
