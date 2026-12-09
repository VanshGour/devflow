import React, { useState } from 'react';
import { Calendar, GitPullRequest, ListChecks, MessageSquare, Paperclip } from 'lucide-react';
import type { TaskItem, TaskStatus } from '../types';
import { AvatarStack } from './Avatar';

interface KanbanBoardProps {
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
  onMoveTask: (taskId: number, status: TaskStatus, position: number) => void;
}

const COLUMNS: { status: TaskStatus; label: string; dotColor: string }[] = [
  { status: 'TODO', label: 'To Do', dotColor: 'bg-slate-400' },
  { status: 'IN_PROGRESS', label: 'In Progress', dotColor: 'bg-amber-400' },
  { status: 'REVIEW', label: 'Review', dotColor: 'bg-sky-400' },
  { status: 'COMPLETED', label: 'Completed', dotColor: 'bg-emerald-400' },
];

const CATEGORY_STYLES: Record<string, string> = {
  Design: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
  Development: 'bg-teal-500/15 text-teal-300 border-teal-500/20',
  Backend: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/20',
  DevOps: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/20',
  Security: 'bg-rose-500/15 text-rose-300 border-rose-500/20',
  Marketing: 'bg-purple-500/15 text-purple-300 border-purple-500/20',
  Improvement: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
  Content: 'bg-pink-500/15 text-pink-300 border-pink-500/20',
};

function formatDueLabel(dueDate?: string | null): { text: string; urgent: boolean } | null {
  if (!dueDate) return null;
  const target = new Date(dueDate + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return { text: 'Due in Today', urgent: true };
  if (diffDays === 1) return { text: 'Due Tomorrow', urgent: true };
  if (diffDays < 0) return { text: 'Overdue', urgent: true };
  const month = target.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return { text: `Due in ${month}`, urgent: false };
}

export function KanbanBoard({ tasks, onSelectTask, onMoveTask }: KanbanBoardProps) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [hoverCol, setHoverCol] = useState<TaskStatus | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: number) => {
    setDraggingId(taskId);
    e.dataTransfer.setData('text/plain', String(taskId));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const rawId = e.dataTransfer.getData('text/plain');
    const taskId = Number(rawId || draggingId);
    setDraggingId(null);
    setHoverCol(null);
    if (!taskId) return;
    const targetCount = tasks.filter((t) => t.status === targetStatus).length;
    onMoveTask(taskId, targetStatus, targetCount);
  };

  return (
    <div className="flex-1 overflow-x-auto overflow-y-hidden px-5 pb-4 pt-1">
      <div className="grid grid-cols-4 gap-3.5 min-w-[960px] h-full">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          const isDropTarget = hoverCol === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                setHoverCol(col.status);
              }}
              onDragLeave={() => setHoverCol(null)}
              onDrop={(e) => handleDrop(e, col.status)}
              className={`flex flex-col h-full rounded-2xl transition-colors ${
                isDropTarget ? 'bg-blue-500/[0.06] ring-1 ring-blue-500/30' : ''
              }`}
            >
              {/* Column Header Pill */}
              <div className="flex items-center justify-between px-3 py-2.5 mb-2.5 rounded-xl bg-[#151821] border border-white/[0.05]">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                  <span className="text-[13px] font-medium text-slate-100">{col.label}</span>
                  <span className="text-[12px] text-slate-400 font-medium">({colTasks.length})</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {colTasks.reduce((acc, t) => acc + (t.storyPoints || 0), 0)} pts
                </span>
              </div>

              {/* Cards Stack */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1 pb-4">
                {colTasks.map((task) => {
                  const badgeStyle =
                    CATEGORY_STYLES[task.category] ||
                    'bg-slate-500/15 text-slate-300 border-slate-500/20';
                  const due = formatDueLabel(task.dueDate);
                  const isDragging = draggingId === task.id;
                  const prCount = task.githubLinks?.length || 0;

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setHoverCol(null);
                      }}
                      onClick={() => onSelectTask(task)}
                      className={`group cursor-pointer rounded-2xl bg-[#161922] hover:bg-[#1b1f2a] border border-white/[0.06] hover:border-white/[0.12] p-4 transition-all duration-150 ${
                        isDragging ? 'card-dragging opacity-90' : ''
                      }`}
                    >
                      {/* Top Tag & Due Date */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-md border ${badgeStyle}`}
                          >
                            {task.category}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">{task.issueKey}</span>
                        </div>
                        {due && (
                          <span
                            className={`text-[11px] font-medium ${
                              due.urgent ? 'text-rose-400' : 'text-slate-400'
                            }`}
                          >
                            {due.text}
                          </span>
                        )}
                      </div>

                      {/* Title & Description */}
                      <h3 className="text-[14px] font-semibold text-slate-100 leading-snug mb-1.5 group-hover:text-white">
                        {task.title}
                      </h3>
                      <p className="text-[12px] text-slate-400 leading-relaxed line-clamp-3 mb-3">
                        {task.description}
                      </p>

                      {/* Optional Preview Mockups (like Healthcare App card in screenshot) */}
                      {task.previewImages && task.previewImages.length > 0 && (
                        <div className="grid grid-cols-4 gap-1.5 mb-3">
                          <div className="h-12 rounded-lg bg-gradient-to-br from-sky-500/20 to-blue-600/20 border border-white/10 p-1.5 flex flex-col justify-between">
                            <div className="w-5 h-1 rounded bg-sky-400/60" />
                            <div className="w-full h-4 rounded bg-white/10" />
                          </div>
                          <div className="h-12 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-white/10 p-1.5 flex flex-col justify-between">
                            <div className="w-4 h-1 rounded bg-purple-400/60" />
                            <div className="w-full h-4 rounded bg-white/10" />
                          </div>
                          <div className="h-12 rounded-lg bg-gradient-to-br from-emerald-500/20 to-teal-600/20 border border-white/10 p-1.5 flex flex-col justify-between">
                            <div className="w-5 h-1 rounded bg-emerald-400/60" />
                            <div className="w-full h-4 rounded bg-white/10" />
                          </div>
                          <div className="h-12 rounded-lg bg-[#1e222d] border border-white/10 flex items-center justify-center text-[11px] font-semibold text-slate-300">
                            +2
                          </div>
                        </div>
                      )}

                      {/* Linked GitHub Pill if any */}
                      {prCount > 0 && (
                        <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                          {task.githubLinks.slice(0, 2).map((gl) => (
                            <span
                              key={gl.id}
                              className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                                gl.state === 'MERGED'
                                  ? 'bg-purple-500/15 text-purple-300 border-purple-500/25'
                                  : gl.type === 'PULL_REQUEST'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                                  : 'bg-slate-500/15 text-slate-300 border-white/10'
                              }`}
                            >
                              <GitPullRequest className="w-2.5 h-2.5" />
                              {gl.refId}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Footer: Assignees + Metadata Icons */}
                      <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
                        <AvatarStack users={task.assignees} />

                        <div className="flex items-center gap-2.5 text-slate-400">
                          <span
                            className="inline-flex items-center gap-1 text-[11px] hover:text-slate-200"
                            title="Comments"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            {task.commentsCount > 0 && <span>{task.commentsCount}</span>}
                          </span>
                          <span
                            className="inline-flex items-center gap-1 text-[11px] hover:text-slate-200"
                            title="Attachments & Links"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            {task.attachmentsCount + prCount > 0 && (
                              <span>{task.attachmentsCount + prCount}</span>
                            )}
                          </span>
                          <span
                            className="inline-flex items-center gap-1 text-[11px] hover:text-slate-200"
                            title="Subtasks"
                          >
                            <ListChecks className="w-3.5 h-3.5" />
                            {task.subtasksTotal > 0 && (
                              <span>
                                {task.subtasksCompleted}/{task.subtasksTotal}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {colTasks.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-white/[0.08] py-10 text-center text-xs text-slate-500">
                    Drop tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
