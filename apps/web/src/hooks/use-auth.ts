import { useMutation } from '@tanstack/react-query';
import type {
  AuthResultDto,
  LoginInput,
  MfaChallengeDto,
  MfaSetupDto,
  MfaVerifyInput,
  RegisterInput,
  UserDto,
  OrganizationDto,
} from '@automationhub/shared';
import { api, API_BASE } from '@/lib/api';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth.store';
import { disconnectSocket } from '@/lib/socket';

/** Restore a session from the httpOnly refresh cookie on app start. */
export async function bootstrapAuth(): Promise<void> {
  const store = useAuthStore.getState();
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, { method: 'POST', credentials: 'include' });
    if (!res.ok) {
      store.setUnauthenticated();
      return;
    }
    const { accessToken } = (await res.json()) as { accessToken: string };
    store.setAccessToken(accessToken);
    const profile = await api.get<{ user: UserDto; organizations: OrganizationDto[] }>('/auth/me');
    store.setProfile(profile);
  } catch {
    store.setUnauthenticated();
  }
}

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: LoginInput) =>
      api.post<AuthResultDto | MfaChallengeDto>('/auth/login', input, { skipOrg: true }),
    onSuccess: (data) => {
      if ('mfaRequired' in data) return; // second factor still pending
      setSession({
        accessToken: data.accessToken,
        user: data.user,
        organization: data.organization,
      });
    },
  });
}

export function useMfaVerify() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: MfaVerifyInput) =>
      api.post<AuthResultDto>('/auth/mfa/verify', input, { skipOrg: true }),
    onSuccess: (data) =>
      setSession({
        accessToken: data.accessToken,
        user: data.user,
        organization: data.organization,
      }),
  });
}

export function useRegister() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      api.post<AuthResultDto>('/auth/register', input, { skipOrg: true }),
    onSuccess: (data) =>
      setSession({
        accessToken: data.accessToken,
        user: data.user,
        organization: data.organization,
      }),
  });
}

export function useMfaSetup() {
  return useMutation({
    mutationFn: () => api.post<MfaSetupDto>('/auth/mfa/setup'),
  });
}

export function useMfaEnable() {
  const patchUser = useAuthStore((s) => s.patchUser);
  return useMutation({
    mutationFn: (code: string) => api.post<void>('/auth/mfa/enable', { code }),
    onSuccess: () => patchUser({ totpEnabled: true }),
  });
}

export function useMfaDisable() {
  const patchUser = useAuthStore((s) => s.patchUser);
  return useMutation({
    mutationFn: (code: string) => api.post<void>('/auth/mfa/disable', { code }),
    onSuccess: () => patchUser({ totpEnabled: false }),
  });
}

export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    onSettled: () => {
      disconnectSocket();
      clear();
      queryClient.clear();
    },
  });
}
