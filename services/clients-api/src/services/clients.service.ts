import { Client } from '../models/client.model.js';
import { UserPayload } from '../middlewares/auth.js';
import { query } from '../../../../database/connection.js';

/**
 * Servicio de clientes conectado a PostgreSQL.
 * Opera sobre el esquema `clients` de la BD `cdevstudio`.
 */
export class ClientsService {
  /**
   * Obtiene todos los clientes. Si el usuario es 'client', solo ve su propia empresa.
   */
  static async getAllClients(user: UserPayload): Promise<Client[]> {
    let result;

    if (user.role === 'client') {
      result = await query(
        'SELECT * FROM clients.companies WHERE id = $1 ORDER BY created_at DESC',
        [user.clientId]
      );
    } else {
      result = await query(
        'SELECT * FROM clients.companies ORDER BY created_at DESC'
      );
    }

    return result.rows.map(ClientsService.mapRowToClient);
  }

  /**
   * Obtiene un cliente por ID. Si el usuario es 'client', solo puede ver su propia empresa.
   */
  static async getClientById(id: string, user: UserPayload): Promise<Client | null> {
    if (user.role === 'client' && user.clientId !== id) {
      return null;
    }

    const result = await query(
      'SELECT * FROM clients.companies WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) return null;
    return ClientsService.mapRowToClient(result.rows[0]);
  }

  /**
   * Crea un nuevo cliente (empresa).
   */
  static async createClient(data: {
    companyName: string;
    industry: string;
    taxId: string;
    contactPerson: { name: string; email: string; phone: string; role: string };
  }): Promise<Client> {
    const result = await query(
      `INSERT INTO clients.companies (company_name, industry, tax_id, contact_person, status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING *`,
      [
        data.companyName,
        data.industry,
        data.taxId,
        JSON.stringify(data.contactPerson),
      ]
    );

    return ClientsService.mapRowToClient(result.rows[0]);
  }

  /**
   * Actualiza un cliente existente.
   */
  static async updateClient(id: string, updates: Partial<Client>): Promise<Client> {
    // Construir dinámicamente los campos a actualizar
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (updates.companyName !== undefined) {
      setClauses.push(`company_name = $${paramIndex++}`);
      values.push(updates.companyName);
    }
    if (updates.industry !== undefined) {
      setClauses.push(`industry = $${paramIndex++}`);
      values.push(updates.industry);
    }
    if (updates.taxId !== undefined) {
      setClauses.push(`tax_id = $${paramIndex++}`);
      values.push(updates.taxId);
    }
    if (updates.contactPerson !== undefined) {
      setClauses.push(`contact_person = $${paramIndex++}`);
      values.push(JSON.stringify(updates.contactPerson));
    }
    if (updates.status !== undefined) {
      setClauses.push(`status = $${paramIndex++}`);
      values.push(updates.status);
    }
    if (updates.totalProjectsCount !== undefined) {
      setClauses.push(`total_projects_count = $${paramIndex++}`);
      values.push(updates.totalProjectsCount);
    }
    if (updates.activeProjectsCount !== undefined) {
      setClauses.push(`active_projects_count = $${paramIndex++}`);
      values.push(updates.activeProjectsCount);
    }
    if (updates.totalSpentUsd !== undefined) {
      setClauses.push(`total_spent_usd = $${paramIndex++}`);
      values.push(updates.totalSpentUsd);
    }

    if (setClauses.length === 0) {
      throw new Error('No se proporcionaron campos para actualizar.');
    }

    // Siempre actualizar updated_at
    setClauses.push(`updated_at = NOW()`);
    values.push(id);

    const result = await query(
      `UPDATE clients.companies SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error('Cliente no encontrado.');
    }

    return ClientsService.mapRowToClient(result.rows[0]);
  }

  /**
   * Elimina un cliente por ID.
   */
  static async deleteClient(id: string): Promise<void> {
    const result = await query(
      'DELETE FROM clients.companies WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      throw new Error('Cliente no encontrado.');
    }
  }

  /**
   * Mapea una fila de la BD al modelo Client de la aplicación.
   */
  private static mapRowToClient(row: Record<string, unknown>): Client {
    return {
      id: row.id as string,
      companyName: row.company_name as string,
      industry: row.industry as string,
      taxId: row.tax_id as string,
      contactPerson: typeof row.contact_person === 'string'
        ? JSON.parse(row.contact_person)
        : row.contact_person as { name: string; email: string; phone: string; role: string },
      status: row.status as 'active' | 'lead' | 'inactive',
      totalProjectsCount: row.total_projects_count as number,
      activeProjectsCount: row.active_projects_count as number,
      totalSpentUsd: Number(row.total_spent_usd),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }
}
