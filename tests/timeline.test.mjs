import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTimeline } from '../src/lib/timeline.ts';

test('timeline merges old comments and history while deduplicating event comments', () => {
  const author = { id: 'user-1', fullName: 'Alex', email: 'alex@example.test' };
  const legacy = { id: '1', ticketId: 10, body: 'Before event history', authorId: author.id, createdAt: '2026-01-01T10:00:00Z', author };
  const recent = { ...legacy, id: '2', body: 'New comment', createdAt: '2026-01-01T11:00:00Z' };
  const commentEvent = { id: 8, ticketId: 10, type: 'COMMENT_ADDED', payload: recent, actor: author, createdAt: recent.createdAt };
  const statusEvent = { id: 7, ticketId: 10, type: 'STATUS_UPDATED', payload: { status: 'IN_PROGRESS' }, actor: author, createdAt: '2026-01-01T10:30:00Z' };
  const result = buildTimeline([commentEvent, statusEvent, commentEvent], [recent, legacy]);
  assert.deepEqual(result.map((entry) => entry.key), ['comment:1', 'event:7', 'comment:2']);
  assert.equal(result[2].comment.author.fullName, 'Alex');
});

test('history alone supplies comments and timestamp ties use stable ID ordering', () => {
  const createdAt = '2026-01-01T10:00:00Z';
  const event = (id) => ({ id, ticketId: 10, type: 'TICKET_CREATED', createdAt, payload: {} });
  const comment = { id: '3', ticketId: 10, body: 'Only in history', createdAt };
  const actor = { id: 'actor', fullName: 'History Actor' };
  const result = buildTimeline([event(10), { ...event(12), type: 'COMMENT_ADDED', actor, payload: comment }, event(2)], []);
  assert.deepEqual(result.map((entry) => entry.key), ['event:2', 'event:10', 'comment:3']);
  assert.equal(result[2].comment.author.fullName, 'History Actor');
});


test('merging comments preserves the event timestamp and event order within the same second', () => {
  const second = '2026-01-01T10:00:00Z';
  const comment = { id: '9', ticketId: 10, body: 'A comment created after the ticket', createdAt: second };
  const created = { id: 40, ticketId: 10, type: 'TICKET_CREATED', createdAt: '2026-01-01T10:00:00.100Z', payload: {} };
  const added = { id: 41, ticketId: 10, type: 'COMMENT_ADDED', createdAt: '2026-01-01T10:00:00.200Z', payload: comment };
  const updated = { id: 42, ticketId: 10, type: 'STATUS_UPDATED', createdAt: added.createdAt, payload: { status: 'IN_PROGRESS' } };
  const result = buildTimeline([updated, added, created], [comment]);
  assert.deepEqual(result.map((entry) => entry.key), ['event:40', 'comment:9', 'event:42']);
  assert.equal(result[1].createdAt, added.createdAt);
  assert.equal(result[1].comment.createdAt, second);
});
