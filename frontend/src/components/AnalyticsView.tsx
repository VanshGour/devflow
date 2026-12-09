import React from 'react';
import { CheckCircle2, Clock, GitMerge, Zap } from 'lucide-react';
import type { AnalyticsData } from '../types';
import { Avatar } from './Avatar';

export function AnalyticsView({ data }: { data: AnalyticsData | null }) {
  if (!data) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
        Loading team productivity telemetry...
      </div>
    );
  }

  const completionRate =
    data.totalTasks > 0 ? Math.round((data.completedTasks / data.totalTasks) * 100) : 0;

  // SVG Burndown coordinates
  const maxBurn = Math.max(
    10,
    ...data.burndown.map((b) => Math.max(b.idealRemaining, b.actualRemaining))
  );
  const w = 440;
  const h = 170;
  const pad = 22;

  const toPoints = (getter: (b: AnalyticsData['burndown'][0]) => number) =>
    data.burndown
      .map((b, i) => {
        const x = pad + (i / Math.max(1, data.burndown.length - 1)) * (w - pad * 2);
        const y = h - pad - (getter(b) / maxBurn) * (h - pad * 2);
        return `${x},${y}`;
      })
      .join(' ');

  const maxVel = Math.max(
    10,
    ...data.sprintVelocity.map((v) => Math.max(v.committedPoints, v.completedPoints))
  );

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-white">Team Productivity & Sprint Analytics</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Real-time velocity, sprint burndown, GitHub PR throughput, and contributor workload.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Completion Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{completionRate}%</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {data.completedTasks} of {data.totalTasks} tasks completed
          </div>
        </div>

        <div className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Story Points Delivered</span>
            <Zap className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {data.completedStoryPoints}{' '}
            <span className="text-sm font-normal text-slate-500">/ {data.totalStoryPoints}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Across active & past sprints</div>
        </div>

        <div className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Focus Hours Logged</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">{data.totalHoursLogged}h</div>
          <div className="text-[11px] text-slate-500 mt-1">Tracked across team time logs</div>
        </div>

        <div className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>GitHub PR Throughput</span>
            <GitMerge className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-2">
            {data.mergedPullRequests}{' '}
            <span className="text-sm font-normal text-slate-500">/ {data.linkedPullRequests} PRs</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Merged vs linked pull requests</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Burndown Chart */}
        <div className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Active Sprint Burndown</h3>
              <p className="text-[11px] text-slate-400">Ideal trajectory vs remaining story points</p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-0.5 bg-slate-500 inline-block" /> Ideal
              </span>
              <span className="inline-flex items-center gap-1.5 text-blue-300">
                <span className="w-2.5 h-0.5 bg-blue-500 inline-block" /> Actual
              </span>
            </div>
          </div>

          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44">
            {[0.25, 0.5, 0.75].map((r) => (
              <line
                key={r}
                x1={pad}
                x2={w - pad}
                y1={pad + r * (h - pad * 2)}
                y2={pad + r * (h - pad * 2)}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 3"
              />
            ))}
            <polyline
              fill="none"
              stroke="#64748b"
              strokeWidth="2"
              strokeDasharray="5 4"
              points={toPoints((b) => b.idealRemaining)}
            />
            <polyline
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2.5"
              points={toPoints((b) => b.actualRemaining)}
            />
            {data.burndown.map((b, i) => {
              const x = pad + (i / Math.max(1, data.burndown.length - 1)) * (w - pad * 2);
              const y = h - pad - (b.actualRemaining / maxBurn) * (h - pad * 2);
              return (
                <g key={b.day}>
                  <circle cx={x} cy={y} r="3" fill="#60a5fa" />
                  <text x={x} y={h - 5} textAnchor="middle" fill="#64748b" fontSize="9">
                    {b.day}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Sprint Velocity Chart */}
        <div className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Sprint Velocity</h3>
              <p className="text-[11px] text-slate-400">Committed vs completed points per sprint</p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-sm bg-white/15 inline-block" /> Committed
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Completed
              </span>
            </div>
          </div>

          <div className="h-44 flex items-end gap-5 pt-4 px-2">
            {data.sprintVelocity.map((sp) => (
              <div key={sp.sprintName} className="flex-1 flex flex-col items-center h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1.5 h-32">
                  <div
                    className="w-6 rounded-t-md bg-white/15 transition-all"
                    style={{ height: `${Math.max(8, (sp.committedPoints / maxVel) * 100)}%` }}
                    title={`Committed: ${sp.committedPoints} pts`}
                  />
                  <div
                    className="w-6 rounded-t-md bg-gradient-to-t from-blue-600 to-emerald-400 transition-all"
                    style={{ height: `${Math.max(8, (sp.completedPoints / maxVel) * 100)}%` }}
                    title={`Completed: ${sp.completedPoints} pts`}
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-2 truncate max-w-full">
                  {sp.sprintName.split('·')[0].trim()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Member Productivity Table */}
      <div className="rounded-2xl bg-[#151821] border border-white/[0.06] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Engineering Contributor Breakdown</h3>
          <span className="text-[11px] text-slate-400">Cached via Redis / Spring Cache</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/[0.06] text-slate-400 bg-[#12151c]">
              <th className="py-2.5 px-4 font-medium">Engineer</th>
              <th className="py-2.5 px-4 font-medium">Role</th>
              <th className="py-2.5 px-4 font-medium">Assigned</th>
              <th className="py-2.5 px-4 font-medium">Completed</th>
              <th className="py-2.5 px-4 font-medium">Points Done</th>
              <th className="py-2.5 px-4 font-medium text-right">Hours Logged</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {data.memberProductivity.map((m) => (
              <tr key={m.userId} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar user={{ name: m.name, avatarColor: m.avatarColor }} size="sm" />
                    <span className="font-medium text-slate-100">{m.name}</span>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{m.role}</td>
                <td className="py-3 px-4 text-slate-300">{m.tasksAssigned}</td>
                <td className="py-3 px-4 text-emerald-400 font-medium">{m.tasksCompleted}</td>
                <td className="py-3 px-4 font-mono text-blue-300">{m.storyPointsCompleted} pts</td>
                <td className="py-3 px-4 text-right font-mono text-slate-300">{m.hoursLogged}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
