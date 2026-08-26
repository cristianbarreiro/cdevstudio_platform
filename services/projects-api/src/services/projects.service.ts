import {
  Project,
  ProjectStatus,
  Milestone,
  Deliverable,
  ProjectNote,
  ProjectMember,
  ProjectRequest,
  ClientNotification,
  Conversation,
  ConversationParticipant,
  Message,
  ChatMessage,
} from '../models/project.model.js';
import { UserPayload } from '../middlewares/auth.js';
import { query } from '../../../../database/connection.js';

export class ProjectsService {
  private static getInitials(name: string): string {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  private static getAvatarUrl(name: string): string {
    return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || 'User')}&backgroundColor=4f46e5&textColor=ffffff`;
  }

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

    // Inicializar conversación del proyecto automáticamente
    await ProjectsService.ensureProjectConversation(
      newProjectRow.id,
      newProjectRow.name,
      effectiveClientId,
      user
    );

    return await ProjectsService.populateProject(newProjectRow);
  }

  static async updateProject(
    id: string,
    data: Partial<Project>,
    user: UserPayload
  ): Promise<Project | null> {
    const project = await ProjectsService.getProjectById(id, user);
    if (!project) return null;

    const setClauses: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (data.name !== undefined) {
      setClauses.push(`name = $${idx++}`);
      values.push(data.name);
    }
    if (data.description !== undefined) {
      setClauses.push(`description = $${idx++}`);
      values.push(data.description);
    }
    if (data.status !== undefined) {
      setClauses.push(`status = $${idx++}`);
      values.push(data.status);
    }
    if (data.progressPercentage !== undefined) {
      setClauses.push(`progress_percentage = $${idx++}`);
      values.push(data.progressPercentage);
    }
    if (data.budgetUsd !== undefined) {
      setClauses.push(`budget_usd = $${idx++}`);
      values.push(data.budgetUsd);
    }

    if (setClauses.length === 0) return project;

    setClauses.push(`updated_at = NOW()`);
    values.push(id);

    const result = await query(
      `UPDATE projects.projects SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) return null;
    return await ProjectsService.populateProject(result.rows[0]);
  }

  static async deleteProject(id: string, user: UserPayload): Promise<boolean> {
    const project = await ProjectsService.getProjectById(id, user);
    if (!project) return false;

    await query('DELETE FROM projects.projects WHERE id = $1', [id]);
    return true;
  }

  static async addDeliverable(
    projectId: string,
    title: string,
    description: string,
    fileUrl?: string
  ): Promise<Deliverable> {
    const result = await query(
      `INSERT INTO projects.deliverables (project_id, title, description, file_url, submitted_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [projectId, title, description, fileUrl || null]
    );
    const d = result.rows[0];
    return {
      id: d.id,
      projectId: d.project_id,
      title: d.title,
      description: d.description,
      fileUrl: d.file_url || undefined,
      submittedAt: String(d.submitted_at),
    };
  }

  static async getClientDeliverables(user: UserPayload): Promise<Deliverable[]> {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      const clientId = await ProjectsService.resolveClientId(user);
      clientWhere = 'WHERE p.client_id = $1';
      params.push(clientId);
    }

    const result = await query(
      `SELECT d.*, p.name as project_name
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
      budgetUsd: Number(row.budget_usd || 0),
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
      const clientId = await ProjectsService.resolveClientId(user);
      clientWhere = 'WHERE client_id = $1';
      params.push(clientId);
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
       ORDER BY DATE_TRUNC('month', d.submitted_at) ASC LIMIT 6`,
      params
    );

    const velocityData = velocityRes.rows.map((v) => ({
      sprint: v.month,
      completed: parseInt(v.completed, 10),
      committed: parseInt(v.completed, 10) + 2,
    }));

    const updatesRes = await query(
      `SELECT d.id, d.title, d.description, d.created_at, p.name as project_name
       FROM projects.deliverables d
       JOIN projects.projects p ON d.project_id = p.id
       ${clientWhere ? 'WHERE p.client_id = $1' : ''}
       ORDER BY d.created_at DESC LIMIT 5`,
      params
    );

    const recentActivity = updatesRes.rows.map((u, idx) => ({
      id: u.id,
      title: u.title,
      description: `${u.project_name}: ${u.description}`,
      date: String(u.created_at).split('T')[0],
      dotColor: idx % 3 === 0 ? 'blue' : idx % 3 === 1 ? 'cyan' : 'purple',
    }));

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
      velocityData,
      resourceAllocation,
      recentActivity,
      activeProjects,
    };
  }

  static async getPortfolioAnalytics(user: UserPayload) {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      const clientId = await ProjectsService.resolveClientId(user);
      clientWhere = 'WHERE client_id = $1';
      params.push(clientId);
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
      const clientId = await ProjectsService.resolveClientId(user);
      clientWhere = 'WHERE client_id = $1';
      params.push(clientId);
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

    const newProj = projResult.rows[0];

    // 3. Crear hito inicial para la iniciativa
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

    // 5. Inicializar conversación del proyecto automáticamente
    await ProjectsService.ensureProjectConversation(
      newProj.id,
      newProj.name,
      effectiveClientId,
      user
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

  // ── Project Conversations & Real-time Messaging System ─────────────────────

  static async ensureProjectConversation(
    projectId: string,
    title?: string,
    clientId?: string,
    creatorUser?: UserPayload
  ): Promise<string> {
    // 1. Garantizar conversación única para el proyecto
    const convRes = await query(
      `INSERT INTO communication.conversations (project_id, title, created_at, updated_at)
       VALUES ($1, $2, NOW(), NOW())
       ON CONFLICT (project_id) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [projectId, title || 'Conversación del Proyecto']
    );
    const conversationId = convRes.rows[0].id;

    // 2. Garantizar Administrador Singleton obligatorio
    const adminRes = await query('SELECT id FROM auth.administrators LIMIT 1');
    const adminId = adminRes.rows[0]?.id || 'a0000000-0000-0000-0000-000000000001';
    await query(
      `INSERT INTO communication.conversation_participants (conversation_id, participant_type, admin_id, joined_at)
       VALUES ($1, 'admin', $2, NOW())
       ON CONFLICT (conversation_id, admin_id) DO NOTHING`,
      [conversationId, adminId]
    );

    // 3. Si el creador es un usuario cliente/desarrollador, agregarlo
    if (creatorUser && creatorUser.role !== 'admin' && creatorUser.id) {
      await query(
        `INSERT INTO communication.conversation_participants (conversation_id, participant_type, user_id, joined_at)
         VALUES ($1, 'user', $2, NOW())
         ON CONFLICT (conversation_id, user_id) DO NOTHING`,
        [conversationId, creatorUser.id]
      );
    }

    // 4. Si se conoce el clientId, registrar a los usuarios existentes de esa empresa
    if (clientId) {
      const clientUsers = await query('SELECT id FROM auth.users WHERE client_id = $1', [clientId]);
      for (const cu of clientUsers.rows) {
        await query(
          `INSERT INTO communication.conversation_participants (conversation_id, participant_type, user_id, joined_at)
           VALUES ($1, 'user', $2, NOW())
           ON CONFLICT (conversation_id, user_id) DO NOTHING`,
          [conversationId, cu.id]
        );
      }
    }

    return conversationId;
  }

  static async canUserAccessProject(user: UserPayload, projectId: string): Promise<boolean> {
    if (user.role === 'admin' || user.role === 'developer') return true;

    const res = await query('SELECT client_id FROM projects.projects WHERE id = $1', [projectId]);
    if (res.rows.length === 0) return false;

    const effectiveClientId = await ProjectsService.resolveClientId(user);
    return res.rows[0].client_id === effectiveClientId;
  }

  static async canUserAccessConversation(user: UserPayload, conversationId: string): Promise<boolean> {
    if (user.role === 'admin') return true;

    const res = await query(
      `SELECT c.id, c.project_id, p.client_id
       FROM communication.conversations c
       JOIN projects.projects p ON c.project_id = p.id
       WHERE c.id = $1`,
      [conversationId]
    );

    if (res.rows.length === 0) return false;

    if (user.role === 'client') {
      const effectiveClientId = await ProjectsService.resolveClientId(user);
      return res.rows[0].client_id === effectiveClientId;
    }

    // Rol developer: verificar participación directa
    const partRes = await query(
      `SELECT id FROM communication.conversation_participants
       WHERE conversation_id = $1 AND user_id = $2`,
      [conversationId, user.id]
    );
    return partRes.rows.length > 0;
  }

  static async getOrCreateProjectConversation(projectId: string, user: UserPayload): Promise<Conversation> {
    const hasAccess = await ProjectsService.canUserAccessProject(user, projectId);
    if (!hasAccess) {
      throw new Error('No tienes autorización para acceder a la conversación de este proyecto.');
    }

    const projRes = await query('SELECT id, name, client_id FROM projects.projects WHERE id = $1', [projectId]);
    if (projRes.rows.length === 0) {
      throw new Error('Proyecto no encontrado.');
    }
    const project = projRes.rows[0];

    const conversationId = await ProjectsService.ensureProjectConversation(
      project.id,
      project.name,
      project.client_id,
      user
    );

    const convRes = await query(
      `SELECT c.id, c.project_id, c.title, c.created_at, c.updated_at, p.name as project_name
       FROM communication.conversations c
       JOIN projects.projects p ON c.project_id = p.id
       WHERE c.id = $1`,
      [conversationId]
    );

    const r = convRes.rows[0];
    const participants = await ProjectsService.getConversationParticipants(conversationId, user);

    const lastMsgRes = await query(
      `SELECT id, conversation_id, sender_type, admin_id, user_id, content, created_at, edited_at, deleted_at
       FROM communication.messages
       WHERE conversation_id = $1
       ORDER BY created_at DESC LIMIT 1`,
      [conversationId]
    );

    let lastMessage: Message | undefined = undefined;
    if (lastMsgRes.rows.length > 0) {
      lastMessage = await ProjectsService.populateMessageRow(lastMsgRes.rows[0]);
    }

    return {
      id: r.id,
      projectId: r.project_id,
      projectName: r.project_name,
      title: r.title || r.project_name,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      participants,
      lastMessage,
    };
  }

  static async getConversationMessages(
    conversationId: string,
    user: UserPayload,
    limit = 50,
    before?: string
  ): Promise<{ messages: Message[]; hasMore: boolean }> {
    const hasAccess = await ProjectsService.canUserAccessConversation(user, conversationId);
    if (!hasAccess) {
      throw new Error('No tienes autorización para consultar los mensajes de esta conversación.');
    }

    const safeLimit = Math.min(Math.max(1, limit), 100);
    const params: any[] = [conversationId];
    let beforeClause = '';

    if (before) {
      params.push(new Date(before));
      beforeClause = `AND m.created_at < $${params.length}`;
    }

    params.push(safeLimit + 1);

    const result = await query(
      `SELECT
         m.id,
         m.conversation_id,
         m.sender_type,
         m.admin_id,
         m.user_id,
         m.content,
         m.created_at,
         m.edited_at,
         m.deleted_at,
         CASE
           WHEN m.sender_type = 'admin' THEN COALESCE(adm.name, 'Admin CDev')
           ELSE COALESCE(usr.name, 'Usuario')
         END AS sender_name,
         CASE
           WHEN m.sender_type = 'admin' THEN 'admin'
           ELSE usr.role::text
         END AS sender_role,
         CASE
           WHEN m.sender_type = 'admin' THEN adm.email
           ELSE usr.email
         END AS sender_email
       FROM communication.messages m
       LEFT JOIN auth.administrators adm ON m.admin_id = adm.id
       LEFT JOIN auth.users usr ON m.user_id = usr.id
       WHERE m.conversation_id = $1
         ${beforeClause}
       ORDER BY m.created_at DESC
       LIMIT $${params.length}`,
      params
    );

    const hasMore = result.rows.length > safeLimit;
    const rows = hasMore ? result.rows.slice(0, safeLimit) : result.rows;

    const messages: Message[] = rows.map((r) => {
      const senderName = r.sender_name || 'Usuario';
      return {
        id: r.id,
        conversationId: r.conversation_id,
        senderType: r.sender_type,
        adminId: r.admin_id || undefined,
        userId: r.user_id || undefined,
        senderName,
        senderRole: r.sender_role,
        senderEmail: r.sender_email || '',
        senderAvatar: ProjectsService.getAvatarUrl(senderName),
        senderInitials: ProjectsService.getInitials(senderName),
        content: r.content,
        createdAt: String(r.created_at),
        editedAt: r.edited_at ? String(r.edited_at) : undefined,
        deletedAt: r.deleted_at ? String(r.deleted_at) : undefined,
      };
    });

    messages.reverse();
    return { messages, hasMore };
  }

  static async createMessage(
    conversationId: string,
    content: string,
    user: UserPayload
  ): Promise<Message> {
    const hasAccess = await ProjectsService.canUserAccessConversation(user, conversationId);
    if (!hasAccess) {
      throw new Error('No tienes autorización para enviar mensajes en esta conversación.');
    }

    if (!content || !content.trim()) {
      throw new Error('El mensaje no puede estar vacío.');
    }

    const cleanContent = content.trim();
    if (cleanContent.length > 5000) {
      throw new Error('El mensaje excede el límite permitido de 5000 caracteres.');
    }

    let senderType: 'admin' | 'user';
    let adminId: string | null = null;
    let userId: string | null = null;

    if (user.role === 'admin') {
      senderType = 'admin';
      const admRes = await query('SELECT id FROM auth.administrators LIMIT 1');
      adminId = admRes.rows[0]?.id || 'a0000000-0000-0000-0000-000000000001';
    } else {
      senderType = 'user';
      userId = user.id;
    }

    const result = await query(
      `INSERT INTO communication.messages (conversation_id, sender_type, admin_id, user_id, content, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, conversation_id, sender_type, admin_id, user_id, content, created_at, edited_at, deleted_at`,
      [conversationId, senderType, adminId, userId, cleanContent]
    );

    // Actualizar updated_at de la conversación
    await query('UPDATE communication.conversations SET updated_at = NOW() WHERE id = $1', [conversationId]);

    // Actualizar last_read_at del participante
    if (senderType === 'admin' && adminId) {
      await query(
        `UPDATE communication.conversation_participants SET last_read_at = NOW()
         WHERE conversation_id = $1 AND admin_id = $2`,
        [conversationId, adminId]
      );
    } else if (userId) {
      await query(
        `UPDATE communication.conversation_participants SET last_read_at = NOW()
         WHERE conversation_id = $1 AND user_id = $2`,
        [conversationId, userId]
      );
    }

    const row = result.rows[0];
    return await ProjectsService.populateMessageRow(row);
  }

  static async getConversationParticipants(
    conversationId: string,
    user: UserPayload
  ): Promise<ConversationParticipant[]> {
    const hasAccess = await ProjectsService.canUserAccessConversation(user, conversationId);
    if (!hasAccess) {
      throw new Error('No tienes autorización para consultar los participantes de esta conversación.');
    }

    const result = await query(
      `SELECT
         cp.id,
         cp.conversation_id,
         cp.participant_type,
         cp.admin_id,
         cp.user_id,
         cp.joined_at,
         cp.last_read_at,
         CASE
           WHEN cp.participant_type = 'admin' THEN COALESCE(adm.name, 'Admin CDev')
           ELSE COALESCE(usr.name, 'Usuario')
         END AS name,
         CASE
           WHEN cp.participant_type = 'admin' THEN adm.email
           ELSE usr.email
         END AS email,
         CASE
           WHEN cp.participant_type = 'admin' THEN 'admin'
           ELSE usr.role::text
         END AS role,
         comp.company_name
       FROM communication.conversation_participants cp
       LEFT JOIN auth.administrators adm ON cp.admin_id = adm.id
       LEFT JOIN auth.users usr ON cp.user_id = usr.id
       LEFT JOIN clients.companies comp ON usr.client_id = comp.id
       WHERE cp.conversation_id = $1
       ORDER BY cp.participant_type ASC, cp.joined_at ASC`,
      [conversationId]
    );

    return result.rows.map((r) => {
      const name = r.name || 'Usuario';
      return {
        id: r.id,
        conversationId: r.conversation_id,
        participantType: r.participant_type,
        adminId: r.admin_id || undefined,
        userId: r.user_id || undefined,
        name,
        email: r.email || '',
        role: r.role,
        companyName: r.company_name || undefined,
        avatar: ProjectsService.getAvatarUrl(name),
        initials: ProjectsService.getInitials(name),
        joinedAt: String(r.joined_at),
        lastReadAt: String(r.last_read_at),
      };
    });
  }

  static async getEligibleParticipants(
    conversationId: string,
    user: UserPayload
  ): Promise<Array<{ id: string; name: string; email: string; role: string; companyName?: string; initials: string }>> {
    const hasAccess = await ProjectsService.canUserAccessConversation(user, conversationId);
    if (!hasAccess) {
      throw new Error('No tienes autorización para consultar usuarios elegibles.');
    }

    const convRes = await query(
      `SELECT p.client_id FROM communication.conversations c JOIN projects.projects p ON c.project_id = p.id WHERE c.id = $1`,
      [conversationId]
    );
    if (convRes.rows.length === 0) return [];
    const projectClientId = convRes.rows[0].client_id;

    let usersQuery = '';
    const params: any[] = [conversationId, projectClientId];

    if (user.role === 'client') {
      usersQuery = `
        SELECT u.id, u.name, u.email, u.role, c.company_name
        FROM auth.users u
        LEFT JOIN clients.companies c ON u.client_id = c.id
        WHERE u.client_id = $2
          AND u.id NOT IN (
            SELECT user_id FROM communication.conversation_participants
            WHERE conversation_id = $1 AND user_id IS NOT NULL
          )
        ORDER BY u.name ASC
      `;
    } else {
      usersQuery = `
        SELECT u.id, u.name, u.email, u.role, c.company_name
        FROM auth.users u
        LEFT JOIN clients.companies c ON u.client_id = c.id
        WHERE (u.client_id = $2 OR u.role = 'developer')
          AND u.id NOT IN (
            SELECT user_id FROM communication.conversation_participants
            WHERE conversation_id = $1 AND user_id IS NOT NULL
          )
        ORDER BY u.name ASC
      `;
    }

    const result = await query(usersQuery, params);
    return result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role,
      companyName: r.company_name || undefined,
      initials: ProjectsService.getInitials(r.name),
    }));
  }

  static async addConversationParticipant(
    conversationId: string,
    targetUserId: string,
    user: UserPayload
  ): Promise<ConversationParticipant> {
    const hasAccess = await ProjectsService.canUserAccessConversation(user, conversationId);
    if (!hasAccess) {
      throw new Error('No tienes autorización para gestionar participantes en esta conversación.');
    }

    const convRes = await query(
      `SELECT p.client_id FROM communication.conversations c JOIN projects.projects p ON c.project_id = p.id WHERE c.id = $1`,
      [conversationId]
    );
    if (convRes.rows.length === 0) {
      throw new Error('Conversación no encontrada.');
    }
    const projectClientId = convRes.rows[0].client_id;

    const targetUserRes = await query('SELECT id, name, email, role, client_id FROM auth.users WHERE id = $1', [targetUserId]);
    if (targetUserRes.rows.length === 0) {
      throw new Error('El usuario especificado no existe.');
    }
    const targetUser = targetUserRes.rows[0];

    // Restricción Multi-tenant: Si quien agrega es un cliente, el usuario debe pertenecer estrictamente a su empresa
    if (user.role === 'client') {
      if (targetUser.client_id !== projectClientId) {
        throw new Error('No está permitido agregar usuarios que no pertenezcan a tu empresa.');
      }
    }

    const insertRes = await query(
      `INSERT INTO communication.conversation_participants (conversation_id, participant_type, user_id, joined_at)
       VALUES ($1, 'user', $2, NOW())
       ON CONFLICT (conversation_id, user_id) DO UPDATE SET joined_at = NOW()
       RETURNING id, conversation_id, participant_type, user_id, joined_at, last_read_at`,
      [conversationId, targetUserId]
    );

    const r = insertRes.rows[0];
    return {
      id: r.id,
      conversationId: r.conversation_id,
      participantType: 'user',
      userId: targetUser.id,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      avatar: ProjectsService.getAvatarUrl(targetUser.name),
      initials: ProjectsService.getInitials(targetUser.name),
      joinedAt: String(r.joined_at),
      lastReadAt: String(r.last_read_at),
    };
  }

  static async removeConversationParticipant(
    conversationId: string,
    participantId: string,
    user: UserPayload
  ): Promise<void> {
    const hasAccess = await ProjectsService.canUserAccessConversation(user, conversationId);
    if (!hasAccess) {
      throw new Error('No tienes autorización para remover participantes en esta conversación.');
    }

    const partRes = await query(
      `SELECT id, conversation_id, participant_type, admin_id, user_id
       FROM communication.conversation_participants
       WHERE id = $1 AND conversation_id = $2`,
      [participantId, conversationId]
    );

    if (partRes.rows.length === 0) {
      throw new Error('Participante no encontrado en esta conversación.');
    }

    const participant = partRes.rows[0];

    // REGLA CRÍTICA: El administrador global es obligatorio y NUNCA puede ser removido
    if (participant.participant_type === 'admin') {
      throw new Error('El administrador global es un participante obligatorio del proyecto y no puede ser removido.');
    }

    // Si quien remueve es un cliente, verificar que no remueva al último cliente
    if (user.role === 'client') {
      const clientCountRes = await query(
        `SELECT COUNT(*) as c FROM communication.conversation_participants
         WHERE conversation_id = $1 AND participant_type = 'user'`,
        [conversationId]
      );
      const totalUserParticipants = parseInt(clientCountRes.rows[0]?.c || '0', 10);
      if (totalUserParticipants <= 1) {
        throw new Error('No es posible remover al único participante cliente del proyecto.');
      }
    }

    await query('DELETE FROM communication.conversation_participants WHERE id = $1', [participantId]);
  }

  static async getAdminConversations(search?: string): Promise<any[]> {
    let searchFilter = '';
    const params: any[] = [];

    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      searchFilter = `WHERE LOWER(p.name) LIKE $1 OR LOWER(comp.company_name) LIKE $1 OR LOWER(c.title) LIKE $1`;
    }

    const result = await query(
      `SELECT
         c.id,
         c.project_id,
         c.title,
         c.created_at,
         c.updated_at,
         p.name AS project_name,
         p.status AS project_status,
         comp.id AS company_id,
         COALESCE(comp.company_name, 'Cliente Corporativo') AS company_name,
         cp_admin.last_read_at AS admin_last_read_at,
         lm.id AS last_message_id,
         lm.content AS last_message_content,
         lm.created_at AS last_message_created_at,
         lm.sender_type AS last_message_sender_type,
         CASE
           WHEN lm.sender_type = 'admin' THEN COALESCE(adm.name, 'Admin CDev')
           ELSE COALESCE(usr.name, 'Usuario')
         END AS last_message_sender_name,
         CASE
           WHEN lm.sender_type = 'admin' THEN 'admin'
           ELSE usr.role::text
         END AS last_message_sender_role,
         (
           SELECT COUNT(*)
           FROM communication.messages unread_m
           WHERE unread_m.conversation_id = c.id
             AND unread_m.sender_type != 'admin'
             AND unread_m.created_at > COALESCE(cp_admin.last_read_at, '1970-01-01'::timestamptz)
         ) AS unread_count
       FROM communication.conversations c
       JOIN projects.projects p ON c.project_id = p.id
       LEFT JOIN clients.companies comp ON p.client_id = comp.id
       LEFT JOIN communication.conversation_participants cp_admin
         ON cp_admin.conversation_id = c.id AND cp_admin.participant_type = 'admin'
       LEFT JOIN LATERAL (
         SELECT m.*
         FROM communication.messages m
         WHERE m.conversation_id = c.id
         ORDER BY m.created_at DESC
         LIMIT 1
       ) lm ON true
       LEFT JOIN auth.administrators adm ON lm.admin_id = adm.id
       LEFT JOIN auth.users usr ON lm.user_id = usr.id
       ${searchFilter}
       ORDER BY COALESCE(lm.created_at, c.updated_at, c.created_at) DESC`,
      params
    );

    const conversations = [];
    for (const r of result.rows) {
      const partsRes = await query(
        `SELECT
           cp.id,
           cp.participant_type,
           cp.admin_id,
           cp.user_id,
           CASE
             WHEN cp.participant_type = 'admin' THEN COALESCE(adm.name, 'Admin CDev')
             ELSE COALESCE(usr.name, 'Usuario')
           END AS name,
           CASE
             WHEN cp.participant_type = 'admin' THEN 'admin'
             ELSE usr.role::text
           END AS role
         FROM communication.conversation_participants cp
         LEFT JOIN auth.administrators adm ON cp.admin_id = adm.id
         LEFT JOIN auth.users usr ON cp.user_id = usr.id
         WHERE cp.conversation_id = $1
         ORDER BY cp.participant_type ASC`,
        [r.id]
      );

      const participants = partsRes.rows.map((p) => ({
        id: p.id,
        name: p.name,
        role: p.role,
        initials: ProjectsService.getInitials(p.name),
        avatar: ProjectsService.getAvatarUrl(p.name),
      }));

      conversations.push({
        id: r.id,
        projectId: r.project_id,
        projectName: r.project_name,
        projectStatus: r.project_status,
        companyId: r.company_id,
        companyName: r.company_name,
        title: r.title || r.project_name,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
        unreadCount: parseInt(r.unread_count || '0', 10),
        lastMessage: r.last_message_id
          ? {
              id: r.last_message_id,
              content: r.last_message_content,
              createdAt: String(r.last_message_created_at),
              senderType: r.last_message_sender_type,
              senderName: r.last_message_sender_name,
              senderRole: r.last_message_sender_role,
            }
          : undefined,
        participants,
      });
    }

    return conversations;
  }

  static async markConversationAsRead(conversationId: string, user: UserPayload): Promise<void> {
    if (user.role === 'admin') {
      const admRes = await query('SELECT id FROM auth.administrators LIMIT 1');
      const adminId = admRes.rows[0]?.id || 'a0000000-0000-0000-0000-000000000001';
      await query(
        `UPDATE communication.conversation_participants
         SET last_read_at = NOW()
         WHERE conversation_id = $1 AND admin_id = $2`,
        [conversationId, adminId]
      );
    } else if (user.id) {
      await query(
        `UPDATE communication.conversation_participants
         SET last_read_at = NOW()
         WHERE conversation_id = $1 AND user_id = $2`,
        [conversationId, user.id]
      );
    }
  }

  static async getAdminTotalUnreadCount(): Promise<number> {
    const admRes = await query('SELECT id FROM auth.administrators LIMIT 1');
    const adminId = admRes.rows[0]?.id || 'a0000000-0000-0000-0000-000000000001';

    const result = await query(
      `SELECT COUNT(*) as total_unread
       FROM communication.messages m
       JOIN communication.conversation_participants cp
         ON cp.conversation_id = m.conversation_id AND cp.admin_id = $1
       WHERE m.sender_type != 'admin'
         AND m.created_at > COALESCE(cp.last_read_at, '1970-01-01'::timestamptz)`,
      [adminId]
    );

    return parseInt(result.rows[0]?.total_unread || '0', 10);
  }

  private static async populateMessageRow(r: any): Promise<Message> {
    let senderName = 'Usuario';
    let senderEmail = '';
    let senderRole: 'admin' | 'client' | 'developer' = 'client';

    if (r.sender_type === 'admin') {
      const admRes = await query('SELECT name, email FROM auth.administrators WHERE id = $1', [r.admin_id]);
      if (admRes.rows.length > 0) {
        senderName = admRes.rows[0].name;
        senderEmail = admRes.rows[0].email;
      } else {
        senderName = 'Admin CDev';
        senderEmail = 'admin@cdevstudio.com';
      }
      senderRole = 'admin';
    } else if (r.user_id) {
      const usrRes = await query('SELECT name, email, role FROM auth.users WHERE id = $1', [r.user_id]);
      if (usrRes.rows.length > 0) {
        senderName = usrRes.rows[0].name;
        senderEmail = usrRes.rows[0].email;
        senderRole = usrRes.rows[0].role;
      }
    }

    return {
      id: r.id,
      conversationId: r.conversation_id,
      senderType: r.sender_type,
      adminId: r.admin_id || undefined,
      userId: r.user_id || undefined,
      senderName,
      senderRole,
      senderEmail,
      senderAvatar: ProjectsService.getAvatarUrl(senderName),
      senderInitials: ProjectsService.getInitials(senderName),
      content: r.content,
      createdAt: String(r.created_at),
      editedAt: r.edited_at ? String(r.edited_at) : undefined,
      deletedAt: r.deleted_at ? String(r.deleted_at) : undefined,
    };
  }

  // ── Legacy Chat compatibility (delegates to project conversation) ────────────

  static async getChatMessages(user: UserPayload): Promise<ChatMessage[]> {
    const projects = await ProjectsService.getProjectsForUser(user);
    if (projects.length === 0) return [];

    const conv = await ProjectsService.getOrCreateProjectConversation(projects[0].id, user);
    const { messages } = await ProjectsService.getConversationMessages(conv.id, user, 50);

    return messages.map((m) => ({
      id: m.id,
      clientId: user.clientId || 'b0000000-0000-0000-0000-000000000001',
      userId: m.userId,
      senderName: m.senderName,
      senderRole: m.senderRole,
      senderAvatar: m.senderAvatar,
      messageText: m.content,
      createdAt: m.createdAt,
    }));
  }

  static async createChatMessage(
    messageText: string,
    user: UserPayload
  ): Promise<ChatMessage> {
    const projects = await ProjectsService.getProjectsForUser(user);
    if (projects.length === 0) {
      throw new Error('No existen proyectos para registrar mensajes.');
    }

    const conv = await ProjectsService.getOrCreateProjectConversation(projects[0].id, user);
    const msg = await ProjectsService.createMessage(conv.id, messageText, user);

    return {
      id: msg.id,
      clientId: user.clientId || 'b0000000-0000-0000-0000-000000000001',
      userId: msg.userId,
      senderName: msg.senderName,
      senderRole: msg.senderRole,
      senderAvatar: msg.senderAvatar,
      messageText: msg.content,
      createdAt: msg.createdAt,
    };
  }

  // ── Notifications ───────────────────────────────────────────────────────────

  static async getNotifications(user: UserPayload): Promise<ClientNotification[]> {
    let clientWhere = '';
    const params: any[] = [];
    if (user.role === 'client') {
      const clientId = await ProjectsService.resolveClientId(user);
      clientWhere = 'WHERE client_id = $1';
      params.push(clientId);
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

  static async markNotificationRead(id: string, user: UserPayload): Promise<void> {
    if (user.role === 'client') {
      const clientId = await ProjectsService.resolveClientId(user);
      await query('UPDATE projects.notifications SET read = true WHERE id = $1 AND client_id = $2', [id, clientId]);
    } else {
      await query('UPDATE projects.notifications SET read = true WHERE id = $1', [id]);
    }
  }

  static async markAllNotificationsRead(user: UserPayload): Promise<void> {
    if (user.role === 'client') {
      const clientId = await ProjectsService.resolveClientId(user);
      await query('UPDATE projects.notifications SET read = true WHERE client_id = $1', [clientId]);
    } else {
      await query('UPDATE projects.notifications SET read = true');
    }
  }
}
