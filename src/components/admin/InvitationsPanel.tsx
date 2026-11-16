import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { adminApi } from '@/api';
import { Badge, Button, Card, ConfirmModal, Field, Input, Label, Pagination, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui';
import { apiErrorMessage } from '@/lib/apiErrors';
import { canonicalEmail, invitationLink } from '@/lib/invitations';
import { invitationEmailDescriptions, invitationEmailLabels, invitationEmailPollInterval } from '@/lib/emailDelivery';
import { adminKeys } from '@/lib/queryKeys';
import { useAuthStore } from '@/stores';
import type { CreatedInvitation, Invitation } from '@/types';

export const InvitationsPanel = () => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [email, setEmail] = useState('');
  const [created, setCreated] = useState<CreatedInvitation | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState('');
  const [revokeTarget, setRevokeTarget] = useState<Invitation | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const invitations = useQuery({
    queryKey: adminKeys.invitationList(sessionId, limit, (page - 1) * limit),
    queryFn: ({ signal }) => adminApi.invitations.list({ limit, offset: (page - 1) * limit }, signal).then((response) => response.data),
    refetchInterval: (query) => invitationEmailPollInterval(
      query.state.data?.data.map((invitation) => invitation.emailStatus) ?? [],
      query.state.status === 'error',
      isAxiosError(query.state.error) ? query.state.error.response?.status : undefined,
    ),
    refetchIntervalInBackground: false,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: adminKeys.invitations(sessionId) });
  const revoke = useMutation({
    mutationFn: (id: string) => adminApi.invitations.revoke(id),
    onMutate: () => ({ sessionId }),
    onSuccess: (_response, id, context) => {
      if (useAuthStore.getState().sessionId !== context.sessionId) return;
      void queryClient.invalidateQueries({ queryKey: adminKeys.invitations(context.sessionId) });
      setRevokeTarget(null);
      setCreated((previous) => previous?.invitation.id === id ? null : previous);
    },
  });

  const createInvitation = async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setCreating(true);
    setCreateError(null);
    setCreated(null);
    setCopyMessage('');
    const isCurrent = () => !controller.signal.aborted && useAuthStore.getState().sessionId === sessionId;
    try {
      const response = await adminApi.invitations.create(canonicalEmail(email), controller.signal);
      if (!isCurrent()) return;
      setCreated(response.data);
      setEmail('');
      setPage(1);
      void refresh();
    } catch (error) {
      if (isCurrent()) setCreateError(apiErrorMessage(error, 'Could not create this invitation. Please try again.'));
    } finally {
      if (request.current === controller) request.current = null;
      if (isCurrent()) setCreating(false);
    }
  };
  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      if (useAuthStore.getState().sessionId === sessionId) setCopyMessage(`${label} copied`);
    } catch {
      if (useAuthStore.getState().sessionId === sessionId) setCopyMessage('Copy the invitation manually from the field above.');
    }
  };
  const rows = invitations.data?.data ?? [];

  return <section aria-labelledby="invitations-heading">
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 id="invitations-heading" className="text-lg font-semibold">Invitations</h2><p className="text-sm text-[var(--ui-muted)]">Invitations are emailed automatically. New members join as customers; you can change their role afterward.</p></div>
        <Button type="button" variant="outline" size="sm" disabled={invitations.isFetching} onClick={() => void refresh()}>Refresh invitations</Button>
      </div>
      <form onSubmit={(event) => { event.preventDefault(); void createInvitation(); }} className="flex flex-wrap items-end gap-3">
        <Field className="min-w-56 flex-1" error={createError ?? undefined}>
          <Label htmlFor="invite-email">Invite email address</Label>
          <Input id="invite-email" type="email" autoComplete="off" required value={email} disabled={creating} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        <Button type="submit" isLoading={creating}>Create invitation</Button>
      </form>
      {created && <div className="space-y-3 rounded-md border border-[var(--ui-border)] p-4">
        <p className="font-medium">Invitation ready for {created.invitation.email}</p>
        <p className="text-sm text-[var(--ui-muted)]">The invitation email has been queued. Check its email status in the table below. You can also share this link or code securely; it is only shown until you leave this page or create another invitation.</p>
        <Field><Label htmlFor="created-invitation-link">Invitation link</Label><Input id="created-invitation-link" value={invitationLink(window.location.origin, created.token)} readOnly autoComplete="off" /><Button type="button" variant="outline" size="sm" onClick={() => void copy(invitationLink(window.location.origin, created.token), 'Invitation link')}>Copy invitation link</Button></Field>
        <Field><Label htmlFor="created-invitation-code">Invitation code</Label><Input id="created-invitation-code" value={created.token} readOnly autoComplete="off" /><Button type="button" variant="outline" size="sm" onClick={() => void copy(created.token, 'Invitation code')}>Copy invitation code</Button></Field>
        <p className="text-sm">Expires {new Date(created.invitation.expiresAt).toLocaleString()}</p>
        <p role="status" className="text-sm">{copyMessage}</p>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setCreated(null); setCopyMessage(''); }}>Hide invitation</Button>
      </div>}
      {invitations.isLoading ? <p role="status">Loading invitations…</p> : invitations.error ? <p role="alert">Could not load invitations. <Button type="button" variant="outline" onClick={() => void invitations.refetch()}>Retry invitations</Button></p> : rows.length === 0 ? <p className="text-sm text-[var(--ui-muted)]">No invitations on this page.</p> : <Table>
        <TableHead><TableRow><TableHeader>Email</TableHeader><TableHeader>Invitation status</TableHeader><TableHeader>Email status</TableHeader><TableHeader>Created</TableHeader><TableHeader>Expires</TableHeader><TableHeader>Actions</TableHeader></TableRow></TableHead>
        <TableBody>{rows.map((invitation) => <TableRow key={invitation.id}>
          <TableCell>{invitation.email}</TableCell>
          <TableCell><Badge color={invitation.status === 'pending' ? 'amber' : invitation.status === 'accepted' ? 'green' : 'zinc'}>{invitation.status}</Badge></TableCell>
          <TableCell><Badge color={invitation.emailStatus === 'failed' ? 'red' : invitation.emailStatus === 'sent' ? 'green' : invitation.emailStatus === 'queued' ? 'amber' : 'zinc'}>{invitationEmailLabels[invitation.emailStatus]}</Badge><p className="mt-1 max-w-xs text-xs text-[var(--ui-muted)]">{invitationEmailDescriptions[invitation.emailStatus]}</p></TableCell>
          <TableCell>{new Date(invitation.createdAt).toLocaleString()}</TableCell>
          <TableCell>{new Date(invitation.expiresAt).toLocaleString()}</TableCell>
          <TableCell>{invitation.status === 'pending' && <Button type="button" variant="danger" size="sm" onClick={() => { revoke.reset(); setRevokeTarget(invitation); }}>Revoke invitation</Button>}</TableCell>
        </TableRow>)}</TableBody>
      </Table>}
      <Pagination label="Invitation pagination" pageSizeLabel="Invitations per page" page={page} limit={limit} count={rows.length} hasMore={invitations.data?.pagination.hasMore ?? false} isPending={invitations.isFetching} onPageChange={setPage} onLimitChange={(next) => { setLimit(next); setPage(1); }} />
      <ConfirmModal isOpen={!!revokeTarget} title="Revoke invitation" description={revokeTarget ? `Revoke the invitation for ${revokeTarget.email}? Its link and code will stop working.` : ''} confirmLabel="Revoke invitation" isPending={revoke.isPending} error={revoke.error ? apiErrorMessage(revoke.error, 'Could not revoke the invitation. Please try again.') : undefined} onClose={() => setRevokeTarget(null)} onConfirm={() => { if (revokeTarget) revoke.mutate(revokeTarget.id); }} />
    </Card>
  </section>;
};
