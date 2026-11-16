import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '@/api';
import { Button, Field, Input, Label } from '@/components/ui';
import { AuthLayout } from '@/layouts';
import { isAccountToken } from '@/lib/accountTokens';
import { apiErrorMessage } from '@/lib/apiErrors';
import { passwordRequirementsHelp, passwordValidationError } from '@/lib/password';
import { passwordResetTokenFromFragment } from '@/lib/passwordReset';
import { useAuthStore } from '@/stores';

const ResetPasswordForm = ({ token, onComplete }: { token: string; onComplete: () => void }) => {
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => request.current?.abort(), []);

  const resetPassword = async (password: string) => {
    if (request.current) return;
    const sessionId = useAuthStore.getState().sessionId;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');
    const current = () => !controller.signal.aborted && useAuthStore.getState().sessionId === sessionId;
    try {
      await authApi.resetPassword(token, password, controller.signal);
      if (!current()) return;
      useAuthStore.getState().logout();
      onComplete();
    } catch (failure) {
      if (current()) setError(apiErrorMessage(failure, 'Could not reset your password. Please try again.'));
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  };

  if (!isAccountToken(token)) return <div className="space-y-4">
    <p role="alert">This password reset link is incomplete or invalid. Request a new link to continue.</p>
    <Link to="/forgot-password" className="text-[var(--ui-primary)]">Request a new reset link</Link>
  </div>;

  return <form className="space-y-5" onSubmit={(event) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const password = data.get('newPassword');
    const confirmation = data.get('confirmation');
    if (typeof password !== 'string') return;
    const validationError = passwordValidationError(password);
    if (validationError) { setError(validationError); return; }
    if (password !== confirmation) { setError('Passwords do not match.'); return; }
    void resetPassword(password);
  }}>
    <p className="text-sm text-[var(--ui-muted)]">Choose a new password. Completing this reset signs your account out on every device.</p>
    <Field><Label htmlFor="new-password">New password</Label><Input id="new-password" name="newPassword" type="password" autoComplete="new-password" required disabled={pending} aria-describedby="reset-password-requirements" /><p id="reset-password-requirements" className="text-sm text-[var(--ui-muted)]">{passwordRequirementsHelp}</p></Field>
    <Field><Label htmlFor="confirm-password">Confirm new password</Label><Input id="confirm-password" name="confirmation" type="password" autoComplete="new-password" required disabled={pending} /></Field>
    {error && <div className="space-y-2"><p role="alert" className="text-sm text-[var(--ui-danger)]">{error}</p><Link to="/forgot-password" className="text-sm text-[var(--ui-primary)]">Request a new reset link</Link></div>}
    <Button type="submit" className="w-full" isLoading={pending}>Reset password</Button>
  </form>;
};

export const ResetPasswordPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [completed, setCompleted] = useState(false);
  const token = passwordResetTokenFromFragment(location.hash);
  const showSuccess = completed && !token;
  return <AuthLayout title={showSuccess ? 'Password reset' : 'Reset your password'}>
    {showSuccess ? <div className="space-y-4"><p role="status">Your password has been reset. Sign in with your new password.</p><Link to="/login" className="text-[var(--ui-primary)]">Sign in</Link></div> : <ResetPasswordForm key={token} token={token} onComplete={() => { setCompleted(true); navigate('/reset-password', { replace: true }); }} />}
  </AuthLayout>;
};
