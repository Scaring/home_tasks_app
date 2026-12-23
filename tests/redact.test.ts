import assert from 'node:assert/strict';
import { test } from 'node:test';
import { redact, redactText } from '../server/shared/logger/redact.ts';

test('masks secrets and personal data, matching keys case-insensitively', () => {
  const input = {
    pin: '9876',
    parentPin: '9876',
    PASSWORD: 'hunter2',
    token: 'abc',
    Authorization: 'Bearer abc',
    cookie: 'a=1',
    'set-cookie': ['a=1'],
    headers: { 'x-parent-pin': '9876' },
    children: [{ phone: '+380501234542', email: 'leo@example.com' }],
  };
  const output = redact(input);

  assert.deepEqual(output, {
    pin: '[REDACTED]',
    parentPin: '[REDACTED]',
    PASSWORD: '[REDACTED]',
    token: '[REDACTED]',
    Authorization: '[REDACTED]',
    cookie: '[REDACTED]',
    'set-cookie': '[REDACTED]',
    headers: { 'x-parent-pin': '[REDACTED]' },
    children: [{ phone: '***42', email: 'l***@example.com' }],
  });
  assert.equal(input.pin, '9876', 'input is not mutated');
});

test('scrubs secrets inside free text and errors, dropping extra error fields', () => {
  const uri = 'mongodb+srv://user:secret@cluster.example.net/db';
  assert.ok(!redactText(`failed: ${uri}`).includes('secret'));

  const error = Object.assign(new Error(`cannot reach ${uri}`), {
    document: { parentPin: '9876' },
  });
  const output = JSON.stringify(redact({ err: error }));
  assert.ok(!output.includes('secret'));
  assert.ok(!output.includes('9876'));
  assert.match(output, /cannot reach/);
});
