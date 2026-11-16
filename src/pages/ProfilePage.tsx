import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { meApi } from '@/api';
import { AppLayout } from '@/layouts';
import { Button, Card, ConfirmModal, Input, PageLoading } from '@/components/ui';
import { useAuthStore, toast } from '@/stores';
import { useLogout } from '@/hooks';
import { profileKeys } from '@/lib/queryKeys';
import { passwordRequirementsHelp, passwordValidationError } from '@/lib/password';

export const ProfilePage = () => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const logout = useLogout();
  const { data: profile, isLoading, error, refetch } = useQuery({ queryKey: profileKeys.detail(sessionId), queryFn: ({ signal }) => meApi.profile(signal).then((response) => response.data) });
  const [formError, setFormError] = useState('');
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const finish = (context: { sessionId: string }) => {
    if (useAuthStore.getState().sessionId !== context.sessionId) return;
    logout();
    toast.success('All sessions ended. Sign in again to continue.');
  };
  const password = useMutation({ mutationFn: ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }) => meApi.changePassword(currentPassword, newPassword), onMutate: () => ({ sessionId }), onSuccess: (_data, _variables, context) => finish(context) });
  const signOut = useMutation({ mutationFn: meApi.signOutEverywhere, onMutate: () => ({ sessionId }), onSuccess: (_data, _variables, context) => finish(context) });
  return <AppLayout breadcrumbs={[{ label: 'Profile' }]}>
    <div className="max-w-3xl space-y-6"><h1 className="text-2xl font-bold">Profile</h1>
      {isLoading ? <PageLoading /> : error || !profile ? <Card><p role="alert">Could not load your profile.</p><Button onClick={() => void refetch()}>Retry</Button></Card> : <Card>
        <h2 className="text-lg font-semibold mb-4">Account details</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {profile.organizationName && <div><dt className="text-[var(--ui-muted)]">Organization</dt><dd>{profile.organizationName}</dd></div>}
          <div><dt className="text-[var(--ui-muted)]">Name</dt><dd>{profile.fullName}</dd></div>
          <div><dt className="text-[var(--ui-muted)]">Email</dt><dd>{profile.email}</dd></div>
          <div><dt className="text-[var(--ui-muted)]">Roles</dt><dd>{profile.roles.join(', ') || 'No roles assigned'}</dd></div>
          <div><dt className="text-[var(--ui-muted)]">Last sign-in</dt><dd>{profile.lastSignInAt ? new Date(profile.lastSignInAt).toLocaleString() : 'No sign-in recorded'}</dd></div>
          <div><dt className="text-[var(--ui-muted)]">Account created</dt><dd>{new Date(profile.createdAt).toLocaleString()}</dd></div>
        </dl>
        <details className="mt-5"><summary>Permissions ({profile.permissions.length})</summary><ul className="mt-2 space-y-1 text-sm">{profile.permissions.map((permission) => <li key={permission}>{permission}</li>)}</ul></details>
      </Card>}
      <Card><h2 className="text-lg font-semibold mb-2">Change password</h2><p className="text-sm text-[var(--ui-muted)] mb-4">{passwordRequirementsHelp} Changing your password signs you out on every device, including this one.</p>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault(); if (password.isPending) return;
          const data = new FormData(event.currentTarget);
          const currentPassword = data.get('currentPassword'); const newPassword = data.get('newPassword'); const confirmation = data.get('confirmation');
          if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') return;
          const validationError = passwordValidationError(newPassword);
          if (validationError) { setFormError(validationError); return; }
          if (newPassword !== confirmation) { setFormError('Passwords do not match.'); return; }
          setFormError(''); password.mutate({ currentPassword, newPassword });
        }}>
          <label className="block">Current password<Input name="currentPassword" type="password" autoComplete="current-password" required /></label>
          <label className="block">New password<Input name="newPassword" type="password" autoComplete="new-password" required /></label>
          <label className="block">Confirm new password<Input name="confirmation" type="password" autoComplete="new-password" required /></label>
          {formError && <p role="alert" className="text-[var(--ui-danger)]">{formError}</p>}
          {password.isError && <p role="alert" className="text-[var(--ui-danger)]">Could not change your password. Check your current password and try again.</p>}
          <Button type="submit" isLoading={password.isPending} disabled={signOut.isPending}>Change password</Button>
        </form>
      </Card>
      <Card><h2 className="text-lg font-semibold mb-2">Sessions</h2><p className="mb-4 text-sm text-[var(--ui-muted)]">End all sessions, including this one. Your password stays the same.</p><Button variant="danger" disabled={password.isPending} onClick={() => setConfirmSignOut(true)}>Sign out everywhere</Button>{signOut.isError && <p role="alert">Could not end your sessions. Please try again.</p>}</Card>
      <ConfirmModal isOpen={confirmSignOut} title="Sign out everywhere" description="You will need to sign in again on every device, including this one." confirmLabel="Sign out everywhere" isPending={signOut.isPending} onClose={() => setConfirmSignOut(false)} onConfirm={() => signOut.mutate()} />
    </div>
  </AppLayout>;
};
