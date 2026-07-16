import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@automationhub/shared';
import { AuthCard } from '@/components/layout/auth-card';
import { OAuthButtons } from '@/components/oauth-buttons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { useLogin, useMfaVerify } from '@/hooks/use-auth';

export function LoginPage() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const login = useLogin();
  const mfaVerify = useMfaVerify();
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;

  const onSubmit = async (values: LoginInput) => {
    try {
      const result = await login.mutateAsync(values);
      if ('mfaRequired' in result) {
        setMfaToken(result.mfaToken);
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to sign in');
    }
  };

  const onVerifyCode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!mfaToken) return;
    try {
      await mfaVerify.mutateAsync({ mfaToken, code });
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Invalid code');
    }
  };

  if (mfaToken) {
    return (
      <AuthCard
        title="Two-factor authentication"
        subtitle="Enter the 6-digit code from your authenticator app."
        footer={null}
      >
        <form onSubmit={onVerifyCode} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mfa-code">Authentication code</Label>
            <Input
              id="mfa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              autoFocus
            />
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={mfaVerify.isPending || code.length !== 6}
          >
            {mfaVerify.isPending && <Spinner />}
            Verify
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => {
              setMfaToken(null);
              setCode('');
            }}
          >
            Back to sign in
          </Button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to your AutomationHub workspace."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-primary hover:underline">
            Create one
          </Link>
        </>
      }
    >
      <OAuthButtons />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...register('email')} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
          />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={login.isPending}>
          {login.isPending && <Spinner />}
          Sign in
        </Button>
      </form>
      <p className="mt-4 rounded-md bg-muted/60 p-2 text-center text-xs text-muted-foreground">
        Demo — <span className="font-medium">demo@automationhub.ai</span> / Demo1234!
      </p>
    </AuthCard>
  );
}
