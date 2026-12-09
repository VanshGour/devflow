import React from 'react';
import type { User } from '../types';

export function Avatar({
  user,
  size = 'md',
}: {
  user?: Pick<User, 'name' | 'avatarColor'> | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const dims = {
    xs: 'w-5 h-5 text-[9px]',
    sm: 'w-6 h-6 text-[10px]',
    md: 'w-7 h-7 text-[11px]',
    lg: 'w-9 h-9 text-xs',
  }[size];

  if (!user) {
    return (
      <div
        className={`${dims} rounded-full border border-white/15 bg-white/[0.03] flex items-center justify-center text-slate-400`}
        title="Unassigned"
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 stroke-current fill-none" strokeWidth="1.8">
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 19.5c1.5-3.2 4-4.5 7-4.5s5.5 1.3 7 4.5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`${dims} rounded-full flex items-center justify-center font-semibold text-white ring-2 ring-[#161922] shrink-0 select-none`}
      style={{ backgroundColor: user.avatarColor || '#3b82f6' }}
      title={user.name}
    >
      {initials}
    </div>
  );
}

export function AvatarStack({ users }: { users: User[] }) {
  if (!users || users.length === 0) {
    return <Avatar user={null} size="md" />;
  }
  const visible = users.slice(0, 3);
  const extra = users.length - visible.length;
  return (
    <div className="flex items-center -space-x-2">
      {visible.map((u) => (
        <Avatar key={u.id} user={u} size="md" />
      ))}
      {extra > 0 && (
        <div className="w-7 h-7 rounded-full bg-[#242936] text-[10px] font-semibold text-slate-200 flex items-center justify-center ring-2 ring-[#161922]">
          +{extra}
        </div>
      )}
    </div>
  );
}
