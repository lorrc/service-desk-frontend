import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthLayout } from '@/layouts';
import { Button, Input, Field, Label } from '@/components/ui';
import { useRegister } from '@/hooks';
import { useInvitationPreview } from '@/hooks/useInvitationPreview';
import { apiErrorMessage } from '@/lib/apiErrors';
import { canonicalEmail, invitationCodeFromFragment, isInvitationCode } from '@/lib/invitations';
import { passwordRequirementsHelp, passwordValidationError } from '@/lib/password';

const registerSchema = z.object({
  mode: z.enum(['create', 'join']),
  organizationName: z.string(),
  invitationToken: z.string(),
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().superRefine((password, context) => {
    const message = passwordValidationError(password);
    if (message) context.addIssue({ code: 'custom', message });
  }),
  confirmPassword: z.string(),
}).superRefine((data, context) => {
  if (data.password !== data.confirmPassword) {
    context.addIssue({ code: 'custom', message: "Passwords don't match", path: ['confirmPassword'] });
  }
  if (data.mode === 'create' && !data.organizationName.trim()) {
    context.addIssue({ code: 'custom', message: 'Enter your organization name', path: ['organizationName'] });
  }
  if (data.mode === 'join' && !isInvitationCode(data.invitationToken)) {
    context.addIssue({ code: 'custom', message: 'Enter the complete invitation code', path: ['invitationToken'] });
  }
});

type RegisterFormData = z.infer<typeof registerSchema>;

export const RegisterPage = () => {
  const location = useLocation();
  const fragmentCode = invitationCodeFromFragment(location.hash);
  const registerMutation = useRegister();
  const { preview, isLoading: checkingInvitation, error: invitationError, check } = useInvitationPreview();
  const { register, handleSubmit, control, setValue, setError, clearErrors, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { mode: fragmentCode ? 'join' : 'create', organizationName: '', invitationToken: fragmentCode, fullName: '', email: '', password: '', confirmPassword: '' },
  });
  const mode = useWatch({ control, name: 'mode' });
  const invitationToken = useWatch({ control, name: 'invitationToken' });
  const validPreview = preview?.token === invitationToken.trim() ? preview : null;

  useEffect(() => {
    if (!fragmentCode) return;
    setValue('mode', 'join');
    setValue('invitationToken', fragmentCode);
    setValue('email', '');
    void check(fragmentCode);
  }, [fragmentCode, check, setValue]);
  useEffect(() => {
    if (mode === 'join' && preview?.token === invitationToken.trim()) {
      setValue('email', preview.data.email);
      clearErrors('invitationToken');
    }
  }, [mode, preview, invitationToken, setValue, clearErrors]);

  const onSubmit = (data: RegisterFormData) => {
    const account = { fullName: data.fullName, email: canonicalEmail(data.email), password: data.password };
    if (data.mode === 'create') {
      registerMutation.mutate({ ...account, organizationName: data.organizationName.trim() });
      return;
    }
    if (!validPreview || canonicalEmail(data.email) !== canonicalEmail(validPreview.data.email)) {
      setError('invitationToken', { message: 'Check this invitation before joining.' });
      return;
    }
    registerMutation.mutate({ ...account, email: canonicalEmail(validPreview.data.email), invitationToken: validPreview.token });
  };

  return <AuthLayout title="Create your account" subtitle={<>Already have an account?{' '}<Link to="/login" className="text-[var(--ui-primary)] hover:text-[var(--ui-primary-strong)]">Sign in</Link></>}>
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <fieldset disabled={registerMutation.isPending} className="space-y-6">
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">How would you like to get started?</legend>
          <label className="flex items-center gap-2"><input type="radio" value="create" {...register('mode')} />Create organization</label>
          <label className="flex items-center gap-2"><input type="radio" value="join" {...register('mode')} />Join organization</label>
        </fieldset>
        {mode === 'create' ? <>
          <p className="text-sm text-[var(--ui-muted)]">Create a separate workspace for your team. You will be its administrator and can invite others after signing up.</p>
          <Field error={errors.organizationName?.message}>
            <Label htmlFor="organizationName">Organization name</Label>
            <Input id="organizationName" autoComplete="organization" error={!!errors.organizationName} {...register('organizationName')} />
          </Field>
        </> : <div className="space-y-3">
          <p className="text-sm text-[var(--ui-muted)]">Ask your administrator for an invitation link or code. New members join as customers; an administrator can change their role later.</p>
          <Field error={errors.invitationToken?.message}>
            <Label htmlFor="invitationToken">Invitation code</Label>
            <Input id="invitationToken" autoComplete="off" spellCheck={false} error={!!errors.invitationToken} {...register('invitationToken')} />
          </Field>
          <Button type="button" variant="outline" isLoading={checkingInvitation} onClick={() => void check(invitationToken)}>Check invitation</Button>
          {invitationError && <p role="alert" className="text-sm text-[var(--ui-danger)]">{invitationError}</p>}
          {validPreview && <div className="rounded-md bg-[var(--ui-surface-muted)] p-4 text-sm" role="status">
            <p>Join <strong>{validPreview.data.organizationName}</strong></p>
            <p className="mt-1 text-[var(--ui-muted)]">Invitation expires {new Date(validPreview.data.expiresAt).toLocaleString()}.</p>
          </div>}
        </div>}
        {(mode === 'create' || validPreview) && <>
          <Field error={errors.fullName?.message}>
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" autoComplete="name" error={!!errors.fullName} {...register('fullName')} />
          </Field>
          <Field error={errors.email?.message}>
            <Label htmlFor="email">{mode === 'join' ? 'Invited email' : 'Email address'}</Label>
            <Input id="email" type="email" autoComplete="email" readOnly={mode === 'join'} error={!!errors.email} {...register('email')} />
          </Field>
          <Field error={errors.password?.message}>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="new-password" error={!!errors.password} aria-describedby="password-requirements" {...register('password')} />
            <p id="password-requirements" className="mt-2 text-sm text-[var(--ui-muted)]">{passwordRequirementsHelp}</p>
          </Field>
          <Field error={errors.confirmPassword?.message}>
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input id="confirmPassword" type="password" autoComplete="new-password" error={!!errors.confirmPassword} {...register('confirmPassword')} />
          </Field>
        </>}
      </fieldset>
      {registerMutation.error && <p role="alert" className="rounded-md bg-[var(--ui-danger-soft)] p-4 text-sm text-[var(--ui-danger)]">
        {apiErrorMessage(registerMutation.error, 'Registration failed. Please try again.')}
      </p>}
      <Button type="submit" className="w-full" isLoading={registerMutation.isPending} disabled={mode === 'join' && !validPreview}>
        {mode === 'create' ? 'Create organization' : 'Join organization'}
      </Button>
    </form>
  </AuthLayout>;
};
