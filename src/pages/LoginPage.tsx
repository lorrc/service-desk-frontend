import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AuthLayout } from '@/layouts';
import { Button, Input, Field, Label } from '@/components/ui';
import { useLogin } from '@/hooks';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginPage = () => {
  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  return (
    <AuthLayout
      title="Sign in to your account"
      subtitle={
        <>
          Or{' '}
          <Link to="/register" className="text-[var(--ui-primary)] hover:text-[var(--ui-primary-strong)]">
            create or join an organization
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Field error={errors.email?.message}>
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            error={!!errors.email}
            {...register('email')}
          />
        </Field>

        <Field error={errors.password?.message}>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            error={!!errors.password}
            {...register('password')}
          />
        </Field>

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              className="h-4 w-4 rounded border-[var(--ui-border)] bg-[var(--ui-surface)] accent-[var(--ui-primary)] focus:ring-2 focus:ring-[var(--ui-ring)]"
            />
            <label htmlFor="remember-me" className="ml-2 block text-sm text-[var(--ui-text)]">
              Remember me
            </label>
          </div>

          <div className="text-sm">
            <Link to="/forgot-password" className="text-[var(--ui-primary)] hover:text-[var(--ui-primary-strong)]">
              Forgot your password?
            </Link>
          </div>
        </div>

        {loginMutation.error && (
          <div className="rounded-md bg-[var(--ui-danger-soft)] p-4 ring-1 ring-[var(--ui-danger)] ring-opacity-30">
            <p className="text-sm text-[var(--ui-danger)]">
              Invalid email or password. Please try again.
            </p>
          </div>
        )}

        <Button
          type="submit"
          className="w-full"
          isLoading={loginMutation.isPending}
        >
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
};
