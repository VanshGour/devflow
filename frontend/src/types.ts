export type Role = 'ADMIN' | 'MANAGER' | 'DEVELOPER';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  title: string;
  avatarColor: string;
  avatarUrl?: string;
  githubUsername?: string;
}

export interface Project {
  id: number;
  keyPrefix: string;
  name: string;
  description: string;
  githubRepo: string;
  owner: User;
  members: User[];
}

export interface Sprint {
  id: number;
  name: string;
  goal: string;
  status: SprintStatus;
  startDate: string;
  endDate: string;
  projectId: number;
  totalTasks: number;
  completedTasks: number;
  totalPoints: number;
  completedPoints: number;
}

export interface GitHubLink {
  id: number;
  taskId: number;
  taskIssueKey: string;
  type: 'PULL_REQUEST' | 'COMMIT';
  repo: string;
  refId: string;
  title: string;
  author: string;
  state: string;
  url: string;
  branch: string;
  additions: number;
  deletions: number;
  createdAt: string;
}

export interface TaskItem {
  id: number;
  issueKey: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  storyPoints: number;
  dueDate?: string | null;
  position: number;
  subtasksTotal: number;
  subtasksCompleted: number;
  attachmentsCount: number;
  previewImages: string[];
  projectId: number;
  sprintId?: number | null;
  sprintName?: string | null;
  reporter?: User | null;
  assignees: User[];
  commentsCount: number;
  githubLinks: GitHubLink[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskComment {
  id: number;
  taskId: number;
  author: User;
  content: string;
  createdAt: string;
}

export interface ActivityItem {
  id: number;
  projectId?: number | null;
  actorName: string;
  actorColor: string;
  action: string;
  entityType: string;
  entityId?: number | null;
  entityTitle: string;
  highlightText: string;
  detailText: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  actorName: string;
  actorColor: string;
  title: string;
  message: string;
  targetType?: string;
  targetId?: number;
  read: boolean;
  createdAt: string;
}

export interface HeatmapCell {
  date: string;
  dayOfWeek: number;
  minutes: number;
}

export interface AnalyticsData {
  totalTasks: number;
  completedTasks: number;
  totalStoryPoints: number;
  completedStoryPoints: number;
  totalHoursLogged: number;
  linkedPullRequests: number;
  mergedPullRequests: number;
  statusBreakdown: Record<string, number>;
  priorityBreakdown: Record<string, number>;
  memberProductivity: {
    userId: number;
    name: string;
    role: string;
    avatarColor: string;
    tasksAssigned: number;
    tasksCompleted: number;
    storyPointsCompleted: number;
    hoursLogged: number;
  }[];
  sprintVelocity: {
    sprintName: string;
    committedPoints: number;
    completedPoints: number;
  }[];
  burndown: {
    day: string;
    idealRemaining: number;
    actualRemaining: number;
  }[];
}
