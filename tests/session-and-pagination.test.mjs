import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { paginationState } from '../src/lib/pagination.ts';

let vite;
let store;
let cache;
let keys;

before(async () => {
  localStorage.clear();
  vite = await createServer({ mode: 'test', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, watch: null } });
  ({ useAuthStore: store } = await vite.ssrLoadModule('/src/stores/authStore.ts'));
  ({ queryClient: cache } = await vite.ssrLoadModule('/src/lib/queryClient.ts'));
  cache.setDefaultOptions({
    ...cache.getDefaultOptions(),
    queries: { ...cache.getDefaultOptions().queries, gcTime: 0 },
  });
  keys = await vite.ssrLoadModule('/src/lib/queryKeys.ts');
});

after(async () => {
  store?.getState().logout();
  cache?.clear();
  await vite?.close();
});

const user = (id, organizationId) => ({ id, organizationId, fullName: id, email: `${id}@example.test`, createdAt: '2026-01-01T00:00:00Z' });

test('logout clears every data category before another user signs in', () => {
  store.getState().setAuth('first-token', user('first', 'org-a'), ['tickets:read']);
  const first = store.getState().sessionId;
  const privateKeys = [
    keys.ticketKeys.list(first, {}),
    keys.ticketKeys.detail(first, 1),
    keys.ticketKeys.counts(first),
    keys.commentKeys.list(first, 1),
    keys.adminKeys.users(first),
    keys.adminKeys.analytics(first, 30),
    keys.assigneeKeys.all(first),
  ];
  privateKeys.forEach((key) => cache.setQueryData(key, { privateTo: 'first' }));
  store.getState().logout();
  assert.equal(cache.getQueryCache().getAll().length, 0);
  assert.equal(store.getState().token, null);
  assert.equal(store.getState().isAuthenticated, false);
  store.getState().setAuth('second-token', user('second', 'org-b'), ['tickets:read']);
  const second = store.getState().sessionId;
  assert.notEqual(first, second);
  assert.equal(cache.getQueryData(keys.ticketKeys.list(second, {})), undefined);
  // A late mutation from the old session cannot write into the new user's cache.
  cache.setQueryData(keys.ticketKeys.detail(first, 1), { privateTo: 'first' });
  assert.equal(cache.getQueryData(keys.ticketKeys.detail(second, 1)), undefined);
});

test('logout cancels active queries and a late completion cannot restore cached data', async () => {
  store.getState().setAuth('pending-token', user('pending', 'org-a'), []);
  const key = keys.ticketKeys.detail(store.getState().sessionId, 42);
  let finish;
  let aborted = false;
  const request = cache.fetchQuery({
    queryKey: key,
    queryFn: ({ signal }) => {
      signal.addEventListener('abort', () => { aborted = true; });
      return new Promise((resolve) => { finish = resolve; });
    },
  });
  const rejected = assert.rejects(request);
  store.getState().logout();
  assert.equal(aborted, true);
  finish({ privateTo: 'pending' });
  await rejected;
  assert.equal(cache.getQueryData(key), undefined);
});

test('re-authenticating the same account creates a fresh cache scope', () => {
  const account = user('repeat', 'org-a');
  store.getState().setAuth('token-1', account, []);
  const previous = store.getState().sessionId;
  cache.setQueryData(keys.ticketKeys.list(previous, {}), ['old permissions']);
  store.getState().setAuth('token-2', account, ['admin:access']);
  assert.notEqual(previous, store.getState().sessionId);
  assert.equal(cache.getQueryCache().getAll().length, 0);
});

test('pagination uses hasMore and keeps an escape from empty or failed later pages', () => {
  const page = (count, hasMore, offset = 0) => ({ data: Array.from({ length: count }, (_, id) => ({ id })), pagination: { limit: 25, offset, hasMore } });
  assert.deepEqual(paginationState(page(25, false), 0), { visible: true, canPrevious: false, canNext: false });
  assert.deepEqual(paginationState(page(25, true), 0), { visible: true, canPrevious: false, canNext: true });
  assert.deepEqual(paginationState(page(0, false, 25), 25), { visible: true, canPrevious: true, canNext: false });
  assert.deepEqual(paginationState(undefined, 25), { visible: true, canPrevious: true, canNext: false });
  assert.deepEqual(paginationState(page(0, false), 0), { visible: false, canPrevious: false, canNext: false });
});
