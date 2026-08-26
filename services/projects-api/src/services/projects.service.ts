import {
  Project,
  ProjectStatus,
  Milestone,
  Deliverable,
  ProjectNote,
  ProjectMember,
  ProjectRequest,
  ChatMessage,
  ClientNotification,
} from '../models/project.model.js';
import { UserPayload } from '../middlewares/auth.js';
import { query } from '../../../../database/connection.js';

export class ProjectsService {
  private static async resolveClientId(user: UserPayload, fallbackName?: string): Promise<string> {
    if (user.clientId) return user.clientId;

    if (user.id) {
      const userRes = await query('SELECT client_id, email, name FROM auth.users WHERE id = $1', [user.id]);
      if (userRes.rows.length > 0 && userRes.rows[0].client_id) {
        return userRes.rows[0].client_id;
      }

      // Crear empresa si no tiene una asignada
      const companyName = fallbackName || (userRes.rows[0]?.name ? `${userRes.rows[0].name} Org` : 'Mi Empresa');
      const companyRes = await query(
        `INSERT INTO clients.companies (company_name, industry, tax_id, status)
         VALUES ($1, 'Software & Technology', $2, 'active')
         RETURNING id`,
        [companyName, `AUTO-${Date.now()}`]
      );
      const newClientId = companyRes.rows[0].id;
      await query('UPDATE auth.users SET client_id = $1 WHERE id = $2', [newClientId, user.id]);
      return newClientId;
    }

    return 'b0000000-0000-0000-0000-000000000001';
  }

  static async getProjectsForUser(user: UserPayload): Promise<Project[]> {
    let projectRows;
    if (user.role === 'client') {
      const clientId = await ProjectsService.resolveClientId(user);
      projectRows = await query(
        'SELECT * FROM projects.projects WHERE client_id = $1 ORDER BY created_at DESC',
        [clientId]
      );
    } else {
      projectRows = await query(
        'SELECT * FROM projects.projects ORDER BY created_at DESC'
      );
    }

    const projects: Project[] = [];
    for (const row of projectRows.rows) {
      projects.push(await ProjectsService.populateProject(row));
    }
    return projects;
  }

  static async getProjectById(id: string, user: UserPayload): Promise<Project | null> {
    const result = await query('SELECT * FROM projects.projects WHERE id = $1', [id]);
    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    if (user.role === 'client') {
      const clientId = await ProjectsService.resolveClientId(user);
      if (row.client_id !== clientId) {
        return null;
      }
    }

    return await ProjectsService.populateProject(row);
  }

  static async createProject(
    data: {
      name: string;
      description: string;
      clientId?: string;
      budgetUsd: number;
      startDate: string;
      estimatedEndDate: string;
      members?: Array<{ name: string; role: string; avatar?: string; isOnline?: boolean }>;
    },
    user: UserPayload
  ): Promise<Project> {
    const effectiveClientId = await ProjectsService.resolveClientId(user, data.name);

    const result = await query(
      `INSERT INTO projects.projects 
       (client_id, name, description, status, progress_percentage, budget_usd, start_date, estimated_end_date)
       VALUES ($1, $2, $3, 'draft', 0, $4, $5, $6)
       RETURNING *`,
      [
        effectiveClientId,
        data.name,
        data.description || '',
        data.budgetUsd || 10000,
        data.startDate ? new Date(data.startDate) : null,
        data.estimatedEndDate ? new Date(data.estimatedEndDate) : null,
      ]
    );

    const newProjectRow = result.rows[0];

    // Si se enviaron miembros iniciales, insertarlos
    if (data.members && Array.isArray(data.members) && data.members.length > 0) {
      for (const m of data.members) {
        await query(
          `INSERT INTO projects.project_members (project_id, name, role, avatar, is_online, active_tasks)
           VALUES ($1, $2, $3, $4, $5, 0)`,
          [newProjectRow.id, m.name, m.role || 'Developer', m.avatar || null, m.isOnline ?? true]
        );
      }
    }

    return await ProjectsService.populateProject(newProjectRow);
  }

  static async updateProject(
    id: string,
    updates: Partial<Pick<Project, 'name' | 'description' | 'status' | 'progressPercentage' | 'budgetUsd'>>,
    user: UserPayload
  ): Promise<Project> {
    const existing = await query('SELECT * FROM projects.projects WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      throw new Error('Proyecto no encontrado.');
    }
    if (user.role === 'client' && existing.rows[0].client_id !== user.clientId) {
      throw new Error('No autorizado para modificar este proyecto.');
    }

    const setClauses: string[] = [];
    const values: unknown[] = [];
    let paramIdx = 1;

    if (updates.name !== undefined) {
      setClauses.push(`name = $${paramIdx++}`);
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      setClauses.push(`description = $${paramIdx++}`);
      values.push(updates.description);
    }
    if (updates.status !== undefined) {
      setClauses.push(`status = $${paramIdx++}`);
      values.push(updates.status);
    }
    if (updates.progressPercentage !== undefined) {
      setClauses.push(`progress_percentage = $${paramIdx++}`);
      values.push(updates.progressPercentage);
    }
    if (updates.budgetUsd !== undefined) {
      setClauses.push(`budget_usd = $${paramIdx++}`);
      values.push(updates.budgetUsd);
    }

    if (setClauses.length === 0) {
      throw new Error('No se proporcionaron campos para actualizar.');
    }

    setClauses.push('updated_at = NOW()');
    values.push(id);

    const result = await query(
      `UPDATE projects.projects SET ${setClauses.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
      values
    );

    return await ProjectsService.populateProject(result.rows[0]);
  }

  static async deleteProject(id: string, user: UserPayload): Promise<void> {
    const existing = await query('SELECT * FROM projects.projects WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      throw new Error('Proyecto no encontrado.');
    }
    if (user.role === 'client' && existing.rows[0].client_id !== user.clientId) {
      throw new Error('No autorizado para eliminar este proyecto.');
    }

    await query('DELETE FROM projects.projects WHERE id = $1', [id]);
  }

  static async addDeliverable(
    projectId: string,
    deliverable: { title: string; description: string; fileUrl?: string },
    user: UserPayload
  ): Promise<Deliverable> {
    const projectRes = await query('SELECT id, client_id, name FROM projects.projects WHERE id = $1', [projectId]);
    if (projectRes.rows.length === 0) {
      throw new Error('Proyecto no encontrado.');
    }
    if (user.role === 'client' && projectRes.rows[0].client_id !== user.clientId) {
      throw new Error('No autorizado para agregar entregables a este proyecto.');
    }

    const result = await query(
      `INSERT INTO projects.deliverables (project_id, title, description, file_url, submitted_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [projectId, deliverable.title, deliverable.description || '', deliverable.fileUrl || null]
    );

    await query('UPDATE projects.projects SET updated_at = NOW() WHERE id = $1', [projectId]);

    const row = result.rows[0];
    return {
      id: row.id,
      projectId: row.project_id,
      projectName: projectRes.rows[0].name,
      title: row.title,
      description: row.description,
      fileUrl: row.file_url || undefined,
      submittedAt: String(row.submitted_at || row.created_at),
    };
  }

  static async getClientDeliverables(user: UserPayload): Promise<Deliverable[]> {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      clientWhere = 'WHERE p.client_id = $1';
      params.push(user.clientId);
    }

    const result = await query(
      `SELECT d.id, d.project_id, d.title, d.description, d.file_url, d.submitted_at, d.created_at, p.name as project_name
       FROM projects.deliverables d
       JOIN projects.projects p ON d.project_id = p.id
       ${clientWhere}
       ORDER BY d.created_at DESC`,
      params
    );

    return result.rows.map((row) => ({
      id: row.id,
      projectId: row.project_id,
      projectName: row.project_name,
      title: row.title,
      description: row.description,
      fileUrl: row.file_url || undefined,
      submittedAt: String(row.submitted_at || row.created_at),
    }));
  }

  private static async populateProject(row: any): Promise<Project> {
    const projectId = row.id;

    const [milestonesRes, deliverablesRes, notesRes, membersRes] = await Promise.all([
      query('SELECT * FROM projects.milestones WHERE project_id = $1 ORDER BY due_date ASC', [projectId]),
      query('SELECT * FROM projects.deliverables WHERE project_id = $1 ORDER BY created_at DESC', [projectId]),
      query('SELECT * FROM projects.project_notes WHERE project_id = $1 ORDER BY created_at DESC', [projectId]),
      query('SELECT * FROM projects.project_members WHERE project_id = $1 ORDER BY created_at ASC', [projectId]),
    ]);

    const milestones: Milestone[] = milestonesRes.rows.map((m) => ({
      id: m.id,
      title: m.title,
      dueDate: m.due_date ? String(m.due_date) : '',
      completed: Boolean(m.completed),
    }));

    const deliverables: Deliverable[] = deliverablesRes.rows.map((d) => ({
      id: d.id,
      projectId: d.project_id,
      title: d.title,
      description: d.description,
      fileUrl: d.file_url || undefined,
      submittedAt: String(d.submitted_at || d.created_at),
    }));

    const notes: ProjectNote[] = notesRes.rows.map((n) => ({
      id: n.id,
      author: n.author,
      content: n.content,
      createdAt: String(n.created_at),
    }));

    const members: ProjectMember[] = membersRes.rows.map((mb) => ({
      id: mb.id,
      projectId: mb.project_id,
      userId: mb.user_id || undefined,
      name: mb.name,
      role: mb.role,
      avatar: mb.avatar || undefined,
      isOnline: Boolean(mb.is_online),
      activeTasks: Number(mb.active_tasks || 0),
      createdAt: String(mb.created_at),
    }));

    return {
      id: row.id,
      clientId: row.client_id,
      name: row.name,
      description: row.description || '',
      status: row.status as ProjectStatus,
      progressPercentage: Number(row.progress_percentage),
      budgetUsd: Number(row.budget_usd),
      startDate: row.start_date ? String(row.start_date) : '',
      estimatedEndDate: row.estimated_end_date ? String(row.estimated_end_date) : '',
      milestones,
      deliverables,
      notes,
      members,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  static async getDashboardKPIs(user: UserPayload) {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      clientWhere = 'WHERE client_id = $1';
      params.push(user.clientId);
    }

    const projectsRes = await query(
      `SELECT 
         COUNT(*) FILTER (WHERE status IN ('in_progress', 'review')) as active_count,
         COUNT(*) as total_projects,
         COALESCE(AVG(progress_percentage) FILTER (WHERE status IN ('in_progress', 'review')), 0) as avg_progress,
         COALESCE(SUM(budget_usd), 0) as total_investment
       FROM projects.projects ${clientWhere}`,
      params
    );

    const stats = projectsRes.rows[0];
    const activeCount = parseInt(stats.active_count || '0', 10);
    const totalProjects = parseInt(stats.total_projects || '0', 10);
    const avgProgress = Math.round(parseFloat(stats.avg_progress || '0'));
    const totalInvestment = parseFloat(stats.total_investment || '0');

    const milestonesRes = await query(
      `SELECT 
         COUNT(*) FILTER (WHERE m.completed = true) as completed_count,
         COUNT(*) as total_count
       FROM projects.milestones m
       JOIN projects.projects p ON m.project_id = p.id
       ${clientWhere ? 'WHERE p.client_id = $1' : ''}`,
      params
    );
    const mStats = milestonesRes.rows[0];
    const completedTasks = parseInt(mStats.completed_count || '0', 10);
    const totalTasks = parseInt(mStats.total_count || '0', 10);
    const tasksPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const statusRes = await query(
      `SELECT status, COUNT(*) as count, COALESCE(SUM(budget_usd), 0) as budget
       FROM projects.projects ${clientWhere}
       GROUP BY status`,
      params
    );

    const resourceAllocation = statusRes.rows.map((r) => ({
      name: r.status === 'in_progress' ? 'Desarrollo' : r.status === 'review' ? 'Revisión / QA' : r.status === 'completed' ? 'Completado' : 'Planificación',
      value: parseInt(r.count, 10),
      percentage: totalProjects > 0 ? Math.round((parseInt(r.count, 10) / totalProjects) * 100) : 0,
      color: r.status === 'in_progress' ? '#6366f1' : r.status === 'review' ? '#0ea5e9' : r.status === 'completed' ? '#10b981' : '#8b5cf6',
    }));

    const velocityRes = await query(
      `SELECT 
         TO_CHAR(d.submitted_at, 'Mon') as month,
         COUNT(*) as completed
       FROM projects.deliverables d
       JOIN projects.projects p ON d.project_id = p.id
       ${clientWhere ? 'WHERE p.client_id = $1' : ''}
       GROUP BY TO_CHAR(d.submitted_at, 'Mon'), DATE_TRUNC('month', d.submitted_at)
       ORDER BY DATE_TRUNC('month', d.submitted_at) ASC`,
      params
    );

    const velocityData = velocityRes.rows.map((v) => ({
      sprint: v.month || 'Sprint',
      velocity: parseInt(v.completed, 10) * 10 + 20,
      capacity: 40,
    }));

    const activityRes = await query(
      `SELECT 
         d.id, 
         d.title, 
         p.name as project_name, 
         d.submitted_at as created_at
       FROM projects.deliverables d
       JOIN projects.projects p ON d.project_id = p.id
       ${clientWhere ? 'WHERE p.client_id = $1' : ''}
       ORDER BY d.created_at DESC LIMIT 5`,
      params
    );

    const recentActivity = activityRes.rows.map((a, idx) => ({
      id: a.id,
      title: `${a.title} entregado en ${a.project_name}`,
      timeAgo: 'Reciente',
      dotColor: idx % 3 === 0 ? 'blue' : idx % 3 === 1 ? 'cyan' : 'purple',
    }));

    // Active projects list for dashboard
    const activeProjectsRes = await query(
      `SELECT * FROM projects.projects 
       ${clientWhere ? 'WHERE client_id = $1 AND status IN (\'in_progress\', \'review\')' : 'WHERE status IN (\'in_progress\', \'review\')'}
       ORDER BY updated_at DESC LIMIT 5`,
      params
    );

    const activeProjects: Project[] = [];
    for (const row of activeProjectsRes.rows) {
      activeProjects.push(await ProjectsService.populateProject(row));
    }

    return {
      activeInitiatives: {
        count: activeCount,
        progressPercentage: avgProgress,
        label: 'Proyectos Activos',
      },
      totalTechInvestment: {
        amount: totalInvestment,
        currency: 'USD',
        change: '+0.0%',
      },
      sprintTasksResolved: {
        completed: completedTasks,
        total: totalTasks,
        percentage: tasksPercentage,
      },
      velocityData, // Retorna [] si no hay entregables (Empty State real)
      resourceAllocation, // Retorna [] si no hay proyectos (Empty State real)
      recentActivity, // Retorna [] si no hay actividad (Empty State real)
      activeProjects,
    };
  }

  static async getPortfolioAnalytics(user: UserPayload) {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      clientWhere = 'WHERE client_id = $1';
      params.push(user.clientId);
    }

    const [countsRes, deadlinesRes, membersRes] = await Promise.all([
      query(
        `SELECT 
           COUNT(*) FILTER (WHERE status IN ('in_progress', 'review')) as active,
           COUNT(*) FILTER (WHERE status = 'draft') as planning,
           COUNT(*) FILTER (WHERE status IN ('archived', 'completed')) as on_hold
         FROM projects.projects ${clientWhere}`,
        params
      ),
      query(
        `SELECT m.id, m.title, m.due_date, p.name as project_name
         FROM projects.milestones m
         JOIN projects.projects p ON m.project_id = p.id
         ${clientWhere ? 'WHERE p.client_id = $1 AND m.completed = false' : 'WHERE m.completed = false'}
         ORDER BY m.due_date ASC NULLS LAST
         LIMIT 5`,
        params
      ),
      query(
        `SELECT DISTINCT ON (pm.name) pm.id, pm.name, pm.role, pm.avatar, pm.is_online, pm.active_tasks
         FROM projects.project_members pm
         JOIN projects.projects p ON pm.project_id = p.id
         ${clientWhere ? 'WHERE p.client_id = $1' : ''}
         ORDER BY pm.name, pm.created_at DESC`,
        params
      ),
    ]);

    const counts = countsRes.rows[0];
    const criticalDeadlines = deadlinesRes.rows.map((d) => ({
      id: d.id,
      title: d.title,
      project: d.project_name,
      dueDate: d.due_date ? String(d.due_date).split('T')[0] : 'Por definir',
      status: 'pending',
    }));

    const activeTeamMembers = membersRes.rows.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      avatar: m.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(m.name)}`,
      online: Boolean(m.is_online),
      activeTasks: Number(m.active_tasks || 0),
    }));

    return {
      active: parseInt(counts.active || '0', 10),
      planning: parseInt(counts.planning || '0', 10),
      onHold: parseInt(counts.on_hold || '0', 10),
      criticalDeadlines,
      activeTeamMembers,
    };
  }

  // ── Project Requests ────────────────────────────────────────────────────────

  static async getProjectRequests(user: UserPayload): Promise<ProjectRequest[]> {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      clientWhere = 'WHERE client_id = $1';
      params.push(user.clientId);
    }

    const result = await query(
      `SELECT * FROM projects.project_requests ${clientWhere} ORDER BY created_at DESC`,
      params
    );

    return result.rows.map((r) => ({
      id: r.id,
      clientId: r.client_id,
      userId: r.user_id || undefined,
      projectName: r.project_name,
      challenge: r.challenge,
      category: r.category,
      budgetRange: r.budget_range,
      estimatedTimeline: r.estimated_timeline,
      clientName: r.client_name,
      clientEmail: r.client_email,
      status: r.status,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  }

  static async createProjectRequest(
    data: {
      projectName: string;
      challenge: string;
      category: string;
      budgetRange: number;
      estimatedTimeline: string;
      clientName: string;
      clientEmail: string;
    },
    user: UserPayload
  ): Promise<ProjectRequest> {
    const effectiveClientId = await ProjectsService.resolveClientId(user, data.clientName);

    // 1. Insertar en tabla de solicitudes CRM
    const result = await query(
      `INSERT INTO projects.project_requests 
       (client_id, user_id, project_name, challenge, category, budget_range, estimated_timeline, client_name, client_email, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
       RETURNING *`,
      [
        effectiveClientId,
        user.id || null,
        data.projectName,
        data.challenge || '',
        data.category || 'web',
        data.budgetRange || 50,
        data.estimatedTimeline || '1-3 Months',
        data.clientName,
        data.clientEmail,
      ]
    );

    // 2. Inicializar proyecto en la cartera del cliente
    const budgetUsd = (data.budgetRange || 50) * 1000;
    const projResult = await query(
      `INSERT INTO projects.projects 
       (client_id, name, description, status, progress_percentage, budget_usd, start_date, estimated_end_date)
       VALUES ($1, $2, $3, 'draft', 10, $4, NOW(), NOW() + INTERVAL '90 days')
       RETURNING *`,
      [
        effectiveClientId,
        data.projectName,
        data.challenge || 'Iniciativa registrada desde el portal de clientes.',
        budgetUsd,
      ]
    );

    // 3. Crear hito inicial para la iniciativa
    const newProj = projResult.rows[0];
    await query(
      `INSERT INTO projects.milestones (project_id, title, due_date, completed)
       VALUES ($1, 'Definición de Alcance y Especificaciones Técnicas', NOW() + INTERVAL '14 days', false)`,
      [newProj.id]
    );

    // 4. Crear notificación de confirmación
    await query(
      `INSERT INTO projects.notifications (client_id, user_id, title, description, project_name, category, read)
       VALUES ($1, $2, $3, $4, $5, 'update', false)`,
      [
        effectiveClientId,
        user.id || null,
        `Solicitud Recibida: ${data.projectName}`,
        'Tu iniciativa ha sido registrada y el equipo de ingeniería está revisando las especificaciones.',
        data.projectName,
      ]
    );

    const r = result.rows[0];
    return {
      id: r.id,
      clientId: r.client_id,
      userId: r.user_id || undefined,
      projectName: r.project_name,
      challenge: r.challenge,
      category: r.category,
      budgetRange: r.budget_range,
      estimatedTimeline: r.estimated_timeline,
      clientName: r.client_name,
      clientEmail: r.client_email,
      status: r.status,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  // ── Chat Messages ───────────────────────────────────────────────────────────

  static async getChatMessages(user: UserPayload): Promise<ChatMessage[]> {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      clientWhere = 'WHERE client_id = $1';
      params.push(user.clientId);
    }

    const result = await query(
      `SELECT * FROM projects.chat_messages ${clientWhere} ORDER BY created_at ASC`,
      params
    );

    return result.rows.map((m) => ({
      id: m.id,
      clientId: m.client_id,
      userId: m.user_id || undefined,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      senderAvatar: m.sender_avatar || undefined,
      messageText: m.message_text,
      createdAt: String(m.created_at),
    }));
  }

  static async createChatMessage(
    messageText: string,
    user: UserPayload,
    senderName?: string,
    senderRole?: string,
    senderAvatar?: string
  ): Promise<ChatMessage> {
    const effectiveClientId = user.role === 'client' ? user.clientId : 'b0000000-0000-0000-0000-000000000001';

    const result = await query(
      `INSERT INTO projects.chat_messages (client_id, user_id, sender_name, sender_role, sender_avatar, message_text)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        effectiveClientId,
        user.id || null,
        senderName || user.email,
        senderRole || (user.role === 'client' ? 'Client' : 'Developer'),
        senderAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(senderName || user.email)}`,
        messageText,
      ]
    );

    const m = result.rows[0];
    return {
      id: m.id,
      clientId: m.client_id,
      userId: m.user_id || undefined,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      senderAvatar: m.sender_avatar || undefined,
      messageText: m.message_text,
      createdAt: String(m.created_at),
    };
  }

  // ── Notifications ───────────────────────────────────────────────────────────

  static async getNotifications(user: UserPayload): Promise<ClientNotification[]> {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      clientWhere = 'WHERE client_id = $1';
      params.push(user.clientId);
    }

    const result = await query(
      `SELECT * FROM projects.notifications ${clientWhere} ORDER BY created_at DESC`,
      params
    );

    return result.rows.map((n) => ({
      id: n.id,
      clientId: n.client_id,
      userId: n.user_id || undefined,
      title: n.title,
      description: n.description,
      projectName: n.project_name || undefined,
      category: n.category,
      read: Boolean(n.read),
      actionText: n.action_text || undefined,
      milestoneDetails: n.milestone_details || undefined,
      createdAt: String(n.created_at),
    }));
  }

  static async markNotificationAsRead(id: string, user: UserPayload): Promise<void> {
    if (user.role === 'client') {
      await query(
        'UPDATE projects.notifications SET read = true WHERE id = $1 AND client_id = $2',
        [id, user.clientId]
      );
    } else {
      await query(
        'UPDATE projects.notifications SET read = true WHERE id = $1',
        [id]
      );
    }
  }

  static async markAllNotificationsAsRead(user: UserPayload): Promise<void> {
    if (user.role === 'client') {
      await query(
        'UPDATE projects.notifications SET read = true WHERE client_id = $1',
        [user.clientId]
      );
    } else {
      await query(
        'UPDATE projects.notifications SET read = true'
      );
    }
  }

  // ── Live Updates Event Feed ─────────────────────────────────────────────────

  static async getLiveUpdates(user: UserPayload) {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      clientWhere = 'WHERE p.client_id = $1';
      params.push(user.clientId);
    }

    const [deliverablesRes, notesRes, milestonesRes] = await Promise.all([
      query(
        `SELECT d.id, d.title, d.submitted_at as timestamp, p.name as project, 'deliverable' as type
         FROM projects.deliverables d
         JOIN projects.projects p ON d.project_id = p.id
         ${clientWhere}
         ORDER BY d.created_at DESC LIMIT 3`,
        params
      ),
      query(
        `SELECT n.id, n.content as title, n.created_at as timestamp, p.name as project, 'note' as type
         FROM projects.project_notes n
         JOIN projects.projects p ON n.project_id = p.id
         ${clientWhere}
         ORDER BY n.created_at DESC LIMIT 3`,
        params
      ),
      query(
        `SELECT m.id, m.title, m.created_at as timestamp, p.name as project, 'milestone' as type
         FROM projects.milestones m
         JOIN projects.projects p ON m.project_id = p.id
         ${clientWhere ? 'WHERE p.client_id = $1 AND m.completed = true' : 'WHERE m.completed = true'}
         ORDER BY m.created_at DESC LIMIT 3`,
        params
      ),
    ]);

    const events = [
      ...deliverablesRes.rows.map((r) => ({
        id: r.id,
        project: r.project,
        time: 'Reciente',
        title: `Entregable añadido: ${r.title}`,
        statusText: 'Revisión',
        statusColor: 'blue' as const,
        timestamp: new Date(r.timestamp).getTime(),
      })),
      ...notesRes.rows.map((r) => ({
        id: r.id,
        project: r.project,
        time: 'Reciente',
        title: `Nota de avance: ${r.title}`,
        statusText: 'Progreso',
        statusColor: 'cyan' as const,
        timestamp: new Date(r.timestamp).getTime(),
      })),
      ...milestonesRes.rows.map((r) => ({
        id: r.id,
        project: r.project,
        time: 'Reciente',
        title: `Hito alcanzado: ${r.title}`,
        statusText: 'Completado',
        statusColor: 'green' as const,
        timestamp: new Date(r.timestamp).getTime(),
      })),
    ];

    events.sort((a, b) => b.timestamp - a.timestamp);
    return events.slice(0, 5);
  }
}
