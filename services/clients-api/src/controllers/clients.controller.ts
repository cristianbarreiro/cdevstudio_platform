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
  static async listClients(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const clients = await ClientsService.getAllClients(req.user);
      res.status(200).json({ clients });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener clientes', detail: error.message });
    }
  }

  static async getClientById(req: AuthenticatedRequest, res: Response): Promise<void> {
    if (!req.user) {
      res.status(401).json({ title: 'No autenticado', status: 401 });
      return;
    }

    try {
      const { id } = req.params;
      const client = await ClientsService.getClientById(id, req.user);

      if (!client) {
        res.status(404).json({ title: 'Cliente no encontrado', status: 404 });
        return;
      }

      res.status(200).json({ client });
    } catch (error: any) {
      res.status(500).json({ title: 'Error al obtener cliente', detail: error.message });
    }
  }

  static async createClient(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const parsed = createClientSchema.parse(req.body);
      const newClient = await ClientsService.createClient(parsed);
      res.status(201).json({ client: newClient });
    } catch (error: any) {
      res.status(400).json({ title: 'Datos de cliente inválidos', detail: error.message });
    }
  }

  static async updateClient(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updated = await ClientsService.updateClient(id, req.body);
      res.status(200).json({ client: updated });
    } catch (error: any) {
      res.status(400).json({ title: 'Error al actualizar cliente', detail: error.message });
    }
  }

  static async deleteClient(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await ClientsService.deleteClient(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(404).json({ title: 'Error al eliminar cliente', detail: error.message });
    }
  }
}
