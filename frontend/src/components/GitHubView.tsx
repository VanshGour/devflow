import React, { useState } from 'react';
import { ExternalLink, GitBranch, GitCommit, GitPullRequest, Webhook } from 'lucide-react';
import type { GitHubLink, Project, TaskItem } from '../types';

interface GitHubViewProps {
  project: Project | null;
  tasks: TaskItem[];
  links: GitHubLink[];
  onLink: (payload: {
    taskId: number;
    type: 'PULL_REQUEST' | 'COMMIT';
    repo: string;
    refId: string;
    title: string;
    branch: string;
  }) => Promise<void>;
  onMergePr: (linkId: number) => Promise<void>;
  onSimulateWebhook: (event: 'pull_request' | 'push', payload: Record<string, unknown>) => Promise<void>;
}

export function GitHubView({
  project,
  tasks,
  links,
  onLink,
  onMergePr,
  onSimulateWebhook,
}: GitHubViewProps) {
  const [taskId, setTaskId] = useState<number>(tasks[0]?.id || 0);
  const [type, setType] = useState<'PULL_REQUEST' | 'COMMIT'>('PULL_REQUEST');
  const [refId, setRefId] = useState('#148');
  const [title, setTitle] = useState('feat: stream sprint updates over Redis Pub/Sub');
  const [branch, setBranch] = useState('feat/realtime-redis');
  const [simResult, setSimResult] = useState<string | null>(null);

  const selectedTask = tasks.find((t) => t.id === (taskId || tasks[0]?.id));

  const handleAttach = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = taskId || tasks[0]?.id;
    if (!targetId) return;
    await onLink({
      taskId: targetId,
      type,
      repo: project?.githubRepo || 'devflow-org/devflow-core',
      refId,
      title,
      branch,
    });
  };

  const triggerWebhookDemo = async () => {
    const key = selectedTask?.issueKey || 'DEV-101';
    const num = Math.floor(200 + Math.random() * 90);
    await onSimulateWebhook('pull_request', {
      repository: { full_name: project?.githubRepo || 'devflow-org/devflow-core' },
      pull_request: {
        number: num,
        title: `fix(${key}): automated webhook merge sync`,
        state: 'closed',
        merged: true,
        html_url: `https://github.com/${project?.githubRepo || 'devflow-org/devflow-core'}/pull/${num}`,
        head: { ref: `fix/${key.toLowerCase()}` },
        user: { login: 'github-actions' },
      },
    });
    setSimResult(`Webhook processed: PR #${num} auto-linked to ${key} and moved to Completed.`);
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-blue-400" />
            GitHub Commits, Pull Requests & Webhooks
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Repository: <span className="font-mono text-slate-200">{project?.githubRepo || 'devflow-org/devflow-core'}</span> · Mention issue keys like <span className="font-mono text-blue-400">DEV-104</span> in PRs or commits to auto-link.
          </p>
        </div>

        <button
          onClick={triggerWebhookDemo}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-xs font-medium text-purple-200 transition-colors"
        >
          <Webhook className="w-3.5 h-3.5" />
          Simulate GitHub PR Merge Webhook
        </button>
      </div>

      {simResult && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-2.5 text-xs text-emerald-300">
          {simResult}
        </div>
      )}

      {/* Link PR / Commit Form */}
      <form
        onSubmit={handleAttach}
        className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4 grid grid-cols-1 md:grid-cols-6 gap-3"
      >
        <select
          value={taskId || tasks[0]?.id || ''}
          onChange={(e) => setTaskId(Number(e.target.value))}
          className="bg-[#0e1016] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
        >
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.issueKey} · {t.title.slice(0, 22)}
            </option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => setType(e.target.value as 'PULL_REQUEST' | 'COMMIT')}
          className="bg-[#0e1016] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
        >
          <option value="PULL_REQUEST">Pull Request</option>
          <option value="COMMIT">Commit SHA</option>
        </select>

        <input
          type="text"
          value={refId}
          onChange={(e) => setRefId(e.target.value)}
          placeholder="#148 or 8f2a19c"
          className="bg-[#0e1016] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
        />

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="PR or commit message"
          className="md:col-span-2 bg-[#0e1016] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
        />

        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-500 text-xs font-medium text-white"
        >
          Link to Task
        </button>
      </form>

      {/* Links List */}
      <div className="rounded-2xl bg-[#151821] border border-white/[0.06] divide-y divide-white/[0.05]">
        {links.map((gl) => (
          <div key={gl.id} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-white/[0.02]">
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  gl.state === 'MERGED'
                    ? 'bg-purple-500/15 text-purple-300'
                    : gl.type === 'PULL_REQUEST'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-blue-500/15 text-blue-300'
                }`}
              >
                {gl.type === 'PULL_REQUEST' ? (
                  <GitPullRequest className="w-4 h-4" />
                ) : (
                  <GitCommit className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-blue-400">{gl.taskIssueKey}</span>
                  <span className="text-sm font-medium text-slate-100">{gl.title}</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                      gl.state === 'MERGED'
                        ? 'bg-purple-500/20 text-purple-300'
                        : gl.state === 'OPEN'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-500/20 text-slate-300'
                    }`}
                  >
                    {gl.state}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1 font-mono">
                  {gl.repo} · {gl.refId} · branch <span className="text-slate-300">{gl.branch}</span> · by {gl.author} ·{' '}
                  <span className="text-emerald-400">+{gl.additions}</span>{' '}
                  <span className="text-rose-400">-{gl.deletions}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {gl.type === 'PULL_REQUEST' && gl.state === 'OPEN' && (
                <button
                  onClick={() => onMergePr(gl.id)}
                  className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white"
                >
                  Merge PR
                </button>
              )}
              <a
                href={gl.url}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300"
                title="Open on GitHub"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
