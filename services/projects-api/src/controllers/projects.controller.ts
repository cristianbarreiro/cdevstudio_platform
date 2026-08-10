import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/auth.js';
import { ProjectsService } from '../services/projects.service.js';

const createProjectSchema = z.object({
  name: z.string().min(2),
  description: z.string(),
  clientId: z.string(),
  budgetUsd: z.number().positive(),
  startDate: z.string(),
  estimatedEndDate: z.string(),
});

const updateProjectSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['draft', 'in_progress', 'review', 'completed', 'archived']).optional(),
  progressPercentage: z.number().min(0).max(100).optional(),
  budgetUsd: z.number().positive().optional(),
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
    try {
      const parsed = createProjectSchema.parse(req.body);
      const newProject = await ProjectsService.createProject(parsed);
      res.status(201).json({ project: newProject });
    } catch (error: any) {
      res.status(400).json({ title: 'Datos de proyecto inválidos', detail: error.message });
    }
  }

  static async updateProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const parsed = updateProjectSchema.parse(req.body);
      const updated = await ProjectsService.updateProject(id, parsed);
      res.status(200).json({ project: updated });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar proyecto', detail: error.message });
    }
  }

  static async deleteProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await ProjectsService.deleteProject(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(404).json({ title: 'Error al eliminar proyecto', detail: error.message });
    }
  }

  static async addDeliverable(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { title, description, fileUrl } = req.body;
      const deliverable = await ProjectsService.addDeliverable(id, { title, description, fileUrl });
      res.status(201).json({ deliverable });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al agregar entregable', detail: error.message });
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
}
