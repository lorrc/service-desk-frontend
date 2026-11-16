import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passwordValidationError } from '../src/lib/password.ts';

test('password validation rejects weak values and accepts the minimum valid password', () => {
  for (const password of ['', 'Abc123', 'password1', 'PASSWORD1', 'Password']) {
    assert.equal(typeof passwordValidationError(password), 'string', password);
  }
  assert.equal(passwordValidationError('Abcdefg1'), undefined);
});

test('password validation matches Unicode uppercase, lowercase and number categories', () => {
  assert.equal(passwordValidationError('Αβ١δεζηθ'), undefined);
  assert.equal(passwordValidationError('Αβ١γ'), undefined);
  assert.equal(typeof passwordValidationError('αβ١δεζηθ'), 'string');
  assert.equal(typeof passwordValidationError('ΑΒ١ΔΕΖΗΘ'), 'string');
});

test('password validation uses the bcrypt byte limit for ASCII and multibyte input', () => {
  assert.equal(passwordValidationError('Aa1' + 'x'.repeat(69)), undefined);
  assert.match(passwordValidationError('Aa1' + 'x'.repeat(70)), /too long/);
  assert.equal(passwordValidationError('Aa1' + 'é'.repeat(34) + 'x'), undefined);
  assert.match(passwordValidationError('Aa1' + 'é'.repeat(35)), /too long/);
});
