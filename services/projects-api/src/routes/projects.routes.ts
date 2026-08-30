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

// ── Client Portal Workspace & Collaboration ─────────────────────────────────
projectsRouter.get('/portal/workspace', ProjectsController.getPortalWorkspace);
projectsRouter.get('/portal/meetings', ProjectsController.listPortalMeetings);
projectsRouter.post('/portal/meetings', ProjectsController.requestPortalMeeting);
projectsRouter.put('/portal/meetings/:id', ProjectsController.updatePortalMeetingStatus);

projectsRouter.get('/portal/quotes', ProjectsController.listPortalQuotes);
projectsRouter.post('/portal/quotes/:id/review', ProjectsController.reviewPortalQuote);

projectsRouter.get('/portal/invoices', ProjectsController.listPortalInvoices);

// Solicitudes de proyecto
projectsRouter.get('/requests', ProjectsController.listRequests);
projectsRouter.post('/requests', ProjectsController.createRequest);


// ── Conversaciones del Proyecto & Mensajería Real ───────────────────────────
projectsRouter.get('/admin/conversations', ProjectsController.listAdminConversations);
projectsRouter.get('/admin/conversations/unread-count', ProjectsController.getAdminUnreadCount);
projectsRouter.post('/conversations/:id/read', ProjectsController.markConversationRead);

projectsRouter.get('/conversations/:id/messages', ProjectsController.listConversationMessages);
projectsRouter.post('/conversations/:id/messages', ProjectsController.sendConversationMessage);
projectsRouter.get('/conversations/:id/participants', ProjectsController.listConversationParticipants);
projectsRouter.get('/conversations/:id/eligible-participants', ProjectsController.listEligibleParticipants);
projectsRouter.post('/conversations/:id/participants', ProjectsController.addConversationParticipant);
projectsRouter.delete('/conversations/:id/participants/:participantId', ProjectsController.removeConversationParticipant);

// Conversación por proyecto (GET /api/v1/projects/:projectId/conversation)
projectsRouter.get('/:projectId/conversation', ProjectsController.getProjectConversation);

// Legacy Chat (compatibilidad)
projectsRouter.get('/chat/messages', ProjectsController.listChatMessages);
projectsRouter.post('/chat/messages', ProjectsController.sendChatMessage);

// Notificaciones
projectsRouter.get('/notifications', ProjectsController.listNotifications);
projectsRouter.put('/notifications/read-all', ProjectsController.markAllNotificationsRead);
projectsRouter.put('/notifications/:id/read', ProjectsController.markNotificationRead);

// CRUD de proyectos por ID & PROJECT HUB
projectsRouter.get('/:id/hub', ProjectsController.getProjectHub);
projectsRouter.get('/:id/requirements', ProjectsController.listRequirements);
projectsRouter.post('/:id/requirements', ProjectsController.createRequirement);
projectsRouter.put('/:id/requirements/:reqId', ProjectsController.updateRequirement);

projectsRouter.get('/:id/sprints', ProjectsController.listSprints);
projectsRouter.get('/:id/tasks', ProjectsController.listTasks);
projectsRouter.put('/:id/tasks/:taskId', ProjectsController.updateTask);

projectsRouter.post('/deliverables/:delivId/review', ProjectsController.reviewDeliverable);

projectsRouter.get('/:id/files', ProjectsController.listFiles);
projectsRouter.post('/:id/files', ProjectsController.addFile);

projectsRouter.get('/:id/activities', ProjectsController.listActivities);
projectsRouter.get('/:id/deployments', ProjectsController.listDeployments);

projectsRouter.get('/:id', ProjectsController.getProjectById);
projectsRouter.put('/:id', ProjectsController.updateProject);
projectsRouter.delete('/:id', ProjectsController.deleteProject);
