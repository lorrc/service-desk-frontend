import { useState } from 'react';
import { Badge, Button, Card, ConfirmModal, EmptyState, FilterBar, Input, Modal, ModalBody, ModalDescription, ModalFooter, ModalTitle, Pagination, Select, TableSkeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui';
import { useAdminUsers, useResetUserPassword, useUpdateUserRole, useUpdateUserStatus } from '@/hooks';
import { useAdminFilters } from '@/hooks/useListFilters';
import { useAuthStore } from '@/stores';
import type { AdminRole, AdminUser } from '@/types';
import { InvitationsPanel } from '@/components/admin/InvitationsPanel';
import { apiErrorMessage } from '@/lib/apiErrors';

const resolveRole = (roles: AdminRole[]): AdminRole => roles.includes('admin') ? 'admin' : roles.includes('agent') ? 'agent' : 'customer';
const isRole = (value: string): value is AdminRole => value === 'admin' || value === 'agent' || value === 'customer';
const name = (user: AdminUser) => user.fullName || user.email;
const formatDate = (value?: string | null) => value ? new Date(value).toLocaleString() : 'Never';

export const AdminUsersPage = () => {
  const { filters, setFilters } = useAdminFilters();
  const { data: result, isLoading, isFetching, error, refetch } = useAdminUsers(filters);
  const users = result?.data ?? [];
  const updateRole = useUpdateUserRole();
  const updateStatus = useUpdateUserStatus();
  const resetPassword = useResetUserPassword();
  const currentUser = useAuthStore((state) => state.user);
  const sessionId = useAuthStore((state) => state.sessionId);
  const [roleChange, setRoleChange] = useState<{ user: AdminUser; role: AdminRole } | null>(null);
  const [deactivateUser, setDeactivateUser] = useState<AdminUser | null>(null);
  const [resetUser, setResetUser] = useState<AdminUser | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const page = Math.floor((filters.offset ?? 0) / (filters.limit ?? 25)) + 1;
  const closeReset = () => { if (!resetPassword.isPending) { setResetUser(null); setResetMessage(null); } };

  return <div className="space-y-5">
    <div><h1 className="text-2xl font-bold">User Management</h1><p className="text-[var(--ui-muted)]">Control roles and access levels.</p></div>
    <InvitationsPanel key={sessionId} />
    <FilterBar>
      <form onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const q = data.get('q'); setFilters((previous) => ({ ...previous, q: typeof q === 'string' ? q.trim() || undefined : undefined, offset: 0 })); }} className="flex items-end gap-2">
        <label className="text-sm">Search users<Input key={filters.q ?? ''} name="q" type="search" defaultValue={filters.q} placeholder="Name or email" maxLength={200} /></label><Button type="submit" variant="outline">Search users</Button>
      </form>
      <label className="text-sm">Role<Select value={filters.role ?? ''} onChange={(event) => { const value = event.target.value; setFilters((previous) => ({ ...previous, role: isRole(value) ? value : undefined, offset: 0 })); }}><option value="">All roles</option><option value="admin">Admin</option><option value="agent">Agent</option><option value="customer">Customer</option></Select></label>
      <label className="text-sm">Account status<Select value={filters.isActive === undefined ? '' : String(filters.isActive)} onChange={(event) => { const value = event.target.value; setFilters((previous) => ({ ...previous, isActive: value === '' ? undefined : value === 'true', offset: 0 })); }}><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></Select></label>
      <Button variant="ghost" onClick={() => setFilters({ limit: filters.limit, offset: 0 })}>Clear filters</Button>
    </FilterBar>
    <Card padding="none">
      {isLoading ? <TableSkeleton rows={6} columns={6} /> : error ? <div className="p-6" role="alert">Could not load users. <Button onClick={() => void refetch()}>Retry</Button></div> : users.length === 0 ? <EmptyState title="No users found" description="Try changing your filters or returning to a previous page." /> : <Table>
        <TableHead><TableRow><TableHeader>User</TableHeader><TableHeader>Role</TableHeader><TableHeader>Status</TableHeader><TableHeader>Created</TableHeader><TableHeader>Last sign-in</TableHeader><TableHeader>Actions</TableHeader></TableRow></TableHead>
        <TableBody>{users.map((user) => <TableRow key={user.id} className={!user.isActive ? 'opacity-70' : undefined}>
          <TableCell><p className="font-medium">{name(user)}</p><p className="text-xs text-[var(--ui-muted)]">{user.email}</p></TableCell>
          <TableCell><Select aria-label={`Role for ${name(user)}`} value={resolveRole(user.roles)} disabled={updateRole.isPending} onChange={(event) => { const role = event.target.value; if (isRole(role) && role !== resolveRole(user.roles)) setRoleChange({ user, role }); }}><option value="admin">Admin</option><option value="agent">Agent</option><option value="customer">Customer</option></Select></TableCell>
          <TableCell><Badge color={user.isActive ? 'green' : 'zinc'}>{user.isActive ? 'Active' : 'Inactive'}</Badge></TableCell>
          <TableCell>{formatDate(user.createdAt)}</TableCell><TableCell>{formatDate(user.lastActiveAt)}</TableCell>
          <TableCell><div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => { resetPassword.reset(); setResetUser(user); setResetMessage(null); }}>Reset Password</Button>
            <Button variant={user.isActive ? 'danger' : 'outline'} size="sm" disabled={updateStatus.isPending || (currentUser?.id === user.id && user.isActive)} onClick={() => user.isActive ? setDeactivateUser(user) : updateStatus.mutate({ id: user.id, isActive: true })} title={currentUser?.id === user.id ? "You can't deactivate your own account" : undefined}>{user.isActive ? 'Deactivate' : 'Activate'}</Button>
          </div></TableCell>
        </TableRow>)}</TableBody>
      </Table>}
    </Card>
    <Pagination page={page} limit={filters.limit ?? 25} count={users.length} hasMore={result?.pagination.hasMore ?? false} isPending={isFetching} onPageChange={(next) => setFilters((previous) => ({ ...previous, offset: (next - 1) * (previous.limit ?? 25) }))} onLimitChange={(limit) => setFilters((previous) => ({ ...previous, limit, offset: 0 }))} />
    <ConfirmModal isOpen={!!roleChange} title="Change role" description={roleChange ? `Change ${name(roleChange.user)} from ${resolveRole(roleChange.user.roles)} to ${roleChange.role}? Their access permissions will change immediately.` : ''} confirmLabel="Change role" isPending={updateRole.isPending} onClose={() => setRoleChange(null)} onConfirm={() => { if (roleChange) updateRole.mutate({ id: roleChange.user.id, role: roleChange.role }, { onSuccess: () => setRoleChange(null) }); }} />
    <ConfirmModal isOpen={!!deactivateUser} title="Deactivate user" description={deactivateUser ? `Deactivate ${name(deactivateUser)}? They will be signed out and removed from the assignment pool.` : ''} confirmLabel="Deactivate" isPending={updateStatus.isPending} onClose={() => setDeactivateUser(null)} onConfirm={() => { if (deactivateUser) updateStatus.mutate({ id: deactivateUser.id, isActive: false }, { onSuccess: () => setDeactivateUser(null) }); }} />
    <Modal isOpen={!!resetUser} onClose={closeReset} size="md"><ModalTitle>Send password reset link</ModalTitle><ModalDescription>{resetUser ? `Email a one-use password reset link to ${resetUser.email}.` : ''}</ModalDescription><ModalBody>
      {resetMessage ? <div className="space-y-3"><p role="status">{resetMessage}</p><p>The email provider will attempt delivery. The account's password and sessions remain unchanged until the link is used.</p></div> : <p>The account stays unchanged until the recipient uses the link to choose a new password. Completing the reset signs them out on every device.</p>}
      {resetPassword.error && <p role="alert" className="mt-3 text-sm text-[var(--ui-danger)]">{apiErrorMessage(resetPassword.error, 'Could not queue the password reset email. Please try again.')}</p>}
    </ModalBody><ModalFooter><Button variant="outline" onClick={closeReset} disabled={resetPassword.isPending}>Close</Button>{!resetMessage && <Button isLoading={resetPassword.isPending} onClick={() => { if (resetUser) resetPassword.mutate(resetUser.id, { onSuccess: (response, _variables, context) => { if (useAuthStore.getState().sessionId === context?.sessionId) setResetMessage(response.message); } }); }}>Send reset link</Button>}</ModalFooter></Modal>
  </div>;
};
