import React from 'react';
import { GitPullRequest } from 'lucide-react';
import type { TaskItem, TaskStatus } from '../types';
import { AvatarStack } from './Avatar';

const STATUS_BADGE: Record<TaskStatus, { label: string; cls: string }> = {
  TODO: { label: 'To Do', cls: 'bg-slate-500/15 text-slate-300 border-slate-500/20' },
  IN_PROGRESS: { label: 'In Progress', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/20' },
  REVIEW: { label: 'Review', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/20' },
  COMPLETED: { label: 'Completed', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20' },
};

const PRIORITY_DOT: Record<string, string> = {
  URGENT: 'bg-rose-500',
  HIGH: 'bg-amber-400',
  MEDIUM: 'bg-blue-400',
  LOW: 'bg-slate-500',
};

export function ListView({
  tasks,
  onSelectTask,
  onStatusChange,
}: {
  tasks: TaskItem[];
  onSelectTask: (t: TaskItem) => void;
  onStatusChange: (taskId: number, status: TaskStatus) => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto px-5 pb-6">
      <div className="rounded-2xl bg-[#151821] border border-white/[0.06] overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.06] text-[11px] uppercase tracking-wider text-slate-400 bg-[#12151c]">
              <th className="py-3 px-4 font-medium">Key</th>
              <th className="py-3 px-4 font-medium">Task</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium">Priority</th>
              <th className="py-3 px-4 font-medium">Sprint</th>
              <th className="py-3 px-4 font-medium">GitHub</th>
              <th className="py-3 px-4 font-medium">Assignees</th>
              <th className="py-3 px-4 font-medium text-right">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] text-[13px]">
            {tasks.map((t) => {
              const st = STATUS_BADGE[t.status];
              return (
                <tr
                  key={t.id}
                  onClick={() => onSelectTask(t)}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                    {t.issueKey}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-100">{t.title}</div>
                    <div className="text-xs text-slate-500 truncate max-w-md">{t.description}</div>
                  </td>
                  <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={t.status}
                      onChange={(e) => onStatusChange(t.id, e.target.value as TaskStatus)}
                      className={`text-xs font-medium px-2.5 py-1 rounded-lg border bg-transparent outline-none cursor-pointer ${st.cls}`}
                    >
                      <option value="TODO" className="bg-[#181c24] text-slate-100">To Do</option>
                      <option value="IN_PROGRESS" className="bg-[#181c24] text-slate-100">In Progress</option>
                      <option value="REVIEW" className="bg-[#181c24] text-slate-100">Review</option>
                      <option value="COMPLETED" className="bg-[#181c24] text-slate-100">Completed</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2 text-xs text-slate-300">
                      <span className={`w-2 h-2 rounded-full ${PRIORITY_DOT[t.priority] || 'bg-slate-400'}`} />
                      {t.priority}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                    {t.sprintName || 'Backlog'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {t.githubLinks.length > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                        <GitPullRequest className="w-3 h-3" />
                        {t.githubLinks[0].refId}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <AvatarStack users={t.assignees} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-300">
                    {t.storyPoints}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tasks.length === 0 && (
          <div className="py-12 text-center text-sm text-slate-500">No tasks match your current filters.</div>
        )}
      </div>
    </div>
  );
}
