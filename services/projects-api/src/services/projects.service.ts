import { Project, ProjectStatus, Milestone, Deliverable, ProjectNote } from '../models/project.model.js';
import { UserPayload } from '../middlewares/auth.js';

const initialProjects: Project[] = [
  {
    id: 'prj_acme_portal',
    clientId: 'cli_acme_01',
    name: 'Portal Corporativo Acme',
    description: 'Rediseño completo de la plataforma web y migración a arquitectura React 19.',
    status: 'in_progress',
    progressPercentage: 65,
    budgetUsd: 15000,
    startDate: '2026-06-01T00:00:00.000Z',
    estimatedEndDate: '2026-09-30T00:00:00.000Z',
    milestones: [
      { id: 'm1', title: 'Diseño UX/UI e Identidad', dueDate: '2026-06-20', completed: true },
      { id: 'm2', title: 'Desarrollo Front-end Portal', dueDate: '2026-08-15', completed: false },
      { id: 'm3', title: 'Integración Backend & QA', dueDate: '2026-09-15', completed: false },
    ],
    deliverables: [
      {
        id: 'del_01',
        title: 'Figma Design System System UI',
        description: 'Componentes y tokens de diseño interactivo.',
        fileUrl: 'https://figma.com/acme-design-system',
        submittedAt: '2026-06-18T10:00:00.000Z',
      },
    ],
    notes: [
      {
        id: 'note_01',
        author: 'Senior Developer',
        content: 'Sprint 2 completado exitosamente con 95% de cobertura de pruebas.',
        createdAt: '2026-07-28T14:30:00.000Z',
      },
    ],
    createdAt: '2026-06-01T10:00:00.000Z',
    updatedAt: '2026-08-01T12:00:00.000Z',
  },
  {
    id: 'prj_nexus_ecommerce',
    clientId: 'cli_nexus_02',
    name: 'Nexus E-Commerce Platform',
    description: 'Plataforma de comercio electrónico de alta disponibilidad.',
    status: 'review',
    progressPercentage: 90,
    budgetUsd: 28000,
    startDate: '2026-04-10T00:00:00.000Z',
    estimatedEndDate: '2026-08-25T00:00:00.000Z',
    milestones: [
      { id: 'm1', title: 'Arquitectura de Base de Datos', dueDate: '2026-05-01', completed: true },
      { id: 'm2', title: 'Integración Gateway de Pagos', dueDate: '2026-07-10', completed: true },
    ],
    deliverables: [],
    notes: [],
    createdAt: '2026-04-10T10:00:00.000Z',
    updatedAt: '2026-08-05T16:00:00.000Z',
  },
];

export class ProjectsService {
  static getProjectsForUser(user: UserPayload): Project[] {
    if (user.role === 'client') {
      return initialProjects.filter((p) => p.clientId === user.clientId);
    }
    return initialProjects;
  }

  static getProjectById(id: string, user: UserPayload): Project | null {
    const project = initialProjects.find((p) => p.id === id);
    if (!project) return null;

    if (user.role === 'client' && project.clientId !== user.clientId) {
      return null;
    }

    return project;
  }

  static createProject(data: {
    name: string;
    description: string;
    clientId: string;
    budgetUsd: number;
    startDate: string;
    estimatedEndDate: string;
  }): Project {
    const newProject: Project = {
      id: `prj_${Math.random().toString(36).substring(2, 9)}`,
      clientId: data.clientId,
      name: data.name,
      description: data.description,
      status: 'draft',
      progressPercentage: 0,
      budgetUsd: data.budgetUsd,
      startDate: data.startDate,
      estimatedEndDate: data.estimatedEndDate,
      milestones: [],
      deliverables: [],
      notes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    initialProjects.push(newProject);
    return newProject;
  }

  static updateProject(
    id: string,
    updates: Partial<Pick<Project, 'name' | 'description' | 'status' | 'progressPercentage' | 'budgetUsd'>>
  ): Project {
    const project = initialProjects.find((p) => p.id === id);
    if (!project) {
      throw new Error('Proyecto no encontrado.');
    }

    Object.assign(project, updates, { updatedAt: new Date().toISOString() });
    return project;
  }

  static deleteProject(id: string): void {
    const index = initialProjects.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error('Proyecto no encontrado.');
    }
    initialProjects.splice(index, 1);
  }

  static addDeliverable(
    projectId: string,
    deliverable: { title: string; description: string; fileUrl?: string }
  ): Deliverable {
    const project = initialProjects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error('Proyecto no encontrado.');
    }

    const newDeliverable: Deliverable = {
      id: `del_${Math.random().toString(36).substring(2, 9)}`,
      title: deliverable.title,
      description: deliverable.description,
      fileUrl: deliverable.fileUrl,
      submittedAt: new Date().toISOString(),
    };

    project.deliverables.push(newDeliverable);
    project.updatedAt = new Date().toISOString();
    return newDeliverable;
  }
}
