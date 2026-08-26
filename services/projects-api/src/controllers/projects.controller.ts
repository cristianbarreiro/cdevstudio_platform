import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/auth.js';
import { ProjectsService } from '../services/projects.service.js';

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

const createMessageSchema = z.object({
  messageText: z.string().min(1),
  senderName: z.string().optional(),
  senderRole: z.string().optional(),
  senderAvatar: z.string().optional(),
});

const createDeliverableSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().default(''),
  fileUrl: z.string().optional(),
});

export class ProjectsController {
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
        res.status(404).json({
          type: 'https://api.cdevstudio.com/errors/not-found',
          title: 'Proyecto no encontrado',
          status: 404,
          detail: `No se encontró el proyecto con id '${id}' o no tiene acceso.`,
        });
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
      const newProject = await ProjectsService.createProject(parsed, req.user);
      res.status(201).json({ project: newProject });
    } catch (error: any) {
      res.status(400).json({ title: 'Datos de proyecto inválidos', detail: error.message });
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
      await ProjectsService.deleteProject(id, req.user);
      res.status(204).send();
    } catch (error: any) {
      res.status(404).json({ title: 'Error al eliminar proyecto', detail: error.message });
    }
  }

  static async addDeliverable(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const parsed = createDeliverableSchema.parse(req.body);
      const deliverable = await ProjectsService.addDeliverable(id, parsed, req.user);
      res.status(201).json({ deliverable });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al agregar entregable', detail: error.message });
    }
  }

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

  static async getDashboardKPIs(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const kpis = await ProjectsService.getDashboardKPIs(req.user);
      res.status(200).json(kpis);
    } catch (error: any) {
      res.status(500).json({ title: 'Error al calcular KPIs del dashboard', detail: error.message });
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
      res.status(500).json({ title: 'Error al obtener analítica de portafolio', detail: error.message });
    }
  }

  // ── Project Requests ────────────────────────────────────────────────────────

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
      res.status(400).json({ title: 'Error al registrar solicitud', detail: error.message });
    }
  }

  // ── Chat Messages ───────────────────────────────────────────────────────────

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
      const message = await ProjectsService.createChatMessage(
        parsed.messageText,
        req.user,
        parsed.senderName,
        parsed.senderRole,
        parsed.senderAvatar
      );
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
      await ProjectsService.markNotificationAsRead(id, req.user);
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
      await ProjectsService.markAllNotificationsAsRead(req.user);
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
      const updates = await ProjectsService.getLiveUpdates(req.user);
      res.status(200).json({ updates });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener actualizaciones en vivo', detail: error.message });
    }
  }
}
