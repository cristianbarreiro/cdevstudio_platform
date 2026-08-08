import { Client } from '../models/client.model.js';
import { UserPayload } from '../middlewares/auth.js';

const initialClients: Client[] = [
  {
    id: 'cli_acme_01',
    companyName: 'Acme Corporation',
    industry: 'Tecnología & Servicios',
    taxId: 'US-92837419-A',
    contactPerson: {
      name: 'John Acme',
      email: 'client@acme.com',
      phone: '+1-555-0192',
      role: 'VP of Technology',
    },
    status: 'active',
    totalProjectsCount: 2,
    activeProjectsCount: 1,
    totalSpentUsd: 43000,
    createdAt: '2026-01-15T10:00:00.000Z',
    updatedAt: '2026-08-01T12:00:00.000Z',
  },
  {
    id: 'cli_nexus_02',
    companyName: 'Nexus Global Ltd.',
    industry: 'E-Commerce',
    taxId: 'UK-44129841-B',
    contactPerson: {
      name: 'Sarah Connor',
      email: 'sarah@nexus.io',
      phone: '+44-20-7946-0912',
      role: 'Head of Product',
    },
    status: 'active',
    totalProjectsCount: 1,
    activeProjectsCount: 1,
    totalSpentUsd: 28000,
    createdAt: '2026-03-20T10:00:00.000Z',
    updatedAt: '2026-08-05T14:00:00.000Z',
  },
];

export class ClientsService {
  static getAllClients(user: UserPayload): Client[] {
    if (user.role === 'client') {
      return initialClients.filter((c) => c.id === user.clientId);
    }
    return initialClients;
  }

  static getClientById(id: string, user: UserPayload): Client | null {
    if (user.role === 'client' && user.clientId !== id) {
      return null;
    }
    return initialClients.find((c) => c.id === id) || null;
  }

  static createClient(data: {
    companyName: string;
    industry: string;
    taxId: string;
    contactPerson: { name: string; email: string; phone: string; role: string };
  }): Client {
    const newClient: Client = {
      id: `cli_${Math.random().toString(36).substring(2, 9)}`,
      companyName: data.companyName,
      industry: data.industry,
      taxId: data.taxId,
      contactPerson: data.contactPerson,
      status: 'active',
      totalProjectsCount: 0,
      activeProjectsCount: 0,
      totalSpentUsd: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    initialClients.push(newClient);
    return newClient;
  }

  static updateClient(id: string, updates: Partial<Client>): Client {
    const client = initialClients.find((c) => c.id === id);
    if (!client) {
      throw new Error('Cliente no encontrado.');
    }

    Object.assign(client, updates, { updatedAt: new Date().toISOString() });
    return client;
  }

  static deleteClient(id: string): void {
    const index = initialClients.findIndex((c) => c.id === id);
    if (index === -1) {
      throw new Error('Cliente no encontrado.');
    }
    initialClients.splice(index, 1);
  }
}
