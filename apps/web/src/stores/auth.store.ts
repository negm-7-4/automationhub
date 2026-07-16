import { create } from 'zustand';
import type { OrganizationDto, UserDto } from '@automationhub/shared';

const ACTIVE_ORG_KEY = 'ah.activeOrgId';

type AuthStatus = 'idle' | 'authenticated' | 'unauthenticated';

interface AuthState {
  accessToken: string | null;
  user: UserDto | null;
  organizations: OrganizationDto[];
  activeOrgId: string | null;
  status: AuthStatus;

  /** After login/register: token + the org that was created/selected. */
  setSession: (data: {
    accessToken: string;
    user: UserDto;
    organization?: OrganizationDto;
  }) => void;
  /** After bootstrapping from /auth/me. */
  setProfile: (data: { user: UserDto; organizations: OrganizationDto[] }) => void;
  setAccessToken: (token: string | null) => void;
  /** Merge fields into the current user (e.g. after toggling MFA). */
  patchUser: (patch: Partial<UserDto>) => void;
  setActiveOrg: (id: string) => void;
  setUnauthenticated: () => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  organizations: [],
  activeOrgId: localStorage.getItem(ACTIVE_ORG_KEY),
  status: 'idle',

  setSession: ({ accessToken, user, organization }) => {
    const organizations = organization ? [organization] : get().organizations;
    const activeOrgId = organization?.id ?? get().activeOrgId;
    if (activeOrgId) localStorage.setItem(ACTIVE_ORG_KEY, activeOrgId);
    set({ accessToken, user, organizations, activeOrgId, status: 'authenticated' });
  },

  setProfile: ({ user, organizations }) => {
    const stored = get().activeOrgId;
    const activeOrgId =
      stored && organizations.some((o) => o.id === stored)
        ? stored
        : (organizations[0]?.id ?? null);
    if (activeOrgId) localStorage.setItem(ACTIVE_ORG_KEY, activeOrgId);
    set({ user, organizations, activeOrgId, status: 'authenticated' });
  },

  setAccessToken: (accessToken) => set({ accessToken }),

  patchUser: (patch) => {
    const user = get().user;
    if (user) set({ user: { ...user, ...patch } });
  },

  setActiveOrg: (id) => {
    localStorage.setItem(ACTIVE_ORG_KEY, id);
    set({ activeOrgId: id });
  },

  setUnauthenticated: () => set({ status: 'unauthenticated', accessToken: null, user: null }),

  clear: () => {
    localStorage.removeItem(ACTIVE_ORG_KEY);
    set({
      accessToken: null,
      user: null,
      organizations: [],
      activeOrgId: null,
      status: 'unauthenticated',
    });
  },
}));

export function activeOrganization(): OrganizationDto | null {
  const { organizations, activeOrgId } = useAuthStore.getState();
  return organizations.find((o) => o.id === activeOrgId) ?? organizations[0] ?? null;
}
