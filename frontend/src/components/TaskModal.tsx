import React, { useEffect, useState } from 'react';
import { GitPullRequest, MessageSquare, Send, Trash2, X } from 'lucide-react';
import type { Role, Sprint, TaskComment, TaskItem, TaskPriority, TaskStatus, User } from '../types';
import { api } from '../api/client';
import { Avatar } from './Avatar';

interface TaskModalProps {
  task: TaskItem | null;
  isCreate?: boolean;
  users: User[];
  sprints: Sprint[];
  userRole: Role;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, taskId?: number) => Promise<void>;
  onDelete?: (taskId: number) => Promise<void>;
  onLinkGitHub?: (payload: {
    taskId: number;
    type: 'PULL_REQUEST' | 'COMMIT';
    repo: string;
    refId: string;
    title: string;
    branch: string;
  }) => Promise<void>;
}

const CATEGORIES = ['Design', 'Development', 'Backend', 'DevOps', 'Security', 'Improvement', 'Marketing'];

export function TaskModal({
  task,
  isCreate = false,
  users,
  sprints,
  userRole,
  onClose,
  onSave,
  onDelete,
  onLinkGitHub,
}: TaskModalProps) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState<TaskStatus>(task?.status || 'TODO');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority || 'MEDIUM');
  const [category, setCategory] = useState(task?.category || 'Development');
  const [storyPoints, setStoryPoints] = useState(task?.storyPoints ?? 3);
  const [dueDate, setDueDate] = useState(task?.dueDate || '');
  const [sprintId, setSprintId] = useState<string>(task?.sprintId ? String(task.sprintId) : '');
  const [assigneeIds, setAssigneeIds] = useState<number[]>(
    task?.assignees.map((a) => a.id) || []
  );

  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [prRef, setPrRef] = useState('');
  const [prTitle, setPrTitle] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task && !isCreate) {
      api.listComments(task.id).then(setComments).catch(() => {});
    }
  }, [task, isCreate]);

  const toggleAssignee = (id: number) => {
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          title,
          description,
          status,
          priority,
          category,
          storyPoints: Number(storyPoints),
          dueDate: dueDate || null,
          sprintId: sprintId ? Number(sprintId) : null,
          assigneeIds,
        },
        task?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleAddComment = async () => {
    if (!task || !commentText.trim()) return;
    const created = await api.addComment(task.id, commentText);
    setComments((prev) => [...prev, created]);
    setCommentText('');
  };

  const handleAttachPr = async () => {
    if (!task || !onLinkGitHub || !prRef.trim()) return;
    await onLinkGitHub({
      taskId: task.id,
      type: prRef.startsWith('#') ? 'PULL_REQUEST' : 'COMMIT',
      repo: 'devflow-org/devflow-core',
      refId: prRef.trim(),
      title: prTitle.trim() || `Update for ${task.issueKey}`,
      branch: `feat/${task.issueKey.toLowerCase()}`,
    });
    setPrRef('');
    setPrTitle('');
  };

  const canDelete = userRole === 'ADMIN' || userRole === 'MANAGER';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#141720] border border-white/10 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.07]">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/25">
              {isCreate ? 'NEW TASK' : task?.issueKey}
            </span>
            <h3 className="text-sm font-semibold text-white">
              {isCreate ? 'Create Engineering Task' : 'Task Inspector & Collaboration'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {!isCreate && task && canDelete && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(task.id);
                  onClose();
                }}
                className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10"
                title="Delete Task (Admin / Manager)"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement Redis Pub/Sub task synchronization"
              className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1.5">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe technical scope, acceptance criteria, or API notes..."
              className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="REVIEW">Review</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Story Points</label>
              <input
                type="number"
                min={1}
                max={21}
                value={storyPoints}
                onChange={(e) => setStoryPoints(Number(e.target.value))}
                className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Sprint</label>
              <select
                value={sprintId}
                onChange={(e) => setSprintId(e.target.value)}
                className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
              >
                <option value="">Backlog</option>
                {sprints.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} ({sp.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1.5">Assignees</label>
            <div className="flex flex-wrap gap-2">
              {users.map((u) => {
                const selected = assigneeIds.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleAssignee(u.id)}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition-colors ${
                      selected
                        ? 'bg-blue-600/20 border-blue-500/50 text-white'
                        : 'bg-[#0d0f14] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Avatar user={u} size="xs" />
                    <span>{u.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-500 text-xs font-medium text-white shadow-lg shadow-blue-600/25 disabled:opacity-50"
            >
              {saving ? 'Saving...' : isCreate ? 'Create Task' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* GitHub & Comments section for existing tasks */}
        {!isCreate && task && (
          <div className="px-6 pb-6 pt-2 border-t border-white/[0.07] space-y-5">
            {/* GitHub Links */}
            <div>
              <h4 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-2.5">
                <GitPullRequest className="w-3.5 h-3.5 text-emerald-400" />
                Linked GitHub PRs & Commits
              </h4>
              {task.githubLinks.length > 0 && (
                <div className="space-y-1.5 mb-2.5">
                  {task.githubLinks.map((gl) => (
                    <div
                      key={gl.id}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0d0f14] border border-white/[0.06] text-xs"
                    >
                      <span className="text-slate-200 truncate">
                        <span className="font-mono text-blue-400 mr-2">{gl.refId}</span>
                        {gl.title}
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/[0.06] text-slate-300">
                        {gl.state}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={prRef}
                  onChange={(e) => setPrRef(e.target.value)}
                  placeholder="#150 or sha"
                  className="w-28 bg-[#0d0f14] border border-white/10 rounded-xl px-3 py-1.5 text-xs font-mono text-white outline-none"
                />
                <input
                  type="text"
                  value={prTitle}
                  onChange={(e) => setPrTitle(e.target.value)}
                  placeholder="PR title or commit message"
                  className="flex-1 bg-[#0d0f14] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={handleAttachPr}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white"
                >
                  Attach
                </button>
              </div>
            </div>

            {/* Comments */}
            <div>
              <h4 className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-2.5">
                <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                Discussion ({comments.length})
              </h4>
              <div className="space-y-2.5 max-h-40 overflow-y-auto mb-3">
                {comments.map((c) => (
                  <div key={c.id} className="flex items-start gap-2.5 bg-[#0d0f14] rounded-xl p-2.5 border border-white/[0.05]">
                    <Avatar user={c.author} size="sm" />
                    <div>
                      <div className="text-[11px] font-semibold text-slate-200">{c.author.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{c.content}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddComment();
                    }
                  }}
                  placeholder="Write a comment..."
                  className="flex-1 bg-[#0d0f14] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleAddComment}
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
