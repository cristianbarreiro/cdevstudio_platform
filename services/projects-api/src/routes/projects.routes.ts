import { Router } from 'express';
import { ProjectsController } from '../controllers/projects.controller.js';
import { authenticateJWT } from '../middlewares/auth.js';

export const projectsRouter = Router();

// Todas las rutas requieren JWT
projectsRouter.use(authenticateJWT);

// Sub-rutas específicas y KPIs (antes de /:id)
projectsRouter.get('/', ProjectsController.listProjects);
projectsRouter.post('/', ProjectsController.createProject);

projectsRouter.get('/dashboard/kpis', ProjectsController.getDashboardKPIs);
projectsRouter.get('/portfolio/analytics', ProjectsController.getPortfolioAnalytics);
projectsRouter.get('/live-updates', ProjectsController.getLiveUpdates);

// Entregables
projectsRouter.get('/deliverables', ProjectsController.getClientDeliverables);
projectsRouter.post('/:id/deliverables', ProjectsController.addDeliverable);

// Solicitudes de proyecto
projectsRouter.get('/requests', ProjectsController.listRequests);
projectsRouter.post('/requests', ProjectsController.createRequest);

// Chat / Mensajería
projectsRouter.get('/chat/messages', ProjectsController.listChatMessages);
projectsRouter.post('/chat/messages', ProjectsController.sendChatMessage);

// Notificaciones
projectsRouter.get('/notifications', ProjectsController.listNotifications);
projectsRouter.put('/notifications/read-all', ProjectsController.markAllNotificationsRead);
projectsRouter.put('/notifications/:id/read', ProjectsController.markNotificationRead);

// CRUD de proyectos por ID
projectsRouter.get('/:id', ProjectsController.getProjectById);
projectsRouter.put('/:id', ProjectsController.updateProject);
projectsRouter.delete('/:id', ProjectsController.deleteProject);
