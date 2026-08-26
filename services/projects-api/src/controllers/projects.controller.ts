import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/auth.js';
import { ProjectsService } from '../services/projects.service.js';
import { WebSocketService } from '../services/websocket.service.js';

const createProjectSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(''),
  clientId: z.string().optional(),
  budgetUsd: z.number().positive(),
  startDate: z.string().optional().default(''),
  estimatedEndDate: z.string().optional().default(''),
  members: z
    .array(
      z.object({
        name: z.string(),
        role: z.string().optional().default('Developer'),
        avatar: z.string().optional(),
        isOnline: z.boolean().optional(),
      })
    )
    .optional(),
});

const updateProjectSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'in_progress', 'review', 'completed', 'archived']).optional(),
  progressPercentage: z.number().min(0).max(100).optional(),
  budgetUsd: z.number().positive().optional(),
});

const createRequestSchema = z.object({
  projectName: z.string().min(1),
  challenge: z.string().optional().default(''),
  category: z.string().optional().default('web'),
  budgetRange: z.number().optional().default(50),
  estimatedTimeline: z.string().optional().default('1-3 Months'),
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
});

const createConvMessageSchema = z.object({
  content: z.string().min(1).max(5000),
});

const addParticipantSchema = z.object({
  userId: z.string().uuid(),
});

const createMessageSchema = z.object({
  messageText: z.string().min(1),
  senderName: z.string().optional(),
  senderRole: z.string().optional(),
  senderAvatar: z.string().optional(),
});

export class ProjectsController {
  // ── Proyectos ───────────────────────────────────────────────────────────────

  static async listProjects(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const projects = await ProjectsService.getProjectsForUser(req.user);
      res.status(200).json({ projects });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al listar proyectos', detail: error.message });
    }
  }

  static async getProjectById(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const project = await ProjectsService.getProjectById(id, req.user);

      if (!project) {
        res.status(404).json({ title: 'Proyecto no encontrado', status: 404 });
        return;
      }

      res.status(200).json({ project });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener proyecto', detail: error.message });
    }
  }

  static async createProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const parsed = createProjectSchema.parse(req.body);
      const project = await ProjectsService.createProject(parsed, req.user);
      res.status(201).json({ project });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al crear proyecto', detail: error.message });
    }
  }

  static async updateProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const parsed = updateProjectSchema.parse(req.body);
      const updated = await ProjectsService.updateProject(id, parsed, req.user);

      if (!updated) {
        res.status(404).json({ title: 'Proyecto no encontrado', status: 404 });
        return;
      }

      res.status(200).json({ project: updated });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar proyecto', detail: error.message });
    }
  }

  static async deleteProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const deleted = await ProjectsService.deleteProject(id, req.user);

      if (!deleted) {
        res.status(404).json({ title: 'Proyecto no encontrado', status: 404 });
        return;
      }

      res.status(200).json({ message: 'Proyecto eliminado con éxito' });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al eliminar proyecto', detail: error.message });
    }
  }

  // ── KPIs y Analytics ────────────────────────────────────────────────────────

  static async getDashboardKPIs(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const kpis = await ProjectsService.getDashboardKPIs(req.user);
      res.status(200).json(kpis);
    } catch (error: any) {
      res.status(500).json({ title: 'Error al calcular KPIs', detail: error.message });
    }
  }

  static async getPortfolioAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const analytics = await ProjectsService.getPortfolioAnalytics(req.user);
      res.status(200).json(analytics);
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener analíticas', detail: error.message });
    }
  }

  // ── Entregables ─────────────────────────────────────────────────────────────

  static async getClientDeliverables(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const deliverables = await ProjectsService.getClientDeliverables(req.user);
      res.status(200).json({ deliverables });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al listar entregables', detail: error.message });
    }
  }

  static async addDeliverable(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const { title, description, fileUrl } = req.body;
      const deliverable = await ProjectsService.addDeliverable(id, title, description, fileUrl);
      res.status(201).json({ deliverable });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al adjuntar entregable', detail: error.message });
    }
  }

  // ── Solicitudes de Proyecto ─────────────────────────────────────────────────

  static async listRequests(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const requests = await ProjectsService.getProjectRequests(req.user);
      res.status(200).json({ requests });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al listar solicitudes', detail: error.message });
    }
  }

  static async createRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const parsed = createRequestSchema.parse(req.body);
      const request = await ProjectsService.createProjectRequest(parsed, req.user);
      res.status(201).json({ request });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al crear solicitud', detail: error.message });
    }
  }

  // ── Conversaciones del Proyecto & Mensajería Real ───────────────────────────

  static async getProjectConversation(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { projectId } = req.params;
      const conversation = await ProjectsService.getOrCreateProjectConversation(projectId, req.user);
      res.status(200).json({ conversation });
    } catch (error: any) {
      res.status(error.message?.includes('autorización') ? 403 : 400).json({
        title: 'Error de conversación',
        detail: error.message,
      });
    }
  }

  static async listConversationMessages(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const limit = parseInt(req.query.limit as string || '50', 10);
      const before = req.query.before as string | undefined;

      const result = await ProjectsService.getConversationMessages(id, req.user, limit, before);
      res.status(200).json(result);
    } catch (error: any) {
      res.status(error.message?.includes('autorización') ? 403 : 400).json({
        title: 'Error al consultar mensajes',
        detail: error.message,
      });
    }
  }

  static async sendConversationMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const parsed = createConvMessageSchema.parse(req.body);
      const message = await ProjectsService.createMessage(id, parsed.content, req.user);

      // Difundir en tiempo real a la sala WebSocket
      WebSocketService.broadcastToConversation(id, {
        type: 'new_message',
        conversationId: id,
        message,
      });

      res.status(201).json({ message });
    } catch (error: any) {
      res.status(error.message?.includes('autorización') ? 403 : 400).json({
        title: 'Error al enviar mensaje',
        detail: error.message,
      });
    }
  }

  static async listConversationParticipants(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const participants = await ProjectsService.getConversationParticipants(id, req.user);
      res.status(200).json({ participants });
    } catch (error: any) {
      res.status(error.message?.includes('autorización') ? 403 : 400).json({
        title: 'Error al listar participantes',
        detail: error.message,
      });
    }
  }

  static async listEligibleParticipants(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const eligible = await ProjectsService.getEligibleParticipants(id, req.user);
      res.status(200).json({ eligible });
    } catch (error: any) {
      res.status(error.message?.includes('autorización') ? 403 : 400).json({
        title: 'Error al listar participantes elegibles',
        detail: error.message,
      });
    }
  }

  static async addConversationParticipant(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const parsed = addParticipantSchema.parse(req.body);
      const participant = await ProjectsService.addConversationParticipant(id, parsed.userId, req.user);

      // Notificar a la sala WebSocket
      WebSocketService.broadcastToConversation(id, {
        type: 'participant_added',
        conversationId: id,
        participant,
      });

      res.status(201).json({ participant });
    } catch (error: any) {
      res.status(error.message?.includes('autorización') || error.message?.includes('empresa') ? 403 : 400).json({
        title: 'Error al agregar participante',
        detail: error.message,
      });
    }
  }

  static async removeConversationParticipant(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id, participantId } = req.params;
      await ProjectsService.removeConversationParticipant(id, participantId, req.user);

      // Notificar a la sala WebSocket
      WebSocketService.broadcastToConversation(id, {
        type: 'participant_removed',
        conversationId: id,
        participantId,
      });

      res.status(200).json({ success: true });
    } catch (error: any) {
      res.status(error.message?.includes('obligatorio') || error.message?.includes('autorización') ? 400 : 500).json({
        title: 'Error al remover participante',
        detail: error.message,
      });
    }
  }

  // ── Portal Administrativo de Mensajería ─────────────────────────────────────

  static async listAdminConversations(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ title: 'Acceso no autorizado', detail: 'Solo administradores pueden acceder al inbox global', status: 403 });
      return;
    }

    try {
      const search = req.query.search as string | undefined;
      const conversations = await ProjectsService.getAdminConversations(search);
      res.status(200).json({ conversations });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al listar conversaciones', detail: error.message });
    }
  }

  static async getAdminUnreadCount(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user || req.user.role !== 'admin') {
      res.status(403).json({ title: 'Acceso no autorizado', status: 403 });
      return;
    }

    try {
      const totalUnread = await ProjectsService.getAdminTotalUnreadCount();
      res.status(200).json({ totalUnread });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener mensajes no leídos', detail: error.message });
    }
  }

  static async markConversationRead(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      await ProjectsService.markConversationAsRead(id, req.user);
      res.status(200).json({ success: true });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al marcar conversación como leída', detail: error.message });
    }
  }

  // ── Legacy Chat compatibility ───────────────────────────────────────────────

  static async listChatMessages(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const messages = await ProjectsService.getChatMessages(req.user);
      res.status(200).json({ messages });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener mensajes', detail: error.message });
    }
  }

  static async sendChatMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const parsed = createMessageSchema.parse(req.body);
      const message = await ProjectsService.createChatMessage(parsed.messageText, req.user);
      res.status(201).json({ message });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al enviar mensaje', detail: error.message });
    }
  }

  // ── Notifications ───────────────────────────────────────────────────────────

  static async listNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const notifications = await ProjectsService.getNotifications(req.user);
      res.status(200).json({ notifications });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al listar notificaciones', detail: error.message });
    }
  }

  static async markNotificationRead(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      await ProjectsService.markNotificationRead(id, req.user);
      res.status(200).json({ success: true });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al marcar notificación', detail: error.message });
    }
  }

  static async markAllNotificationsRead(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      await ProjectsService.markAllNotificationsRead(req.user);
      res.status(200).json({ success: true });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al marcar todas las notificaciones', detail: error.message });
    }
  }

  // ── Live Updates ────────────────────────────────────────────────────────────

  static async getLiveUpdates(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const updates = await ProjectsService.getClientDeliverables(req.user);
      res.status(200).json({ updates });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener actualizaciones en vivo', detail: error.message });
    }
  }
}
