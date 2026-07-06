import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { OrganizationDto, UserDto } from '@automationhub/shared';
import { FullPageSpinner } from '@/components/ui/spinner';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export function OAuthCallbackPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  useEffect(() => {
    const token = params.get('access_token');
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    const store = useAuthStore.getState();
    store.setAccessToken(token);
    api
      .get<{ user: UserDto; organizations: OrganizationDto[] }>('/auth/me')
      .then((profile) => {
        store.setProfile(profile);
        navigate('/dashboard', { replace: true });
      })
      .catch(() => navigate('/login', { replace: true }));
  }, [navigate, params]);

  return <FullPageSpinner />;
}
