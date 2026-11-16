import assert from 'node:assert/strict';
import test from 'node:test';
import { invitationEmailPollInterval } from '../src/lib/emailDelivery.ts';

test('invitation email polling stops without queued work or after lost access', () => {
  assert.equal(invitationEmailPollInterval([], false), false);
  assert.equal(invitationEmailPollInterval(['sent', 'failed', 'not_sent'], false), false);
  assert.equal(invitationEmailPollInterval(['sent', 'queued'], false), 5000);
  for (const status of [401, 403, 404]) assert.equal(invitationEmailPollInterval(['queued'], true, status), false);
});

test('queued email polling slows down after transient errors', () => {
  assert.equal(invitationEmailPollInterval(['queued'], true, 503), 30000);
  assert.equal(invitationEmailPollInterval(['queued'], true), 30000);
});
