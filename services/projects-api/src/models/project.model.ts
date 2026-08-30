export type ProjectStatus = 'draft' | 'in_progress' | 'review' | 'completed' | 'archived';

export interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export type DeliverableStatus = 'submitted' | 'in_review' | 'approved' | 'changes_requested';

export interface Deliverable {
  id: string;
  projectId?: string;
  projectName?: string;
  title: string;
  description: string;
  fileUrl?: string;
  status: DeliverableStatus;
  version: string;
  feedback?: string;
  submittedAt: string;
  createdAt?: string;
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

export type RequirementPriority = 'low' | 'medium' | 'high' | 'critical';
export type RequirementStatus = 'proposed' | 'in_review' | 'approved' | 'in_development' | 'completed' | 'rejected';

export interface Requirement {
  id: string;
  projectId: string;
  title: string;
  description: string;
  acceptanceCriteria: string;
  priority: RequirementPriority;
  status: RequirementStatus;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type SprintStatus = 'planning' | 'active' | 'completed';

export interface Sprint {
  id: string;
  projectId: string;
  sprintNumber: number;
  name: string;
  goal: string;
  status: SprintStatus;
  startDate?: string;
  endDate?: string;
  tasks?: Task[];
  progressPercentage?: number;
  createdAt: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Task {
  id: string;
  projectId: string;
  sprintId?: string;
  requirementId?: string;
  assignedTo?: string;
  assignedName?: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  estimatedHours?: number;
  createdAt: string;
  updatedAt: string;
}

export type FileType = 'pdf' | 'doc' | 'design' | 'archive' | 'image' | 'code' | 'document';

export interface ProjectFile {
  id: string;
  projectId: string;
  uploaderId?: string;
  uploaderName: string;
  name: string;
  fileUrl: string;
  fileSize: string;
  fileType: FileType;
  isInternal: boolean;
  createdAt: string;
}

export type DeploymentEnvironment = 'development' | 'staging' | 'production' | 'demo';
export type DeploymentStatus = 'active' | 'deploying' | 'inactive' | 'maintenance';

export interface ProjectDeployment {
  id: string;
  projectId: string;
  environment: DeploymentEnvironment;
  status: DeploymentStatus;
  url: string;
  version: string;
  lastDeployedAt: string;
  createdAt: string;
}

export type ActionType =
  | 'project_created'
  | 'requirement_added'
  | 'requirement_updated'
  | 'sprint_started'
  | 'sprint_completed'
  | 'task_created'
  | 'task_completed'
  | 'deliverable_submitted'
  | 'deliverable_approved'
  | 'deliverable_changes_requested'
  | 'file_uploaded'
  | 'deployment_updated'
  | 'member_assigned'
  | 'status_changed';

export interface ProjectActivity {
  id: string;
  projectId: string;
  actorId?: string;
  actorName: string;
  actorRole: string;
  actionType: ActionType;
  description: string;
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
  requestId?: string;
  githubRepo?: string;
  milestones: Milestone[];
  deliverables: Deliverable[];
  notes: ProjectNote[];
  members: ProjectMember[];
  requirements?: Requirement[];
  sprints?: Sprint[];
  tasks?: Task[];
  files?: ProjectFile[];
  deployments?: ProjectDeployment[];
  activities?: ProjectActivity[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectHubData {
  project: Project;
  currentSprint?: Sprint | null;
  nextMilestone?: Milestone | null;
  taskStats: {
    total: number;
    todo: number;
    inProgress: number;
    inReview: number;
    done: number;
    blocked: number;
  };
  requirements: Requirement[];
  sprints: Sprint[];
  tasks: Task[];
  deliverables: Deliverable[];
  files: ProjectFile[];
  members: ProjectMember[];
  deployments: ProjectDeployment[];
  activities: ProjectActivity[];
  originalRequest?: ProjectRequest | null;
  conversationId?: string | null;
}

// ── Sistema de Conversaciones y Mensajería Real ──────────────────────────────

export interface ConversationParticipant {
  id: string;
  conversationId: string;
  participantType: 'admin' | 'user';
  adminId?: string;
  userId?: string;
  name: string;
  email: string;
  role: 'admin' | 'client' | 'developer';
  companyName?: string;
  avatar?: string;
  initials: string;
  joinedAt: string;
  lastReadAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderType: 'admin' | 'user';
  adminId?: string;
  userId?: string;
  senderName: string;
  senderRole: 'admin' | 'client' | 'developer';
  senderEmail: string;
  senderAvatar?: string;
  senderInitials: string;
  content: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: string;
  createdAt: string;
  editedAt?: string;
  deletedAt?: string;
}

export interface Conversation {
  id: string;
  projectId: string;
  projectName?: string;
  title?: string;
  createdAt: string;
  updatedAt: string;
  participants?: ConversationParticipant[];
  lastMessage?: Message;
  unreadCount?: number;
}

// ── Modelos del Portal de Clientes (Workspace de Colaboración) ─────────────

export type MeetingStatus = 'requested' | 'scheduled' | 'completed' | 'cancelled';

export interface PortalMeeting {
  id: string;
  projectId?: string;
  projectName?: string;
  clientId: string;
  title: string;
  description: string;
  meetingUrl?: string;
  status: MeetingStatus;
  scheduledAt?: string;
  durationMinutes: number;
  hostName: string;
  createdBy?: string;
  createdAt: string;
}

export type QuoteStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'changes_requested';

export interface PortalQuote {
  id: string;
  projectId?: string;
  projectName?: string;
  clientId: string;
  quoteNumber: string;
  title: string;
  description: string;
  amount: number;
  currency: string;
  status: QuoteStatus;
  validUntil?: string;
  feedback?: string;
  approvedAt?: string;
  createdAt: string;
}

export type InvoiceStatus = 'draft' | 'pending' | 'paid' | 'overdue' | 'cancelled';

export interface PortalInvoice {
  id: string;
  projectId?: string;
  projectName?: string;
  clientId: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  currency: string;
  status: InvoiceStatus;
  dueDate?: string;
  paidAt?: string;
  pdfUrl?: string;
  notes?: string;
  createdAt: string;
}

export interface PortalWorkspaceData {
  client: {
    id: string;
    companyName: string;
    contactName?: string;
    email?: string;
  };
  conversations: Conversation[];
  upcomingMeetings: PortalMeeting[];
  quotes: PortalQuote[];
  invoices: PortalInvoice[];
  sharedFiles: ProjectFile[];
  recentNotifications: ClientNotification[];
  stats: {
    activeProjectsCount: number;
    unreadMessagesCount: number;
    pendingQuotesCount: number;
    upcomingMeetingsCount: number;
    sharedFilesCount: number;
  };
}

// Legacy type for backward compatibility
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

