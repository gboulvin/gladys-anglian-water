// Fixtures shared by the tests: a fake cloud, no network.
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const NOW = new Date('2026-12-13T12:00:00Z');

export const usageResponse = (readAt = '2026-12-12T23:00:00Z', read = 1234.5) => ({
  result: {
    records: [
      {
        meters: [
          {
            meter_serial_number: 'SN1',
            read: read - 0.3,
            consumption: 40,
            read_at: '2026-12-12T10:00:00Z',
          },
        ],
      },
      {
        meters: [
          {
            meter_serial_number: 'SN1',
            read: read - 0.1,
            consumption: 60,
            read_at: '2026-12-12T11:00:00Z',
          },
        ],
      },
      { meters: [{ meter_serial_number: 'SN1', read, consumption: 25, read_at: readAt }] },
    ],
  },
});

export const costResponse = { result: { water_cost: 0.42, sewerage_cost: 0.3 } };

/** A fetch answering the token, usage and cost endpoints. */
export function fakeFetch({
  usage = usageResponse(),
  costs = costResponse,
  tokenStatus = 200,
} = {}) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url, init });
    const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (url.includes('/oauth2/')) {
      return tokenStatus === 200
        ? reply(200, { access_token: 'AT', refresh_token: 'RT2', expires_in: 3600 })
        : reply(tokenStatus, {});
    }
    if (url.includes('/cost/usage/')) return costs ? reply(200, costs) : reply(404, {});
    return reply(200, usage);
  };
  impl.calls = calls;
  return impl;
}

export const tempDir = () => mkdtemp(path.join(tmpdir(), 'aw-'));
