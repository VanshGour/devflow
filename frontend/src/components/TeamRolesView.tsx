import React from 'react';
import { Check, Lock, Shield, ShieldCheck, X } from 'lucide-react';
import type { Role, User } from '../types';
import { Avatar } from './Avatar';

interface TeamRolesViewProps {
  users: User[];
  currentUser: User;
  onUpdateRole: (userId: number, role: Role) => Promise<void>;
  onQuickSwitchUser: (email: string) => Promise<void>;
}

const ROLE_BADGE: Record<Role, string> = {
  ADMIN: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
  MANAGER: 'bg-purple-500/15 text-purple-300 border-purple-500/25',
  DEVELOPER: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
};

const PERMISSIONS = [
  { label: 'Create & move Kanban tasks, log time, post comments', admin: true, manager: true, dev: true },
  { label: 'Link GitHub PRs, commits & inspect Analytics', admin: true, manager: true, dev: true },
  { label: 'Create projects, manage sprints & delete tasks', admin: true, manager: true, dev: false },
  { label: 'Delete projects & modify user RBAC roles', admin: true, manager: false, dev: false },
];

export function TeamRolesView({
  users,
  currentUser,
  onUpdateRole,
  onQuickSwitchUser,
}: TeamRolesViewProps) {
  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
            Team Members & Role-Based Access Control (RBAC)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Signed in as <span className="text-white font-medium">{currentUser.name}</span> ({currentUser.role}). Spring Security enforces permissions on every REST endpoint.
          </p>
        </div>
      </div>

      {/* Team Members Table */}
      <div className="rounded-2xl bg-[#151821] border border-white/[0.06] overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/[0.06] text-slate-400 bg-[#12151c]">
              <th className="py-3 px-4 font-medium">Member</th>
              <th className="py-3 px-4 font-medium">Title</th>
              <th className="py-3 px-4 font-medium">GitHub</th>
              <th className="py-3 px-4 font-medium">Role</th>
              <th className="py-3 px-4 font-medium text-right">Demo Persona Switch</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.02]">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <Avatar user={u} size="md" />
                    <div>
                      <div className="font-medium text-slate-100">{u.name}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-slate-300">{u.title}</td>
                <td className="py-3 px-4 font-mono text-slate-400">
                  @{u.githubUsername || 'dev'}
                </td>
                <td className="py-3 px-4">
                  {isAdmin ? (
                    <select
                      value={u.role}
                      onChange={(e) => onUpdateRole(u.id, e.target.value as Role)}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border bg-transparent outline-none cursor-pointer ${ROLE_BADGE[u.role]}`}
                    >
                      <option value="ADMIN" className="bg-[#181c24] text-white">ADMIN</option>
                      <option value="MANAGER" className="bg-[#181c24] text-white">MANAGER</option>
                      <option value="DEVELOPER" className="bg-[#181c24] text-white">DEVELOPER</option>
                    </select>
                  ) : (
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${ROLE_BADGE[u.role]}`}>
                      <Lock className="w-3 h-3" /> {u.role}
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-right">
                  {u.id === currentUser.id ? (
                    <span className="text-[11px] text-emerald-400 font-medium">Active Session</span>
                  ) : (
                    <button
                      onClick={() => onQuickSwitchUser(u.email)}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-blue-600/30 border border-white/10 text-[11px] text-slate-200 transition-colors"
                    >
                      Test as {u.role}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* RBAC Matrix */}
      <div className="rounded-2xl bg-[#151821] border border-white/[0.06] overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-semibold text-white">RBAC Permission Matrix</h3>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/[0.06] text-slate-400 bg-[#12151c]">
              <th className="py-2.5 px-4 font-medium">Capability</th>
              <th className="py-2.5 px-4 font-medium text-center">ADMIN</th>
              <th className="py-2.5 px-4 font-medium text-center">MANAGER</th>
              <th className="py-2.5 px-4 font-medium text-center">DEVELOPER</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {PERMISSIONS.map((p) => (
              <tr key={p.label}>
                <td className="py-3 px-4 text-slate-200">{p.label}</td>
                {[p.admin, p.manager, p.dev].map((allowed, i) => (
                  <td key={i} className="py-3 px-4 text-center">
                    {allowed ? (
                      <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                    ) : (
                      <X className="w-4 h-4 text-rose-400/70 mx-auto" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
