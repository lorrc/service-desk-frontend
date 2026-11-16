import { randomUUID } from 'node:crypto';
import { test, expect, type APIRequestContext, type Page } from '@playwright/test';

const api = 'http://127.0.0.1:18080/api/v1';
const password = 'E2ePassword1!';
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

async function tokenFor(request: APIRequestContext, email: string) {
  const response = await request.post(`${api}/auth/login`, { data: { email, password } });
  expect(response.ok()).toBeTruthy();
  const data: unknown = await response.json();
  if (!record(data) || typeof data.token !== 'string') throw new Error('Missing login token');
  return data.token;
}

async function register(request: APIRequestContext) {
  const email = `browser-${randomUUID()}@example.test`;
  const adminToken = await tokenFor(request, 'admin@example.test');
  const invitation = await request.post(`${api}/admin/invitations`, {
    headers: { Authorization: `Bearer ${adminToken}` }, data: { email },
  });
  expect(invitation.status()).toBe(201);
  const body: unknown = await invitation.json();
  if (!record(body) || typeof body.token !== 'string') throw new Error('Missing invitation token');
  const response = await request.post(`${api}/auth/register`, {
    data: { email, password, fullName: 'Browser Test User', invitationToken: body.token },
  });
  expect(response.ok()).toBeTruthy();
  return email;
}

async function profileFor(request: APIRequestContext, email: string) {
  const token = await tokenFor(request, email);
  const response = await request.get(`${api}/me`, { headers: { Authorization: `Bearer ${token}` } });
  expect(response.ok()).toBeTruthy();
  const profile: unknown = await response.json();
  if (!record(profile) || typeof profile.organizationId !== 'string') throw new Error('Missing organization');
  return profile;
}

async function queuedEmail(request: APIRequestContext, email: string, tag: string) {
  const response = await request.get(`http://127.0.0.1:18081/messages?to=${encodeURIComponent(email)}`, {
    headers: { 'X-E2E-Mailbox': 'disposable-e2e-mailbox-access' },
  });
  expect(response.ok()).toBeTruthy();
  const messages: unknown = await response.json();
  if (!Array.isArray(messages)) throw new Error('Missing test mailbox');
  const message: unknown = messages.find((candidate: unknown) => record(candidate) && candidate.Tag === tag);
  if (!record(message) || typeof message.TextBody !== 'string' || typeof message.HTMLBody !== 'string') throw new Error(`Missing ${tag} email`);
  return { text: message.TextBody, html: message.HTMLBody };
}

function actionLink(message: { text: string }) {
  const link = message.text.match(/https?:\/\/[^\s]+/u)?.[0];
  if (!link) throw new Error('Missing email action link');
  return link;
}

async function signIn(page: Page, email = 'agent@example.test', secret = password, destination = '/') {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(secret);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(`http://127.0.0.1:13000${destination}`);
}

async function createTicket(request: APIRequestContext, token: string, title: string) {
  const response = await request.post(`${api}/tickets`, { headers: { Authorization: `Bearer ${token}` }, data: { title, description: 'A real API browser regression fixture', priority: 'HIGH' } });
  expect(response.ok()).toBeTruthy();
  const body: unknown = await response.json();
  if (!record(body) || typeof body.id !== 'number') throw new Error('Missing ticket ID');
  return body.id;
}

test('dashboard shows older active tickets beyond the latest hundred closed tickets', async ({ page }) => {
  await signIn(page, 'customer@example.test');
  await expect(page.getByRole('link', { name: 'Older active support request' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Older active support request' })).toBeVisible();
});

test('registration explains password requirements and creates an organization admin', async ({ page, request }) => {
  const email = `registration-${randomUUID()}@example.test`;
  const organizationName = `Registration Organization ${randomUUID()}`;
  await page.goto('/register');
  await page.getByLabel('Organization name', { exact: true }).fill(organizationName);
  await page.getByLabel('Full name', { exact: true }).fill('Registration Test User');
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByLabel('Confirm password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Create organization', exact: true }).click();
  await expect(page.getByText(/at least 8/, { exact: false }).first()).toBeVisible();
  await expect(page).toHaveURL(/\/register$/);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.route('**/me/permissions', (route) => route.abort('failed'));
  await page.getByRole('button', { name: 'Create organization', exact: true }).click();
  await expect(page).toHaveURL('http://127.0.0.1:13000/admin/users');
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
  await page.unroute('**/me/permissions');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'User Management', exact: true })).toBeVisible();
  expect(await profileFor(request, email)).toMatchObject({ organizationName, roles: ['admin'] });
});

test('new organization admin can open analytics before and after the first ticket', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const email = `analytics-${randomUUID()}@example.test`;
  const organizationName = `Analytics Organization ${randomUUID()}`;
  await page.goto('/register');
  await page.getByLabel('Organization name', { exact: true }).fill(organizationName);
  await page.getByLabel('Full name', { exact: true }).fill('Analytics Administrator');
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create organization', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'User Management', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Analytics', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ticket Volume', exact: true })).toBeVisible();
  await expect(page.getByText('No ticket status data yet.', { exact: true })).toBeVisible();
  await expect(page.getByText('No active tickets yet.', { exact: true })).toBeVisible();
  const charts = page.getByRole('main').getByRole('img');
  await expect(charts).toHaveCount(1);
  await expect(charts).toBeVisible();
  expect(errors).toEqual([]);

  await createTicket(request, await tokenFor(request, email), `First organization ticket ${randomUUID()}`);
  await page.reload();
  await expect(page.getByText('1 tracked tickets.', { exact: true })).toBeVisible();
  await expect(page.getByText('No active tickets yet.', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Workload Distribution', exact: true })).toBeVisible();
  await expect(charts).toHaveCount(3);
  for (const chart of await charts.all()) await expect(chart).toBeVisible();
  await page.getByRole('link', { name: 'Users', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'User Management', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Analytics', exact: true }).click();
  await expect(page.getByText('1 tracked tickets.', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('an admin invites a customer into their organization and can promote them', async ({ page, browser, request }) => {
  const organizationName = `Invitation Organization ${randomUUID()}`;
  const adminEmail = `founder-${randomUUID()}@example.test`;
  const customerEmail = `invited-${randomUUID()}@example.test`;
  const firstInviteEmail = `first-invite-${randomUUID()}@example.test`;
  await page.goto('/register');
  await page.getByLabel('Organization name', { exact: true }).fill(organizationName);
  await page.getByLabel('Full name', { exact: true }).fill('Organization Founder');
  await page.getByLabel('Email address', { exact: true }).fill(adminEmail);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Create organization', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  const invitations = page.getByRole('region', { name: 'Invitations', exact: true });
  await invitations.getByLabel('Invite email address', { exact: true }).fill(firstInviteEmail);
  await invitations.getByRole('button', { name: 'Create invitation', exact: true }).click();
  const link = invitations.getByLabel('Invitation link', { exact: true });
  await expect(link).toHaveValue(/\/register#invite=/);
  const invitationLink = await link.inputValue();
  const context = await browser.newContext();
  const customer = await context.newPage();
  try {
    await customer.goto(invitationLink);
    await expect(customer.getByLabel('Invited email', { exact: true })).toHaveValue(firstInviteEmail);
    await invitations.getByLabel('Invite email address', { exact: true }).fill(customerEmail);
    await invitations.getByRole('button', { name: 'Create invitation', exact: true }).click();
    await expect(link).not.toHaveValue(invitationLink);
    const email = await queuedEmail(request, customerEmail, 'invitation');
    expect(email.text).toContain(organizationName);
    expect(email.html).toContain('data-pm-no-track');
    expect(actionLink(email)).toBe(await link.inputValue());
    await customer.goto(actionLink(email));
    await expect(customer.getByLabel('Invited email', { exact: true })).toHaveValue(customerEmail);
    await expect(customer.getByText(organizationName, { exact: true })).toBeVisible();
    await customer.reload();
    await expect(customer.getByLabel('Invited email', { exact: true })).toHaveValue(customerEmail);
    await customer.getByLabel('Full name', { exact: true }).fill('Invited Customer');
    await customer.getByLabel('Password', { exact: true }).fill(password);
    await customer.getByLabel('Confirm password', { exact: true }).fill(password);
    await customer.getByRole('button', { name: 'Join organization', exact: true }).click();
    await expect(customer).toHaveURL('http://127.0.0.1:13000/');
    const adminProfile = await profileFor(request, adminEmail);
    expect(await profileFor(request, customerEmail)).toMatchObject({
      organizationId: adminProfile.organizationId, organizationName, roles: ['customer'],
    });
    await customer.goto('/admin/users');
    await expect(customer).toHaveURL(/\/unauthorized$/);
    await expect(customer.getByRole('heading', { name: 'User Management', exact: true })).toHaveCount(0);
    await page.reload();
    const role = page.getByRole('combobox', { name: 'Role for Invited Customer' });
    await expect(role).toHaveValue('customer');
    await role.selectOption('agent');
    await page.getByRole('dialog', { name: 'Change role' }).getByRole('button', { name: 'Change role', exact: true }).click();
    await expect(role).toHaveValue('agent');
    expect(await profileFor(request, customerEmail)).toMatchObject({ roles: ['agent'] });
  } finally {
    await context.close();
  }
});

test('forgot password queues a one-use reset link and revokes sessions only after completion', async ({ page, request }) => {
  const email = await register(request);
  const previousToken = await tokenFor(request, email);
  await page.goto('/login');
  await page.getByRole('link', { name: 'Forgot your password?', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Forgot your password?', exact: true })).toBeVisible();
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Send reset link', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('If an active account exists');
  const unknown = await request.post(`${api}/auth/forgot-password`, { data: { email: `missing-${randomUUID()}@example.test` } });
  expect(unknown.status()).toBe(202);
  expect(await unknown.json()).toEqual({ message: 'If an active account exists for that email, a password reset link will be sent.' });
  const stillValid = await request.get(`${api}/me`, { headers: { Authorization: `Bearer ${previousToken}` } });
  expect(stillValid.status()).toBe(200);
  const message = await queuedEmail(request, email, 'password-reset');
  const link = actionLink(message);
  expect(link).toContain('/reset-password#token=');
  await page.goto(link);
  await page.reload();
  await page.getByLabel('New password', { exact: true }).fill('short');
  await page.getByLabel('Confirm new password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('at least 8');
  await page.getByLabel('New password', { exact: true }).fill('RecoveredPassword2!');
  await page.getByLabel('Confirm new password', { exact: true }).fill('RecoveredPassword2!');
  await page.getByRole('button', { name: 'Reset password', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Password reset', exact: true })).toBeVisible();
  await expect(page).toHaveURL('http://127.0.0.1:13000/reset-password');
  const revoked = await request.get(`${api}/me`, { headers: { Authorization: `Bearer ${previousToken}` } });
  expect(revoked.status()).toBe(401);
  const replay = await request.post(`${api}/auth/reset-password`, {
    data: { token: new URLSearchParams(new URL(link).hash.slice(1)).get('token'), newPassword: 'AnotherPassword3!' },
  });
  expect(replay.status()).toBe(422);
  expect((await queuedEmail(request, email, 'password-changed')).text).toContain('password has been changed');
  await signIn(page, email, 'RecoveredPassword2!');
});

test('admin password reset emails the recipient without exposing or changing their password', async ({ page, request }) => {
  const email = await register(request);
  const previousToken = await tokenFor(request, email);
  await signIn(page, 'admin@example.test');
  await page.goto(`/admin/users?q=${encodeURIComponent(email)}`);
  const row = page.getByRole('row').filter({ hasText: email, has: page.getByRole('button', { name: 'Reset Password', exact: true }) });
  await row.getByRole('button', { name: 'Reset Password', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Send password reset link' });
  await expect(dialog).toContainText('until the recipient uses the link');
  await dialog.getByRole('button', { name: 'Send reset link', exact: true }).click();
  await expect(dialog.getByRole('status')).toHaveText('Password reset email queued.');
  await expect(dialog.getByLabel('Temporary password')).toHaveCount(0);
  const message = await queuedEmail(request, email, 'password-reset');
  expect(actionLink(message)).toContain('/reset-password#token=');
  const stillValid = await request.get(`${api}/me`, { headers: { Authorization: `Bearer ${previousToken}` } });
  expect(stillValid.status()).toBe(200);
});

test('revoking an invitation requires confirmation and prevents joining with its code', async ({ page, browser }) => {
  const email = `revoked-${randomUUID()}@example.test`;
  await signIn(page, 'admin@example.test');
  await page.goto('/admin/users');
  const invitations = page.getByRole('region', { name: 'Invitations', exact: true });
  await invitations.getByLabel('Invite email address', { exact: true }).fill(email);
  await invitations.getByRole('button', { name: 'Create invitation', exact: true }).click();
  const codeField = invitations.getByLabel('Invitation code', { exact: true });
  await expect(codeField).not.toHaveValue('');
  const code = await codeField.inputValue();
  const row = invitations.getByRole('row').filter({ hasText: email });
  await row.getByRole('button', { name: 'Revoke invitation', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Revoke invitation' });
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(row.getByRole('cell').nth(1)).toHaveText('pending');
  await row.getByRole('button', { name: 'Revoke invitation', exact: true }).click();
  await dialog.getByRole('button', { name: 'Revoke invitation', exact: true }).click();
  await expect(row.getByRole('cell').nth(1)).toHaveText('revoked');
  const context = await browser.newContext();
  const customer = await context.newPage();
  try {
    await customer.goto('/register');
    await customer.getByRole('radio', { name: 'Join organization', exact: true }).check();
    await customer.getByLabel('Invitation code', { exact: true }).fill(code);
    await customer.getByRole('button', { name: 'Check invitation', exact: true }).click();
    await expect(customer.getByRole('alert').first()).toBeVisible();
    await expect(customer.getByRole('button', { name: 'Join organization', exact: true })).toBeDisabled();
    await expect(customer).toHaveURL(/\/register$/);
  } finally {
    await context.close();
  }
});

test('permission bootstrap survives a transport failure and retries the real endpoint', async ({ page }) => {
  await signIn(page, 'admin@example.test');
  await page.route('**/me/permissions', (route) => route.abort('failed'));
  await page.goto('/admin/users');
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/users$/);
  await page.unroute('**/me/permissions');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'User Management' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset password', exact: false }).first()).toBeVisible();
});

test('search and pagination survive reload and browser history', async ({ page }) => {
  await signIn(page, 'customer@example.test');
  await page.getByRole('searchbox', { name: 'Search tickets', exact: true }).fill('Archived request');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/q=Archived/);
  await page.getByLabel('Results per page').selectOption('10');
  await expect(page.getByRole('row')).toHaveCount(11);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('Page 2');
  await page.goBack();
  await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('Page 1');
  await page.goForward();
  await expect(page.getByRole('navigation', { name: 'Pagination' })).toContainText('Page 2');
});

test('closing a ticket requires confirmation and cancellation leaves it open', async ({ page, request }) => {
  const token = await tokenFor(request, 'agent@example.test');
  const title = `Close confirmation ${randomUUID()}`;
  const id = await createTicket(request, token, title);
  await signIn(page);
  await page.goto(`/tickets?q=${encodeURIComponent(title)}`);
  await page.getByLabel(`Status for ticket ${id}`).selectOption('CLOSED');
  const dialog = page.getByRole('dialog', { name: 'Close ticket' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByLabel(`Status for ticket ${id}`)).toHaveValue('OPEN');
  const before = await request.get(`${api}/tickets/${id}`, { headers: { Authorization: `Bearer ${token}` } });
  expect(await before.json()).toMatchObject({ status: 'OPEN' });
  await page.getByLabel(`Status for ticket ${id}`).selectOption('CLOSED');
  await dialog.getByRole('button', { name: 'Close ticket', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('row').filter({ hasText: title })).toContainText('Closed');
});

test('role changes require confirmation and revoke the other browser session', async ({ page, browser, request }) => {
  const email = await register(request);
  const secondContext = await browser.newContext();
  const second = await secondContext.newPage();
  try {
    await signIn(second, email);
    await signIn(page, 'admin@example.test');
    await page.goto(`/admin/users?q=${encodeURIComponent(email)}`);
    const role = page.getByRole('combobox', { name: 'Role for Browser Test User' });
    await role.selectOption('agent');
    const dialog = page.getByRole('dialog', { name: 'Change role' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(role).toHaveValue('customer');
    await role.selectOption('agent');
    await dialog.getByRole('button', { name: 'Change role', exact: true }).click();
    await expect(role).toHaveValue('agent');
    await second.reload();
    await expect(second).toHaveURL(/\/login$/);
  } finally {
    await secondContext.close();
  }
});

test('activity polling preserves a draft when another user comments', async ({ page, request }) => {
  const token = await tokenFor(request, 'agent@example.test');
  const title = `Activity ${randomUUID()}`;
  const id = await createTicket(request, token, title);
  await signIn(page);
  await page.goto(`/tickets/${id}`);
  const draft = page.getByPlaceholder('Add a comment...');
  await draft.fill('Keep this unfinished draft');
  const adminToken = await tokenFor(request, 'admin@example.test');
  const comment = `External comment ${randomUUID()}`;
  const response = await request.post(`${api}/tickets/${id}/comments`, { headers: { Authorization: `Bearer ${adminToken}` }, data: { body: comment } });
  expect(response.ok()).toBeTruthy();
  await expect(page.getByText(comment, { exact: true })).toHaveCount(1);
  await expect(draft).toHaveValue('Keep this unfinished draft');
  await expect(draft).toBeFocused();
  await draft.press('Meta+Enter');
  await expect(page.getByText('Keep this unfinished draft', { exact: true })).toHaveCount(1);
  await expect(draft).toHaveValue('');
});

test('activity history loads older pages and filters comments without duplicates', async ({ page, request }) => {
  const token = await tokenFor(request, 'agent@example.test');
  const id = await createTicket(request, token, `Paged history ${randomUUID()}`);
  const headers = { Authorization: `Bearer ${token}` };
  for (let index = 0; index < 51; index++) {
    const response = await request.patch(`${api}/tickets/${id}/status`, { headers, data: { status: index % 2 === 0 ? 'IN_PROGRESS' : 'OPEN' } });
    expect(response.ok()).toBeTruthy();
  }
  const comment = `Paged comment ${randomUUID()}`;
  const response = await request.post(`${api}/tickets/${id}/comments`, { headers, data: { body: comment } });
  expect(response.ok()).toBeTruthy();
  await signIn(page);
  await page.goto(`/tickets/${id}`);
  const activity = page.getByRole('list', { name: 'Ticket activity' });
  await expect(activity.getByRole('listitem')).toHaveCount(50);
  await page.getByRole('button', { name: 'Load older history', exact: true }).click();
  await expect(activity.getByRole('listitem')).toHaveCount(53);
  await expect(page.getByRole('button', { name: 'Load older history', exact: true })).toHaveCount(0);
  await expect(activity.getByText(comment, { exact: true })).toHaveCount(1);
  await page.getByRole('button', { name: 'History Only', exact: true }).click();
  await expect(activity.getByRole('listitem')).toHaveCount(52);
  await page.getByRole('button', { name: 'Comments Only', exact: true }).click();
  await expect(activity.getByRole('listitem')).toHaveCount(1);
  await expect(activity).toContainText(comment);
});

test('profile password change revokes the previous token and accepts the new password', async ({ page, request }) => {
  const email = await register(request);
  const oldToken = await tokenFor(request, email);
  await signIn(page, email);
  await page.goto('/settings/profile');
  await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
  await page.getByLabel('Current password', { exact: true }).fill(password);
  await page.getByLabel('New password', { exact: true }).fill('UpdatedPassword2!');
  await page.getByLabel('Confirm new password', { exact: true }).fill('UpdatedPassword2!');
  await page.getByRole('button', { name: 'Change password', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  const revoked = await request.get(`${api}/me/permissions`, { headers: { Authorization: `Bearer ${oldToken}` } });
  expect(revoked.status()).toBe(401);
  await signIn(page, email, 'UpdatedPassword2!', '/settings/profile');
});

test('corrupt persisted authentication recovers to the login page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('auth-storage', '{broken JSON'));
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
});

test('shortcuts respect text fields, dialogs and the persisted preference', async ({ page }) => {
  await signIn(page);
  await page.keyboard.press('/');
  const search = page.getByRole('searchbox', { name: 'Search tickets', exact: true });
  await expect(search).toBeFocused();
  await search.press('n');
  await expect(search).toHaveValue('n');
  await expect(page).toHaveURL('http://127.0.0.1:13000/');
  await page.getByRole('heading', { name: 'Dashboard', exact: true }).click();
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog.getByRole('heading', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('n');
  await expect(page).toHaveURL('http://127.0.0.1:13000/');
  await dialog.getByLabel('Enable single-key shortcuts').uncheck();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await page.keyboard.press('n');
  await expect(page).toHaveURL('http://127.0.0.1:13000/');
  await page.getByRole('button', { name: 'Keyboard shortcuts', exact: true }).click();
  await dialog.getByLabel('Enable single-key shortcuts').check();
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.keyboard.press('n');
  await expect(page).toHaveURL(/\/tickets\/new$/);
});

test('sign out everywhere invalidates a second real browser session', async ({ page, browser, request }) => {
  const email = await register(request);
  const context = await browser.newContext();
  const second = await context.newPage();
  try {
    await signIn(page, email);
    await signIn(second, email);
    await page.goto('/settings/profile');
    await page.getByRole('button', { name: 'Sign out everywhere', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Sign out everywhere', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await second.reload();
    await expect(second).toHaveURL(/\/login$/);
  } finally {
    await context.close();
  }
});
