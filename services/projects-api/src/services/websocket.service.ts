import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { UserPayload } from '../middlewares/auth.js';
import { ProjectsService } from './projects.service.js';

interface AuthenticatedSocket extends WebSocket {
  user?: UserPayload & { name?: string };
  isAlive?: boolean;
  activeConversationRooms?: Set<string>;
}

export class WebSocketService {
  private static wss: WebSocketServer | null = null;
  private static rooms = new Map<string, Set<AuthenticatedSocket>>();

  static init(server: Server): WebSocketServer {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', async (ws: AuthenticatedSocket, req) => {
      ws.isAlive = true;
      ws.activeConversationRooms = new Set<string>();

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      // 1. Extraer y verificar Token JWT de URL (?token=...) o Header
      try {
        const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
        const token = url.searchParams.get('token');

        if (!token) {
          ws.send(JSON.stringify({ type: 'error', message: 'Token JWT no proporcionado.' }));
          ws.close(4001, 'No autenticado');
          return;
        }

        const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
        ws.user = decoded;

        ws.send(JSON.stringify({
          type: 'authenticated',
          user: { id: decoded.id, email: decoded.email, role: decoded.role }
        }));
      } catch (err: any) {
        ws.send(JSON.stringify({ type: 'error', message: 'Token JWT inválido o expirado.' }));
        ws.close(4003, 'Token inválido');
        return;
      }

      // 2. Manejo de Mensajes entrantes del cliente
      ws.on('message', async (data: string) => {
        try {
          const parsed = JSON.parse(data.toString());
          await this.handleClientMessage(ws, parsed);
        } catch (err: any) {
          ws.send(JSON.stringify({ type: 'error', message: err.message || 'Error procesando mensaje.' }));
        }
      });

      // 3. Desconexión y limpieza de salas
      ws.on('close', () => {
        if (ws.activeConversationRooms) {
          for (const convId of ws.activeConversationRooms) {
            this.leaveRoom(convId, ws);
          }
        }
      });
    });

    // Heartbeat cada 30 segundos
    const interval = setInterval(() => {
      if (!this.wss) return;
      this.wss.clients.forEach((wsClient) => {
        const socket = wsClient as AuthenticatedSocket;
        if (!socket.isAlive) {
          return socket.terminate();
        }
        socket.isAlive = false;
        socket.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(interval);
    });

    console.log('⚡ [WEBSOCKET] Servidor WebSocket inicializado en /ws');
    return this.wss;
  }

  private static async handleClientMessage(ws: AuthenticatedSocket, data: any) {
    if (!ws.user) {
      ws.send(JSON.stringify({ type: 'error', message: 'No autenticado.' }));
      return;
    }

    switch (data.type) {
      case 'join_conversation': {
        const { conversationId } = data;
        if (!conversationId) return;

        const hasAccess = await ProjectsService.canUserAccessConversation(ws.user, conversationId);
        if (!hasAccess) {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'No tienes autorización para unirte a esta conversación.',
            conversationId,
          }));
          return;
        }

        this.joinRoom(conversationId, ws);
        ws.send(JSON.stringify({ type: 'joined_conversation', conversationId }));
        break;
      }

      case 'leave_conversation': {
        const { conversationId } = data;
        if (conversationId) {
          this.leaveRoom(conversationId, ws);
          ws.send(JSON.stringify({ type: 'left_conversation', conversationId }));
        }
        break;
      }

      case 'send_message': {
        const { conversationId, content } = data;
        if (!conversationId || !content || !content.trim()) {
          ws.send(JSON.stringify({ type: 'error', message: 'Contenido de mensaje inválido.' }));
          return;
        }

        const message = await ProjectsService.createMessage(conversationId, content.trim(), ws.user);
        this.broadcastToConversation(conversationId, {
          type: 'new_message',
          conversationId,
          message,
        });
        break;
      }

      case 'typing': {
        const { conversationId, isTyping } = data;
        if (!conversationId) return;

        this.broadcastToConversation(
          conversationId,
          {
            type: 'user_typing',
            conversationId,
            user: {
              id: ws.user.id,
              email: ws.user.email,
              role: ws.user.role,
            },
            isTyping: !!isTyping,
          },
          ws // omitir remitente
        );
        break;
      }

      default:
        break;
    }
  }

  private static joinRoom(conversationId: string, ws: AuthenticatedSocket) {
    if (!this.rooms.has(conversationId)) {
      this.rooms.set(conversationId, new Set());
    }
    this.rooms.get(conversationId)!.add(ws);
    ws.activeConversationRooms?.add(conversationId);
  }

  private static leaveRoom(conversationId: string, ws: AuthenticatedSocket) {
    const room = this.rooms.get(conversationId);
    if (room) {
      room.delete(ws);
      if (room.size === 0) {
        this.rooms.delete(conversationId);
      }
    }
    ws.activeConversationRooms?.delete(conversationId);
  }

  /**
   * Emite un evento a todos los clientes conectados a una conversación
   */
  static broadcastToConversation(conversationId: string, payload: any, senderSocketToExclude?: WebSocket) {
    const room = this.rooms.get(conversationId);
    if (!room || room.size === 0) return;

    const messageString = JSON.stringify(payload);
    for (const client of room) {
      if (client !== senderSocketToExclude && client.readyState === WebSocket.OPEN) {
        client.send(messageString);
      }
    }
  }
}
