import type {
  ActivityItem,
  AnalyticsData,
  GitHubLink,
  HeatmapCell,
  NotificationItem,
  Project,
  Role,
  Sprint,
  TaskComment,
  TaskItem,
  TaskStatus,
  User,
} from '../types';

const TOKEN_KEY = 'devflow_jwt';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body.error) errMsg = body.error;
    } catch {
      // ignore parse error
    }
    throw new Error(errMsg);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: { name: string; email: string; password: string; title?: string; githubUsername?: string }) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<User>('/api/auth/me'),
  demoUsers: () => request<User[]>('/api/auth/demo-users'),

  listUsers: () => request<User[]>('/api/users'),
  updateUserRole: (userId: number, role: Role) =>
    request<User>(`/api/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  listProjects: () => request<Project[]>('/api/projects'),
  createProject: (payload: { name: string; keyPrefix: string; description: string; githubRepo: string }) =>
    request<Project>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteProject: (projectId: number) =>
    request<void>(`/api/projects/${projectId}`, { method: 'DELETE' }),

  listSprints: (projectId: number) => request<Sprint[]>(`/api/projects/${projectId}/sprints`),
  createSprint: (projectId: number, payload: { name: string; goal: string; startDate: string; endDate: string }) =>
    request<Sprint>(`/api/projects/${projectId}/sprints`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  startSprint: (sprintId: number) =>
    request<Sprint>(`/api/sprints/${sprintId}/start`, { method: 'POST' }),
  completeSprint: (sprintId: number) =>
    request<Sprint>(`/api/sprints/${sprintId}/complete`, { method: 'POST' }),

  listTasks: (projectId: number) => request<TaskItem[]>(`/api/projects/${projectId}/tasks`),
  createTask: (projectId: number, payload: Record<string, unknown>) =>
    request<TaskItem>(`/api/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTask: (taskId: number, payload: Record<string, unknown>) =>
    request<TaskItem>(`/api/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  moveTask: (taskId: number, status: TaskStatus, position: number) =>
    request<TaskItem>(`/api/tasks/${taskId}/move`, {
      method: 'PATCH',
      body: JSON.stringify({ status, position }),
    }),
  deleteTask: (taskId: number) =>
    request<void>(`/api/tasks/${taskId}`, { method: 'DELETE' }),

  listComments: (taskId: number) => request<TaskComment[]>(`/api/tasks/${taskId}/comments`),
  addComment: (taskId: number, content: string) =>
    request<TaskComment>(`/api/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  listGitHubLinks: () => request<GitHubLink[]>('/api/github/links'),
  linkGitHub: (payload: {
    taskId: number;
    type: 'PULL_REQUEST' | 'COMMIT';
    repo: string;
    refId: string;
    title: string;
    branch: string;
  }) =>
    request<GitHubLink>('/api/github/links', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  mergePr: (linkId: number) =>
    request<GitHubLink>(`/api/github/links/${linkId}/merge`, { method: 'POST' }),
  simulateWebhook: (event: 'pull_request' | 'push', payload: Record<string, unknown>) =>
    request<{ status: string; linked: number }>('/api/github/webhook', {
      method: 'POST',
      headers: { 'X-GitHub-Event': event },
      body: JSON.stringify(payload),
    }),

  listActivity: (projectId?: number) =>
    request<ActivityItem[]>(projectId ? `/api/activity?projectId=${projectId}` : '/api/activity'),
  listNotifications: () =>
    request<{ items: NotificationItem[]; unreadCount: number }>('/api/notifications'),
  markNotificationRead: (id: number) =>
    request<NotificationItem>(`/api/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () =>
    request<{ unreadCount: number }>('/api/notifications/read-all', { method: 'POST' }),

  getHeatmap: () => request<HeatmapCell[]>('/api/time-logs/heatmap'),
  logTime: (payload: { minutes: number; taskId?: number; projectId?: number; note?: string }) =>
    request<{ id: number; minutesLogged: number }>('/api/time-logs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAnalytics: (projectId: number) => request<AnalyticsData>(`/api/projects/${projectId}/analytics`),
};
