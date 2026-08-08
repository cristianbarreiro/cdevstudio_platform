import { Router } from 'express';
import { ClientsController } from '../controllers/clients.controller.js';
import { authenticateJWT, requireAdminOrDev } from '../middlewares/auth.js';

export const clientsRouter = Router();

clientsRouter.use(authenticateJWT);

clientsRouter.get('/', ClientsController.listClients);
clientsRouter.get('/:id', ClientsController.getClientById);

// Rutas estrictamente administrativas
clientsRouter.post('/', requireAdminOrDev, ClientsController.createClient);
clientsRouter.put('/:id', requireAdminOrDev, ClientsController.updateClient);
clientsRouter.delete('/:id', requireAdminOrDev, ClientsController.deleteClient);
