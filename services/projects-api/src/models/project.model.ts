export type ProjectStatus = 'draft' | 'in_progress' | 'review' | 'completed' | 'archived';

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface Deliverable {
  id: string;
  title: string;
  description: string;
  fileUrl?: string;
  submittedAt: string;
}

export interface ProjectNote {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export interface Project {
  id: string;
  clientId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  progressPercentage: number;
  budgetUsd: number;
  startDate: string;
  estimatedEndDate: string;
  milestones: Milestone[];
  deliverables: Deliverable[];
  notes: ProjectNote[];
  createdAt: string;
  updatedAt: string;
}
