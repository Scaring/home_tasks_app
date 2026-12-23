import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getEntries, log } from '../src/shared/logging/logger.ts';

test('the client log buffer never holds a PIN, even if one is passed by mistake', (t) => {
  t.mock.method(console, 'warn', () => {});

  log.warn('http.failed', {
    message: 'Parent PIN is incorrect.',
    pin: '9876',
    headers: { 'X-Parent-Pin': '9876' },
  });

  const serialized = JSON.stringify(getEntries());
  assert.match(serialized, /http\.failed/);
  assert.ok(!serialized.includes('9876'));
});
