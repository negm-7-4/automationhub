import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  SOCKET_EVENTS,
  type NotificationEvent,
  type NotificationListDto,
} from '@automationhub/shared';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { toast } from '@/components/ui/sonner';
import { useAuthStore } from '@/stores/auth.store';

const key = (orgId: string | null) => ['notifications', orgId] as const;

export function useNotifications(unreadOnly = false) {
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useQuery({
    queryKey: [...key(orgId), unreadOnly],
    queryFn: () =>
      api.get<NotificationListDto>(`/notifications?page=1&pageSize=30&unreadOnly=${unreadOnly}`),
    enabled: Boolean(orgId),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(orgId) }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  return useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: key(orgId) }),
  });
}

/**
 * Global notification stream: shows a Sonner toast per live event and keeps
 * the notifications queries fresh. Mounted once in the app shell.
 */
export function useNotificationSocket() {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (!orgId || !token) return;
    const socket = getSocket();
    if (!socket) return;

    const handler = (event: NotificationEvent) => {
      const show =
        event.level === 'error'
          ? toast.error
          : event.level === 'warning'
            ? toast.warning
            : event.level === 'success'
              ? toast.success
              : toast.info;
      show(event.title, { description: event.message });
      void qc.invalidateQueries({ queryKey: key(orgId) });
    };
    socket.on(SOCKET_EVENTS.NOTIFICATION, handler);
    return () => {
      socket.off(SOCKET_EVENTS.NOTIFICATION, handler);
    };
  }, [orgId, token, qc]);
}
