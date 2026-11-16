import assert from 'node:assert/strict';
import test from 'node:test';
import { isAccountToken } from '../src/lib/accountTokens.ts';
import { passwordResetTokenFromFragment } from '../src/lib/passwordReset.ts';

test('password reset reads only its own fragment key and preserves the opaque token', () => {
  const token = `ab_CD-12${'x'.repeat(35)}`;
  assert.equal(passwordResetTokenFromFragment(`#token=${token}`), token);
  assert.equal(passwordResetTokenFromFragment(`#invite=${token}`), '');
  assert.equal(passwordResetTokenFromFragment(`?token=${token}`), '');
  assert.equal(passwordResetTokenFromFragment(''), '');
  assert.equal(isAccountToken(token), true);
  assert.equal(isAccountToken(token.slice(1)), false);
  assert.equal(isAccountToken(`${token.slice(1)}+`), false);
});
