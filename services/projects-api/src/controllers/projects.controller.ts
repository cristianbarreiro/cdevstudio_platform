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
  static listProjects(req: AuthenticatedRequest, res: Response): void {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    const projects = ProjectsService.getProjectsForUser(req.user);
    res.status(200).json({ projects });
  }

  static getProjectById(req: AuthenticatedRequest, res: Response): void {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    const { id } = req.params;
    const project = ProjectsService.getProjectById(id, req.user);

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
  }

  static createProject(req: AuthenticatedRequest, res: Response): void {
    try {
      const parsed = createProjectSchema.parse(req.body);
      const newProject = ProjectsService.createProject(parsed);
      res.status(201).json({ project: newProject });
    } catch (error: any) {
      res.status(400).json({ title: 'Datos de proyecto inválidos', detail: error.message });
    }
  }

  static updateProject(req: AuthenticatedRequest, res: Response): void {
    try {
      const { id } = req.params;
      const parsed = updateProjectSchema.parse(req.body);
      const updated = ProjectsService.updateProject(id, parsed);
      res.status(200).json({ project: updated });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar proyecto', detail: error.message });
    }
  }

  static deleteProject(req: AuthenticatedRequest, res: Response): void {
    try {
      const { id } = req.params;
      ProjectsService.deleteProject(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(404).json({ title: 'Error al eliminar proyecto', detail: error.message });
    }
  }

  static addDeliverable(req: AuthenticatedRequest, res: Response): void {
    try {
      const { id } = req.params;
      const { title, description, fileUrl } = req.body;
      const deliverable = ProjectsService.addDeliverable(id, { title, description, fileUrl });
      res.status(201).json({ deliverable });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al agregar entregable', detail: error.message });
    }
  }
}
