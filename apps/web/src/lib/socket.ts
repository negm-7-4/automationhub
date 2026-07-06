import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@automationhub/shared';
import { useAuthStore } from '@/stores/auth.store';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:4000';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;

/** Lazily create (or reconnect) the authenticated socket for the active org. */
export function getSocket(): AppSocket | null {
  const { accessToken, activeOrgId } = useAuthStore.getState();
  if (!accessToken || !activeOrgId) return null;

  if (socket && socket.connected) return socket;

  socket?.disconnect();
  socket = io(SOCKET_URL, {
    transports: ['websocket'],
    auth: { token: accessToken, organizationId: activeOrgId },
    autoConnect: true,
  });
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}
