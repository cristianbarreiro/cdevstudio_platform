export type ProjectStatus = 'draft' | 'in_progress' | 'review' | 'completed' | 'archived';

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface Deliverable {
  id: string;
  projectId?: string;
  projectName?: string;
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

export interface ProjectMember {
  id: string;
  projectId: string;
  userId?: string;
  name: string;
  role: string;
  avatar?: string;
  isOnline: boolean;
  activeTasks: number;
  createdAt: string;
}

export interface ProjectRequest {
  id: string;
  clientId: string;
  userId?: string;
  projectName: string;
  challenge: string;
  category: string;
  budgetRange: number;
  estimatedTimeline: string;
  clientName: string;
  clientEmail: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  clientId: string;
  userId?: string;
  senderName: string;
  senderRole: string;
  senderAvatar?: string;
  messageText: string;
  createdAt: string;
}

export interface ClientNotification {
  id: string;
  clientId: string;
  userId?: string;
  title: string;
  description: string;
  projectName?: string;
  category: string;
  read: boolean;
  actionText?: string;
  milestoneDetails?: any;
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
  members: ProjectMember[];
  createdAt: string;
  updatedAt: string;
}

