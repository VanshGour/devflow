import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  Eye,
  FolderPlus,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  Search,
  SlidersHorizontal,
  User as UserIcon,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api/client';
import { AnalyticsView } from './components/AnalyticsView';
import { AuthScreen } from './components/AuthScreen';
import { CalendarView } from './components/CalendarView';
import { GitHubView } from './components/GitHubView';
import { KanbanBoard } from './components/KanbanBoard';
import { LeftRail, type NavSection } from './components/LeftRail';
import { ListView } from './components/ListView';
import { RightActivityPanel } from './components/RightActivityPanel';
import { SprintsView } from './components/SprintsView';
import { TaskModal } from './components/TaskModal';
import { TeamRolesView } from './components/TeamRolesView';
import { useRealtime } from './hooks/useRealtime';
import type {
  ActivityItem,
  AnalyticsData,
  GitHubLink,
  HeatmapCell,
  NotificationItem,
  Project,
  Role,
  Sprint,
  TaskItem,
  TaskStatus,
  User,
} from './types';

type ViewMode = 'list' | 'board' | 'calendar';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('workspace');
  const [viewMode, setViewMode] = useState<ViewMode>('board');

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [heatmap, setHeatmap] = useState<HeatmapCell[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [githubLinks, setGithubLinks] = useState<GitHubLink[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyMe, setOnlyMe] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [sprintScope, setSprintScope] = useState<'ALL' | 'ACTIVE'>('ALL');
  const [showFiltersMenu, setShowFiltersMenu] = useState(false);
  const [showProjectMenu, setShowProjectMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Modals & Toasts
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [creatingTask, setCreatingTask] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjKey, setNewProjKey] = useState('');
  const [newProjRepo, setNewProjRepo] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const notifyToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3500);
  }, []);

  const loadWorkspaceData = useCallback(async (projectId?: number) => {
    const [projList, userList, actList, notifRes, hm] = await Promise.all([
      api.listProjects(),
      api.listUsers(),
      api.listActivity(projectId),
      api.listNotifications(),
      api.getHeatmap(),
    ]);
    setProjects(projList);
    setUsers(userList);
    setActivities(actList);
    setNotifications(notifRes.items);
    setUnreadCount(notifRes.unreadCount);
    setHeatmap(hm);

    const targetId = projectId ?? projList[0]?.id ?? null;
    if (targetId) {
      setActiveProjectId(targetId);
      const [spList, tList, analyticsRes, ghLinks] = await Promise.all([
        api.listSprints(targetId),
        api.listTasks(targetId),
        api.getAnalytics(targetId),
        api.listGitHubLinks(),
      ]);
      setSprints(spList);
      setTasks(tList);
      setAnalytics(analyticsRes);
      setGithubLinks(ghLinks);
    }
  }, []);

  // Bootstrap authentication (auto-demo login on first visit unless explicitly signed out)
  useEffect(() => {
    (async () => {
      try {
        const existingToken = getStoredToken();
        if (existingToken) {
          const me = await api.me();
          setUser(me);
          await loadWorkspaceData();
          return;
        }
        if (sessionStorage.getItem('devflow_signed_out') !== '1') {
          const res = await api.login('alex@devflow.io', 'devflow123');
          setStoredToken(res.token);
          setUser(res.user);
          await loadWorkspaceData();
        }
      } catch {
        setStoredToken(null);
      } finally {
        setBooting(false);
      }
    })();
  }, [loadWorkspaceData]);

  // Reload project-specific data when switching projects
  const handleSelectProject = async (projectId: number) => {
    setShowProjectMenu(false);
    setActiveProjectId(projectId);
    const [spList, tList, actList, analyticsRes] = await Promise.all([
      api.listSprints(projectId),
      api.listTasks(projectId),
      api.listActivity(projectId),
      api.getAnalytics(projectId),
    ]);
    setSprints(spList);
    setTasks(tList);
    setActivities(actList);
    setAnalytics(analyticsRes);
  };

  // Real-time WebSocket subscription
  useRealtime({
    projectId: activeProjectId,
    userId: user?.id ?? null,
    onConnectionChange: setWsConnected,
    onTaskEvent: (event) => {
      if (event.type === 'TASK_DELETED' && event.taskId) {
        setTasks((prev) => prev.filter((t) => t.id !== event.taskId));
        return;
      }
      if (event.task) {
        const incoming = event.task;
        setTasks((prev) => {
          const exists = prev.some((t) => t.id === incoming.id);
          return exists
            ? prev.map((t) => (t.id === incoming.id ? incoming : t))
            : [incoming, ...prev];
        });
        setSelectedTask((curr) => (curr && curr.id === incoming.id ? incoming : curr));
        if (activeProjectId) {
          api.getAnalytics(activeProjectId).then(setAnalytics).catch(() => {});
          api.listGitHubLinks().then(setGithubLinks).catch(() => {});
        }
      }
      if (event.type === 'SPRINT_UPDATED' && event.sprint) {
        const sp = event.sprint;
        setSprints((prev) => {
          const exists = prev.some((s) => s.id === sp.id);
          return exists ? prev.map((s) => (s.id === sp.id ? sp : s)) : [sp, ...prev];
        });
      }
    },
    onActivity: (act) => {
      setActivities((prev) => {
        if (prev.some((a) => a.id === act.id)) return prev;
        return [act, ...prev].slice(0, 50);
      });
    },
    onNotification: (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
      notifyToast(`${notif.title}: ${notif.message}`);
    },
  });

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const activeSprint = useMemo(
    () => sprints.find((s) => s.status === 'ACTIVE') || null,
    [sprints]
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          t.title.toLowerCase().includes(q) ||
          t.issueKey.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (onlyMe && user) {
        if (!t.assignees.some((a) => a.id === user.id)) return false;
      }
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) {
        return false;
      }
      if (sprintScope === 'ACTIVE' && activeSprint && t.sprintId !== activeSprint.id) {
        return false;
      }
      return true;
    });
  }, [tasks, searchQuery, onlyMe, user, priorityFilter, sprintScope, activeSprint]);

  const handleMoveTask = async (taskId: number, status: TaskStatus, position: number) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status, position } : t))
    );
    try {
      const updated = await api.moveTask(taskId, status, position);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      notifyToast(err instanceof Error ? err.message : 'Failed to move task');
      if (activeProjectId) {
        api.listTasks(activeProjectId).then(setTasks);
      }
    }
  };

  const handleSaveTask = async (payload: Record<string, unknown>, taskId?: number) => {
    if (!activeProjectId) return;
    try {
      if (taskId) {
        const updated = await api.updateTask(taskId, payload);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        notifyToast(`Updated ${updated.issueKey}`);
      } else {
        const created = await api.createTask(activeProjectId, payload);
        setTasks((prev) => (prev.some((t) => t.id === created.id) ? prev : [created, ...prev]));
        notifyToast(`Created ${created.issueKey}`);
      }
    } catch (err) {
      notifyToast(err instanceof Error ? err.message : 'Failed to save task');
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      await api.deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      notifyToast('Task deleted');
    } catch (err) {
      notifyToast(err instanceof Error ? err.message : 'Permission denied');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createProject({
        name: newProjName,
        keyPrefix: newProjKey,
        description: 'Engineering workspace',
        githubRepo: newProjRepo || `devflow-org/${newProjKey.toLowerCase()}`,
      });
      setProjects((prev) => [...prev, created]);
      setCreatingProject(false);
      setNewProjName('');
      setNewProjKey('');
      setNewProjRepo('');
      await handleSelectProject(created.id);
      notifyToast(`Project ${created.name} created`);
    } catch (err) {
      notifyToast(err instanceof Error ? err.message : 'Failed to create project');
    }
  };

  const handleAuthenticated = async (token: string, loggedUser: User) => {
    sessionStorage.removeItem('devflow_signed_out');
    setStoredToken(token);
    setUser(loggedUser);
    await loadWorkspaceData();
  };

  const handleLogout = () => {
    sessionStorage.setItem('devflow_signed_out', '1');
    setStoredToken(null);
    setUser(null);
  };

  const handleQuickSwitchUser = async (email: string) => {
    const res = await api.login(email, 'devflow123');
    setStoredToken(res.token);
    setUser(res.user);
    await loadWorkspaceData(activeProjectId ?? undefined);
    notifyToast(`Switched session to ${res.user.name} (${res.user.role})`);
  };

  if (booting) {
    return (
      <div className="h-screen bg-[#0d0f13] flex items-center justify-center text-sm text-slate-400">
        Connecting to DevFlow workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#0d0f13] text-[#f3f4f6] flex">
      {/* 1. Leftmost Icon Rail */}
      <LeftRail
        activeSection={activeSection}
        onSelect={setActiveSection}
        user={user}
        wsConnected={wsConnected}
        onOpenSettings={() => setActiveSection('team')}
        onLogout={handleLogout}
      />

      {/* 2. Center Main Workspace */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#0f1117]">
        {/* Top Bar matching screenshot */}
        <header className="h-16 px-5 flex items-center justify-between border-b border-white/[0.06] shrink-0">
          {/* Project Switcher */}
          <div className="relative flex items-center gap-3">
            <button
              onClick={() => setShowProjectMenu((v) => !v)}
              className="flex items-center gap-2 text-[18px] font-semibold text-white tracking-tight hover:text-blue-300 transition-colors"
            >
              <span>{activeProject?.name || 'DevFlow Core'}</span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>
            {activeSprint && (
              <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {activeSprint.name}
              </span>
            )}

            {showProjectMenu && (
              <div className="absolute left-0 top-11 w-64 rounded-2xl bg-[#181c25] border border-white/10 shadow-2xl z-40 p-2">
                <div className="px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Projects
                </div>
                {projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelectProject(p.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                      p.id === activeProjectId
                        ? 'bg-blue-600/20 text-white'
                        : 'text-slate-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="font-medium">{p.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">{p.keyPrefix}</span>
                  </button>
                ))}
                {(user.role === 'ADMIN' || user.role === 'MANAGER') && (
                  <button
                    onClick={() => {
                      setShowProjectMenu(false);
                      setCreatingProject(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 mt-1 border-t border-white/[0.06] text-xs text-blue-400 hover:text-blue-300"
                  >
                    <FolderPlus className="w-3.5 h-3.5" /> New Project
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Center Segmented Control (List | Board | Calendar) */}
          {activeSection === 'workspace' && (
            <div className="flex items-center gap-1 bg-[#141720] p-1 rounded-xl border border-white/[0.06]">
              <button
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === 'list'
                    ? 'bg-white text-[#101218] shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
              <button
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === 'board'
                    ? 'bg-white text-[#101218] shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Board
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  viewMode === 'calendar'
                    ? 'bg-white text-[#101218] shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                Calendar
              </button>
            </div>
          )}

          {/* Right Actions: + Add task & ... */}
          <div className="flex items-center gap-2 relative">
            <button
              onClick={() => setCreatingTask(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-500 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add task
            </button>

            <button
              onClick={() => setShowMoreMenu((v) => !v)}
              className="w-9 h-9 rounded-xl bg-[#181c25] border border-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white"
              title="More options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-11 w-56 rounded-2xl bg-[#181c25] border border-white/10 shadow-2xl z-40 p-2 text-xs">
                <div className="px-3 py-1.5 text-[11px] text-slate-400 border-b border-white/[0.06] mb-1">
                  Role: <span className="font-mono text-blue-300">{user.role}</span> ·{' '}
                  <span className={wsConnected ? 'text-emerald-400' : 'text-amber-400'}>
                    {wsConnected ? 'WS Live' : 'Offline'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setShowMoreMenu(false);
                    setActiveSection('sprints');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-white/[0.05]"
                >
                  Open Sprint Planner
                </button>
                <button
                  onClick={() => {
                    setShowMoreMenu(false);
                    setActiveSection('analytics');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-white/[0.05]"
                >
                  View Team Analytics
                </button>
                <button
                  onClick={() => {
                    setShowMoreMenu(false);
                    setActiveSection('github');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-slate-200 hover:bg-white/[0.05]"
                >
                  GitHub Webhooks & PRs
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Sub-toolbar for Workspace (Search tasks... | Filters | Me | Show) */}
        {activeSection === 'workspace' && (
          <div className="px-5 py-3 flex items-center justify-between gap-4 shrink-0">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                className="w-full bg-transparent pl-8 pr-3 py-1.5 text-[13px] text-slate-200 placeholder-slate-500 outline-none focus:bg-white/[0.03] rounded-lg transition-colors"
              />
            </div>

            <div className="flex items-center gap-4 text-[12px] text-slate-400 relative">
              <button
                onClick={() => setShowFiltersMenu((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors ${
                  priorityFilter !== 'ALL' ? 'bg-blue-500/15 text-blue-300' : 'hover:text-slate-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>

              {showFiltersMenu && (
                <div className="absolute right-24 top-8 w-44 rounded-xl bg-[#181c25] border border-white/10 shadow-2xl z-30 p-2 space-y-1">
                  <div className="px-2 py-1 text-[10px] uppercase text-slate-500">Priority</div>
                  {['ALL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'].map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        setPriorityFilter(p);
                        setShowFiltersMenu(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs ${
                        priorityFilter === p ? 'bg-blue-600/20 text-white' : 'text-slate-300 hover:bg-white/[0.05]'
                      }`}
                    >
                      {p === 'ALL' ? 'All Priorities' : p}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={() => setOnlyMe((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors ${
                  onlyMe ? 'bg-blue-500/15 text-blue-300' : 'hover:text-slate-200'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5" />
                Me
              </button>

              <button
                onClick={() => setSprintScope((s) => (s === 'ALL' ? 'ACTIVE' : 'ALL'))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors ${
                  sprintScope === 'ACTIVE' ? 'bg-blue-500/15 text-blue-300' : 'hover:text-slate-200'
                }`}
                title="Toggle All Tasks vs Active Sprint"
              >
                <Eye className="w-3.5 h-3.5" />
                {sprintScope === 'ACTIVE' ? 'Sprint' : 'Show'}
              </button>
            </div>
          </div>
        )}

        {/* Active Content View */}
        {activeSection === 'workspace' && viewMode === 'board' && (
          <KanbanBoard
            tasks={filteredTasks}
            onSelectTask={setSelectedTask}
            onMoveTask={handleMoveTask}
          />
        )}
        {activeSection === 'workspace' && viewMode === 'list' && (
          <ListView
            tasks={filteredTasks}
            onSelectTask={setSelectedTask}
            onStatusChange={(id, status) => handleMoveTask(id, status, 0)}
          />
        )}
        {activeSection === 'workspace' && viewMode === 'calendar' && (
          <CalendarView tasks={filteredTasks} onSelectTask={setSelectedTask} />
        )}

        {activeSection === 'sprints' && (
          <SprintsView
            sprints={sprints}
            tasks={tasks}
            userRole={user.role}
            onCreateSprint={async (payload) => {
              if (!activeProjectId) return;
              const created = await api.createSprint(activeProjectId, payload);
              setSprints((prev) => [created, ...prev]);
              notifyToast(`Created ${created.name}`);
            }}
            onStartSprint={async (id) => {
              const started = await api.startSprint(id);
              setSprints((prev) =>
                prev.map((s) =>
                  s.id === started.id ? started : s.status === 'ACTIVE' ? { ...s, status: 'COMPLETED' } : s
                )
              );
              notifyToast(`Started ${started.name}`);
            }}
            onCompleteSprint={async (id) => {
              const done = await api.completeSprint(id);
              setSprints((prev) => prev.map((s) => (s.id === done.id ? done : s)));
              notifyToast(`Completed ${done.name}`);
            }}
            onAssignTaskSprint={async (taskId, sprintId) => {
              const updated = await api.updateTask(taskId, { sprintId });
              setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
              if (activeProjectId) {
                api.listSprints(activeProjectId).then(setSprints);
              }
            }}
            onSelectTask={setSelectedTask}
          />
        )}

        {activeSection === 'analytics' && <AnalyticsView data={analytics} />}

        {activeSection === 'github' && (
          <GitHubView
            project={activeProject}
            tasks={tasks}
            links={githubLinks}
            onLink={async (payload) => {
              const link = await api.linkGitHub(payload);
              setGithubLinks((prev) => [link, ...prev]);
              if (activeProjectId) api.listTasks(activeProjectId).then(setTasks);
              notifyToast(`Linked ${link.refId} to ${link.taskIssueKey}`);
            }}
            onMergePr={async (linkId) => {
              const updated = await api.mergePr(linkId);
              setGithubLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
              if (activeProjectId) api.listTasks(activeProjectId).then(setTasks);
              notifyToast(`Merged PR ${updated.refId}`);
            }}
            onSimulateWebhook={async (event, payload) => {
              await api.simulateWebhook(event, payload);
              if (activeProjectId) {
                const [t, l] = await Promise.all([
                  api.listTasks(activeProjectId),
                  api.listGitHubLinks(),
                ]);
                setTasks(t);
                setGithubLinks(l);
              }
            }}
          />
        )}

        {activeSection === 'team' && (
          <TeamRolesView
            users={users}
            currentUser={user}
            onUpdateRole={async (uid: number, role: Role) => {
              try {
                const updated = await api.updateUserRole(uid, role);
                setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
                notifyToast(`Updated ${updated.name} to ${updated.role}`);
              } catch (err) {
                notifyToast(err instanceof Error ? err.message : 'Admin role required');
              }
            }}
            onQuickSwitchUser={handleQuickSwitchUser}
          />
        )}
      </main>

      {/* 3. Right My Activity Panel */}
      <RightActivityPanel
        heatmap={heatmap}
        activities={activities}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkAllRead={async () => {
          await api.markAllNotificationsRead();
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          setUnreadCount(0);
        }}
        onMarkRead={async (id) => {
          await api.markNotificationRead(id);
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
          setUnreadCount((c) => Math.max(0, c - 1));
        }}
        onLogTrackedTime={async (minutes) => {
          await api.logTime({ minutes, projectId: activeProjectId ?? undefined });
          const hm = await api.getHeatmap();
          setHeatmap(hm);
          if (activeProjectId) api.getAnalytics(activeProjectId).then(setAnalytics);
          notifyToast(`Logged ${minutes}m to Working Time`);
        }}
      />

      {/* Task Create / Inspect Modal */}
      {(creatingTask || selectedTask) && (
        <TaskModal
          task={creatingTask ? null : selectedTask}
          isCreate={creatingTask}
          users={users}
          sprints={sprints}
          userRole={user.role}
          onClose={() => {
            setCreatingTask(false);
            setSelectedTask(null);
          }}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onLinkGitHub={async (payload) => {
            const link = await api.linkGitHub(payload);
            setGithubLinks((prev) => [link, ...prev]);
            if (activeProjectId) {
              const tList = await api.listTasks(activeProjectId);
              setTasks(tList);
              setSelectedTask(tList.find((t) => t.id === payload.taskId) || null);
            }
          }}
        />
      )}

      {/* New Project Modal */}
      {creatingProject && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md rounded-2xl bg-[#141720] border border-white/10 p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-white">Create New Project</h3>
            <input
              type="text"
              placeholder="Project Name (e.g. Payment Gateway)"
              value={newProjName}
              onChange={(e) => setNewProjName(e.target.value)}
              className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
              required
            />
            <input
              type="text"
              placeholder="Key Prefix (e.g. PAY)"
              value={newProjKey}
              onChange={(e) => setNewProjKey(e.target.value.toUpperCase())}
              maxLength={8}
              className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
              required
            />
            <input
              type="text"
              placeholder="GitHub Repo (e.g. devflow-org/payment-service)"
              value={newProjRepo}
              onChange={(e) => setNewProjRepo(e.target.value)}
              className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreatingProject(false)}
                className="px-3 py-2 text-xs text-slate-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-xs font-medium text-white"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Live Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#181c26] border border-blue-500/40 text-xs text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
