import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middlewares/auth.js';
import { ClientsService } from '../services/clients.service.js';

const createClientSchema = z.object({
  companyName: z.string().min(2),
  industry: z.string(),
  taxId: z.string(),
  contactPerson: z.object({
    name: z.string(),
    email: z.string().email(),
    phone: z.string(),
    role: z.string(),
  }),
});

export class ClientsController {
  static listClients(req: AuthenticatedRequest, res: Response): void {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    const clients = ClientsService.getAllClients(req.user);
    res.status(200).json({ clients });
  }

  static getClientById(req: AuthenticatedRequest, res: Response): void {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    const { id } = req.params;
    const client = ClientsService.getClientById(id, req.user);

    if (!client) {
      res.status(404).json({ title: 'Cliente no encontrado', status: 404 });
      return;
    }

    res.status(200).json({ client });
  }

  static createClient(req: AuthenticatedRequest, res: Response): void {
    try {
      const parsed = createClientSchema.parse(req.body);
      const newClient = ClientsService.createClient(parsed);
      res.status(201).json({ client: newClient });
    } catch (error: any) {
      res.status(400).json({ title: 'Datos de cliente inválidos', detail: error.message });
    }
  }

  static updateClient(req: AuthenticatedRequest, res: Response): void {
    try {
      const { id } = req.params;
      const updated = ClientsService.updateClient(id, req.body);
      res.status(200).json({ client: updated });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar cliente', detail: error.message });
    }
  }

  static deleteClient(req: AuthenticatedRequest, res: Response): void {
    try {
      const { id } = req.params;
      ClientsService.deleteClient(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(404).json({ title: 'Error al eliminar cliente', detail: error.message });
    }
  }
}
