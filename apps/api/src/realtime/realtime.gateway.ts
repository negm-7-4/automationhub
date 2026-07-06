import { Logger } from '@nestjs/common';
import {
  type OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import {
  SOCKET_EVENTS,
  type ExecutionStatusEvent,
  type WorkflowStatusEvent,
  type NotificationEvent,
} from '@automationhub/shared';
import { AppConfig } from '../config/app.config';
import { PrismaService } from '../prisma/prisma.service';

interface SocketData {
  userId: string;
  organizationId: string;
}

/**
 * Realtime fan-out for execution/workflow status. Sockets authenticate with the
 * access token + active organization in the handshake; membership is verified
 * server-side before the socket joins its org room.
 */
@WebSocketGateway({
  cors: { origin: true, credentials: true },
})
export class RealtimeGateway implements OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(socket: Socket): Promise<void> {
    try {
      const token = this.extractToken(socket);
      const organizationId = String(socket.handshake.auth?.organizationId ?? '');
      const payload = this.jwt.verify<{ sub: string }>(token, {
        secret: this.config.get('JWT_ACCESS_SECRET'),
      });

      const membership = await this.prisma.membership.findFirst({
        where: { userId: payload.sub, organizationId },
        select: { id: true },
      });
      if (!membership) throw new Error('Not a member of the organization');

      (socket.data as SocketData) = { userId: payload.sub, organizationId };
      await socket.join(this.orgRoom(organizationId));
    } catch (err) {
      this.logger.debug(`Rejected socket ${socket.id}: ${(err as Error).message}`);
      socket.disconnect(true);
    }
  }

  @SubscribeMessage('workflow.subscribe')
  onSubscribe(@ConnectedSocket() socket: Socket, @MessageBody() workflowId: string): void {
    if (typeof workflowId === 'string' && workflowId) {
      void socket.join(this.workflowRoom(workflowId));
    }
  }

  @SubscribeMessage('workflow.unsubscribe')
  onUnsubscribe(@ConnectedSocket() socket: Socket, @MessageBody() workflowId: string): void {
    if (typeof workflowId === 'string' && workflowId) {
      void socket.leave(this.workflowRoom(workflowId));
    }
  }

  emitExecutionStatus(organizationId: string, payload: ExecutionStatusEvent): void {
    this.server
      ?.to(this.orgRoom(organizationId))
      .to(this.workflowRoom(payload.workflowId))
      .emit(SOCKET_EVENTS.EXECUTION_STATUS, payload);
  }

  emitWorkflowStatus(organizationId: string, payload: WorkflowStatusEvent): void {
    this.server?.to(this.orgRoom(organizationId)).emit(SOCKET_EVENTS.WORKFLOW_STATUS, payload);
  }

  emitNotification(organizationId: string, payload: NotificationEvent): void {
    this.server?.to(this.orgRoom(organizationId)).emit(SOCKET_EVENTS.NOTIFICATION, payload);
  }

  private extractToken(socket: Socket): string {
    const auth = socket.handshake.auth?.token as string | undefined;
    const header = socket.handshake.headers.authorization;
    const token = auth ?? (header?.startsWith('Bearer ') ? header.slice(7) : undefined);
    if (!token) throw new Error('Missing access token');
    return token;
  }

  private orgRoom(organizationId: string): string {
    return `org:${organizationId}`;
  }

  private workflowRoom(workflowId: string): string {
    return `wf:${workflowId}`;
  }
}
