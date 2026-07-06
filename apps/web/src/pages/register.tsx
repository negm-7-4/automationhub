import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, type RegisterInput } from '@automationhub/shared';
import { AuthCard } from '@/components/layout/auth-card';
import { OAuthButtons } from '@/components/oauth-buttons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/sonner';
import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import { useRegister } from '@/hooks/use-auth';

export function RegisterPage() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const registerMut = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;

  const onSubmit = async (values: RegisterInput) => {
    try {
      await registerMut.mutateAsync(values);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to create account');
    }
  };

  return (
    <AuthCard
      title="Create your workspace"
      subtitle="Start automating in minutes."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <OAuthButtons />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" autoComplete="name" {...register('name')} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="organizationName">Workspace name (optional)</Label>
          <Input id="organizationName" {...register('organizationName')} />
        </div>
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
            autoComplete="new-password"
            {...register('password')}
          />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={registerMut.isPending}>
          {registerMut.isPending && <Spinner />}
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
