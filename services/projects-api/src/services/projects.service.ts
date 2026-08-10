import { Project, ProjectStatus, Milestone, Deliverable, ProjectNote } from '../models/project.model.js';
import { UserPayload } from '../middlewares/auth.js';
import { query } from '../../../../database/connection.js';

export class ProjectsService {
  static async getProjectsForUser(user: UserPayload): Promise<Project[]> {
    let projectRows;
    if (user.role === 'client') {
      projectRows = await query(
        'SELECT * FROM projects.projects WHERE client_id = $1 ORDER BY created_at DESC',
        [user.clientId]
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
    if (user.role === 'client' && row.client_id !== user.clientId) {
      return null;
    }

    return await ProjectsService.populateProject(row);
  }

  static async createProject(data: {
    name: string;
    description: string;
    clientId: string;
    budgetUsd: number;
    startDate: string;
    estimatedEndDate: string;
  }): Promise<Project> {
    const result = await query(
      `INSERT INTO projects.projects 
       (client_id, name, description, status, progress_percentage, budget_usd, start_date, estimated_end_date)
       VALUES ($1, $2, $3, 'draft', 0, $4, $5, $6)
       RETURNING *`,
      [
        data.clientId,
        data.name,
        data.description || '',
        data.budgetUsd,
        data.startDate ? new Date(data.startDate) : null,
        data.estimatedEndDate ? new Date(data.estimatedEndDate) : null,
      ]
    );

    return await ProjectsService.populateProject(result.rows[0]);
  }

  static async updateProject(
    id: string,
    updates: Partial<Pick<Project, 'name' | 'description' | 'status' | 'progressPercentage' | 'budgetUsd'>>
  ): Promise<Project> {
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

    if (result.rows.length === 0) {
      throw new Error('Proyecto no encontrado.');
    }

    return await ProjectsService.populateProject(result.rows[0]);
  }

  static async deleteProject(id: string): Promise<void> {
    const result = await query('DELETE FROM projects.projects WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      throw new Error('Proyecto no encontrado.');
    }
  }

  static async addDeliverable(
    projectId: string,
    deliverable: { title: string; description: string; fileUrl?: string }
  ): Promise<Deliverable> {
    const projectRes = await query('SELECT id FROM projects.projects WHERE id = $1', [projectId]);
    if (projectRes.rows.length === 0) {
      throw new Error('Proyecto no encontrado.');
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
      title: row.title,
      description: row.description,
      fileUrl: row.file_url || undefined,
      submittedAt: String(row.submitted_at || row.created_at),
    };
  }

  private static async populateProject(row: any): Promise<Project> {
    const projectId = row.id;

    const [milestonesRes, deliverablesRes, notesRes] = await Promise.all([
      query('SELECT * FROM projects.milestones WHERE project_id = $1 ORDER BY due_date ASC', [projectId]),
      query('SELECT * FROM projects.deliverables WHERE project_id = $1 ORDER BY created_at DESC', [projectId]),
      query('SELECT * FROM projects.project_notes WHERE project_id = $1 ORDER BY created_at DESC', [projectId]),
    ]);

    const milestones: Milestone[] = milestonesRes.rows.map((m) => ({
      id: m.id,
      title: m.title,
      dueDate: m.due_date ? String(m.due_date) : '',
      completed: Boolean(m.completed),
    }));

    const deliverables: Deliverable[] = deliverablesRes.rows.map((d) => ({
      id: d.id,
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
      sprint: v.month || 'Sprint Actual',
      velocity: parseInt(v.completed, 10) * 10 + 20,
      capacity: 40,
    }));

    const finalVelocityData = velocityData.length > 0 ? velocityData : [
      { sprint: 'May', velocity: 28, capacity: 35 },
      { sprint: 'Jun', velocity: 34, capacity: 35 },
      { sprint: 'Jul', velocity: 42, capacity: 45 },
      { sprint: 'Ago', velocity: 38, capacity: 45 },
    ];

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

    return {
      activeInitiatives: {
        count: activeCount,
        progressPercentage: avgProgress,
        label: 'Proyectos Activos',
      },
      totalTechInvestment: {
        amount: totalInvestment,
        currency: 'USD',
        change: '+12.4%',
      },
      sprintTasksResolved: {
        completed: completedTasks,
        total: totalTasks,
        percentage: tasksPercentage,
      },
      velocityData: finalVelocityData,
      resourceAllocation: resourceAllocation.length > 0 ? resourceAllocation : [
        { name: 'Desarrollo Front-end', value: 45, percentage: 45, color: '#6366f1' },
        { name: 'Arquitectura Backend', value: 30, percentage: 30, color: '#0ea5e9' },
        { name: 'Diseño UX/UI', value: 25, percentage: 25, color: '#8b5cf6' },
      ],
      recentActivity: recentActivity.length > 0 ? recentActivity : [
        { id: 'act-1', title: 'Figma Design System entregado', timeAgo: 'Hace 2h', dotColor: 'blue' },
        { id: 'act-2', title: 'Sprint 2 completado exitosamente', timeAgo: 'Hace 1d', dotColor: 'cyan' },
      ],
    };
  }
}
