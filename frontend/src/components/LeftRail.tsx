import React from 'react';
import {
  BarChart3,
  ClipboardList,
  GitBranch,
  Home,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import type { User } from '../types';
import { Avatar } from './Avatar';

export type NavSection = 'workspace' | 'sprints' | 'analytics' | 'github' | 'team';

interface LeftRailProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  user: User;
  wsConnected: boolean;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export function LeftRail({
  activeSection,
  onSelect,
  user,
  wsConnected,
  onOpenSettings,
  onLogout,
}: LeftRailProps) {
  const navItems: { id: NavSection; label: string; icon: React.ReactNode }[] = [
    { id: 'workspace', label: 'Board & Tasks', icon: <Home className="w-[18px] h-[18px]" /> },
    { id: 'sprints', label: 'Sprints & Backlog', icon: <ClipboardList className="w-[18px] h-[18px]" /> },
    { id: 'analytics', label: 'Team Analytics', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
    { id: 'github', label: 'GitHub PRs & Commits', icon: <GitBranch className="w-[18px] h-[18px]" /> },
    { id: 'team', label: 'Team & RBAC Roles', icon: <Users className="w-[18px] h-[18px]" /> },
  ];

  return (
    <aside className="w-[66px] shrink-0 bg-[#0d0f13] border-r border-white/[0.06] flex flex-col items-center py-4 justify-between select-none">
      <div className="flex flex-col items-center gap-6">
        {/* DevFlow wave-sphere logo matching screenshot emblem */}
        <button
          onClick={() => onSelect('workspace')}
          className="w-9 h-9 rounded-full overflow-hidden shadow-lg shadow-blue-500/20 ring-1 ring-white/15 hover:scale-105 transition-transform"
          title="DevFlow Engineering Platform"
        >
          <svg viewBox="0 0 36 36" className="w-full h-full">
            <defs>
              <linearGradient id="dfGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="50%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </linearGradient>
            </defs>
            <circle cx="18" cy="18" r="18" fill="url(#dfGrad)" />
            <path
              d="M0 19 C8 14, 15 24, 24 18 C30 14, 34 17, 36 16 L36 36 L0 36 Z"
              fill="#e0f2fe"
              opacity="0.92"
            />
            <path
              d="M0 24 C10 19, 18 28, 28 22 C33 19, 35 21, 36 20 L36 36 L0 36 Z"
              fill="#3b82f6"
              opacity="0.6"
            />
          </svg>
        </button>

        <nav className="flex flex-col items-center gap-2.5">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                title={item.label}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                  active
                    ? 'bg-white text-[#101218] shadow-md shadow-white/10'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.06]'
                }`}
              >
                {item.icon}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col items-center gap-3">
        <button
          onClick={onOpenSettings}
          title="Project & Integration Settings"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] transition-colors"
        >
          <Settings className="w-[18px] h-[18px]" />
        </button>
        <button
          onClick={onLogout}
          title="Switch Account / Sign Out"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-white/[0.06] transition-colors"
        >
          <LogOut className="w-[18px] h-[18px]" />
        </button>

        <div className="relative pt-1" title={`${user.name} (${user.role}) · ${wsConnected ? 'Live WS' : 'Reconnecting'}`}>
          <Avatar user={user} size="lg" />
          <span
            className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#0d0f13] ${
              wsConnected ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
        </div>
      </div>
    </aside>
  );
}
