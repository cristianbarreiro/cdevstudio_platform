import { Router } from 'express';
import { ProjectsController } from '../controllers/projects.controller.js';
import { authenticateJWT } from '../middlewares/auth.js';

export const projectsRouter = Router();

// Todas las rutas requieren JWT
projectsRouter.use(authenticateJWT);

projectsRouter.get('/', ProjectsController.listProjects);
projectsRouter.get('/dashboard/kpis', ProjectsController.getDashboardKPIs);
projectsRouter.get('/:id', ProjectsController.getProjectById);
projectsRouter.post('/', ProjectsController.createProject);
projectsRouter.put('/:id', ProjectsController.updateProject);
projectsRouter.delete('/:id', ProjectsController.deleteProject);
projectsRouter.post('/:id/deliverables', ProjectsController.addDeliverable);
