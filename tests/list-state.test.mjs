import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPage, readTicketFilters, readAdminFilters, listSearchParams } from '../src/lib/listState.ts';

test('ticket links round trip filters and pagination without local state', () => {
  const initial = new URLSearchParams('page=3&limit=10&q=printer&status=OPEN&priority=HIGH&active=true&createdFrom=2026-01-01');
  const filters = readTicketFilters(initial);
  assert.equal(filters.offset, 20);
  assert.equal(filters.q, 'printer');
  assert.deepEqual(readTicketFilters(listSearchParams(filters)), filters);
});

test('malformed page, filter, date and assignee values normalize safely', () => {
  const filters = readTicketFilters(new URLSearchParams('page=-1&limit=999&status=unknown&priority=URGENT&createdFrom=2026-02-30&assigneeId=bad'));
  assert.equal(filters.offset, 0);
  assert.equal(filters.limit, 25);
  for (const field of ['status', 'priority', 'createdFrom', 'assigneeId']) assert.equal(filters[field], undefined);
  assert.ok(readPage(new URLSearchParams('page=99999999999&limit=50')).offset <= 2147483647);
});

test('unassigned and an individual assignee cannot be requested together', () => {
  const filters = readTicketFilters(new URLSearchParams('unassigned=true&assigneeId=11111111-1111-1111-1111-111111111111'));
  assert.equal(filters.unassigned, true);
  assert.equal(filters.assigneeId, undefined);
});

test('admin inactive filters survive serialization and unknown roles do not', () => {
  const filters = readAdminFilters(new URLSearchParams('isActive=false&role=agent&limit=50&page=2'));
  assert.equal(filters.isActive, false);
  assert.equal(filters.offset, 50);
  assert.deepEqual(readAdminFilters(listSearchParams(filters)), filters);
  assert.equal(readAdminFilters(new URLSearchParams('role=root')).role, undefined);
});


test('closed status removes an incompatible active-only filter from requests and canonical links', () => {
  const filters = readTicketFilters(new URLSearchParams('priority=HIGH&active=true&status=CLOSED'));
  assert.equal(filters.status, 'CLOSED');
  assert.equal(filters.priority, 'HIGH');
  assert.equal(filters.active, undefined);
  const canonical = listSearchParams(filters);
  assert.equal(canonical.has('active'), false);
  assert.deepEqual(readTicketFilters(canonical), filters);
  assert.equal(readTicketFilters(new URLSearchParams('priority=HIGH&active=true&status=OPEN')).active, true);
});
