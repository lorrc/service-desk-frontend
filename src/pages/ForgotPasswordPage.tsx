import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { authApi } from '@/api';
import { Button, Field, Input, Label } from '@/components/ui';
import { AuthLayout } from '@/layouts';
import { apiErrorMessage } from '@/lib/apiErrors';
import { canonicalEmail } from '@/lib/invitations';
import { passwordResetRequestedMessage } from '@/lib/passwordReset';
import { useAuthStore } from '@/stores';

export const ForgotPasswordPage = () => {
  const sessionId = useAuthStore((state) => state.sessionId);
  const request = useMutation({
    mutationFn: authApi.forgotPassword,
    onMutate: () => ({ sessionId }),
    gcTime: 0,
  });
  const completed = request.isSuccess && request.context?.sessionId === sessionId;

  return <AuthLayout title="Forgot your password?" subtitle="Enter your email address to request a password reset link.">
    {completed ? <div className="space-y-4">
      <p role="status">{passwordResetRequestedMessage}</p>
      <p className="text-sm text-[var(--ui-muted)]">Check your inbox and spam folder. Requesting a link does not change your password.</p>
      <Button type="button" variant="outline" onClick={() => request.reset()}>Request another link</Button>
    </div> : <form className="space-y-5" onSubmit={(event) => {
      event.preventDefault();
      if (request.isPending) return;
      const email = new FormData(event.currentTarget).get('email');
      if (typeof email === 'string') request.mutate(canonicalEmail(email));
    }}>
      <Field><Label htmlFor="reset-email">Email address</Label><Input id="reset-email" name="email" type="email" autoComplete="email" required disabled={request.isPending} /></Field>
      {request.error && <p role="alert" className="text-sm text-[var(--ui-danger)]">{apiErrorMessage(request.error, 'Could not request a reset link. Please try again.')}</p>}
      <Button type="submit" className="w-full" isLoading={request.isPending}>Send reset link</Button>
    </form>}
    <p className="mt-5 text-sm"><Link to="/login" className="text-[var(--ui-primary)]">Back to sign in</Link></p>
  </AuthLayout>;
};
