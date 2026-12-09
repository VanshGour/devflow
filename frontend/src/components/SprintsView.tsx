import React, { useState } from 'react';
import { Calendar, CheckCircle2, Play, Plus, Rocket } from 'lucide-react';
import type { Role, Sprint, TaskItem } from '../types';
import { AvatarStack } from './Avatar';

interface SprintsViewProps {
  sprints: Sprint[];
  tasks: TaskItem[];
  userRole: Role;
  onCreateSprint: (payload: { name: string; goal: string; startDate: string; endDate: string }) => Promise<void>;
  onStartSprint: (sprintId: number) => Promise<void>;
  onCompleteSprint: (sprintId: number) => Promise<void>;
  onAssignTaskSprint: (taskId: number, sprintId: number | null) => Promise<void>;
  onSelectTask: (task: TaskItem) => void;
}

export function SprintsView({
  sprints,
  tasks,
  userRole,
  onCreateSprint,
  onStartSprint,
  onCompleteSprint,
  onAssignTaskSprint,
  onSelectTask,
}: SprintsViewProps) {
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );

  const canManage = userRole === 'ADMIN' || userRole === 'MANAGER';
  const backlogTasks = tasks.filter((t) => !t.sprintId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onCreateSprint({ name, goal, startDate, endDate });
    setName('');
    setGoal('');
    setShowNew(false);
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Sprints & Backlog Planning</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Plan iterations, move tasks between backlog and sprints, and track story point commitment.
          </p>
        </div>
        {canManage ? (
          <button
            onClick={() => setShowNew((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-500 text-xs font-medium text-white shadow-lg shadow-blue-600/25"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Sprint
          </button>
        ) : (
          <span className="text-xs text-slate-500 border border-white/10 px-3 py-1.5 rounded-lg">
            Developer read-only sprint lifecycle
          </span>
        )}
      </div>

      {showNew && canManage && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#161922] border border-white/10 p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
        >
          <input
            type="text"
            placeholder="Sprint name (e.g. Sprint 16)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-[#0e1016] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
            required
          />
          <input
            type="text"
            placeholder="Sprint goal..."
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="bg-[#0e1016] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-[#0e1016] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-[#0e1016] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="px-3 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white"
            >
              Save Sprint
            </button>
          </div>
        </form>
      )}

      {/* Sprint Cards */}
      <div className="space-y-4">
        {sprints.map((sp) => {
          const spTasks = tasks.filter((t) => t.sprintId === sp.id);
          const pct =
            sp.totalPoints > 0 ? Math.round((sp.completedPoints / sp.totalPoints) * 100) : 0;

          return (
            <div
              key={sp.id}
              className="rounded-2xl bg-[#151821] border border-white/[0.07] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase tracking-wide ${
                      sp.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                        : sp.status === 'PLANNED'
                        ? 'bg-blue-500/15 text-blue-300 border border-blue-500/25'
                        : 'bg-slate-500/15 text-slate-400 border border-white/10'
                    }`}
                  >
                    {sp.status}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{sp.name}</h3>
                    <p className="text-xs text-slate-400">{sp.goal || 'No sprint goal set'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                    <Calendar className="w-3.5 h-3.5" />
                    {sp.startDate} → {sp.endDate}
                  </span>
                  <span className="text-xs font-mono text-slate-300 bg-white/[0.04] px-2.5 py-1 rounded-lg">
                    {sp.completedPoints}/{sp.totalPoints} pts ({pct}%)
                  </span>
                  {canManage && sp.status === 'PLANNED' && (
                    <button
                      onClick={() => onStartSprint(sp.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white"
                    >
                      <Play className="w-3 h-3" /> Start Sprint
                    </button>
                  )}
                  {canManage && sp.status === 'ACTIVE' && (
                    <button
                      onClick={() => onCompleteSprint(sp.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Complete
                    </button>
                  )}
                </div>
              </div>

              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="divide-y divide-white/[0.05] rounded-xl bg-[#11131a] border border-white/[0.04]">
                {spTasks.length === 0 ? (
                  <div className="py-5 text-center text-xs text-slate-500">
                    No tasks assigned to this sprint yet.
                  </div>
                ) : (
                  spTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => onSelectTask(t)}
                      className="flex items-center justify-between px-3.5 py-2.5 hover:bg-white/[0.03] cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-slate-500">{t.issueKey}</span>
                        <span className="text-slate-100 font-medium truncate">{t.title}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-white/[0.05] text-slate-300">
                          {t.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <AvatarStack users={t.assignees} />
                        <span className="font-mono text-slate-400 w-10 text-right">{t.storyPoints}p</span>
                        <select
                          value={t.sprintId || ''}
                          onChange={(e) =>
                            onAssignTaskSprint(t.id, e.target.value ? Number(e.target.value) : null)
                          }
                          className="bg-[#181c26] border border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-300 outline-none"
                        >
                          <option value="">Move to Backlog</option>
                          {sprints.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}

        {/* Backlog Bucket */}
        <div className="rounded-2xl bg-[#151821] border border-white/[0.07] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Rocket className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-white">Product Backlog</h3>
              <span className="text-xs text-slate-400">({backlogTasks.length})</span>
            </div>
          </div>

          <div className="divide-y divide-white/[0.05] rounded-xl bg-[#11131a] border border-white/[0.04]">
            {backlogTasks.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-500">
                Backlog is empty — all tasks are scheduled into sprints.
              </div>
            ) : (
              backlogTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => onSelectTask(t)}
                  className="flex items-center justify-between px-3.5 py-2.5 hover:bg-white/[0.03] cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-slate-500">{t.issueKey}</span>
                    <span className="text-slate-100 font-medium">{t.title}</span>
                  </div>
                  <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    <span className="font-mono text-slate-400">{t.storyPoints}p</span>
                    <select
                      value=""
                      onChange={(e) =>
                        onAssignTaskSprint(t.id, e.target.value ? Number(e.target.value) : null)
                      }
                      className="bg-[#181c26] border border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-300 outline-none"
                    >
                      <option value="">Assign to sprint...</option>
                      {sprints.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
