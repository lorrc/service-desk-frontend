import assert from 'node:assert/strict';
import test from 'node:test';
import { canonicalEmail, invitationCodeFromFragment, invitationLink, isInvitationCode } from '../src/lib/invitations.ts';

test('invitation links keep credentials in the fragment and round-trip safely', () => {
  const token = `ab_CD-12${'x'.repeat(35)}`;
  const link = new URL(invitationLink('https://desk.example.test', token));
  assert.equal(link.pathname, '/register');
  assert.equal(link.search, '');
  assert.equal(invitationCodeFromFragment(link.hash), token);
  assert.equal(invitationCodeFromFragment(''), '');
  assert.equal(invitationCodeFromFragment('#unrelated=value'), '');
});

test('only complete URL-safe invitation codes are accepted, with surrounding whitespace ignored', () => {
  const token = `ab_CD-12${'x'.repeat(35)}`;
  assert.equal(isInvitationCode(token), true);
  assert.equal(isInvitationCode(` ${token}\n`), true);
  for (const invalid of ['', token.slice(1), `${token}x`, `${token.slice(1)}=`, `${token.slice(1)}+`, `${token.slice(1)}/`, `${token.slice(1)}é`]) {
    assert.equal(isInvitationCode(invalid), false);
  }
});

test('invited email comparison is insensitive to case and surrounding whitespace', () => {
  assert.equal(canonicalEmail('  Team.Member+desk@Example.COM '), 'team.member+desk@example.com');
});
