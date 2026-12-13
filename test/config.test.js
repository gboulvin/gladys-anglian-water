import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the credentials and coerces the interval', () => {
  const config = normalizeConfig({
    refresh_token: ' tok ',
    account_number: ' 123 ',
    poll_frequency: '1800',
  });
  assert.equal(config.refresh_token, 'tok');
  assert.equal(config.account_number, '123');
  assert.equal(config.poll_frequency, 1800);
});

test('isConfigured needs both the token and the account number', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ refresh_token: 'a' })), false);
  assert.equal(isConfigured(normalizeConfig({ refresh_token: 'a', account_number: '1' })), true);
});
