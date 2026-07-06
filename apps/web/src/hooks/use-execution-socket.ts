import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SOCKET_EVENTS, type ExecutionStatusEvent } from '@automationhub/shared';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Subscribe to realtime execution status updates. When events arrive we
 * invalidate execution + dashboard queries so the UI reflects live progress.
 * Optionally scopes to a single workflow room.
 */
export function useExecutionSocket(
  workflowId?: string,
  onEvent?: (e: ExecutionStatusEvent) => void,
) {
  const qc = useQueryClient();
  const orgId = useAuthStore((s) => s.activeOrgId);
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (!orgId || !token) return;
    const socket = getSocket();
    if (!socket) return;

    if (workflowId) socket.emit('workflow.subscribe', workflowId);

    const handler = (event: ExecutionStatusEvent) => {
      onEvent?.(event);
      void qc.invalidateQueries({ queryKey: ['executions', orgId] });
      void qc.invalidateQueries({ queryKey: ['dashboard', 'stats', orgId] });
    };
    socket.on(SOCKET_EVENTS.EXECUTION_STATUS, handler);

    return () => {
      socket.off(SOCKET_EVENTS.EXECUTION_STATUS, handler);
      if (workflowId) socket.emit('workflow.unsubscribe', workflowId);
    };
  }, [orgId, token, workflowId, qc, onEvent]);
}
