import React from 'react';
import type { TaskItem } from '../types';

export function CalendarView({
  tasks,
  onSelectTask,
}: {
  tasks: TaskItem[];
  onSelectTask: (t: TaskItem) => void;
}) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="flex-1 overflow-y-auto px-5 pb-6">
      <div className="rounded-2xl bg-[#151821] border border-white/[0.06] p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-100">{monthLabel} · Due Dates & Releases</h3>
          <span className="text-xs text-slate-400">
            {tasks.filter((t) => t.dueDate).length} scheduled tasks
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 text-[11px] text-slate-400 font-medium mb-2 px-1">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {cells.map((day, idx) => {
            if (day === null) {
              return <div key={idx} className="min-h-[96px] rounded-xl bg-white/[0.015]" />;
            }
            const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayTasks = tasks.filter((t) => t.dueDate === iso);
            const isToday = day === now.getDate();

            return (
              <div
                key={idx}
                className={`min-h-[96px] rounded-xl p-2 border transition-colors ${
                  isToday
                    ? 'bg-blue-500/[0.08] border-blue-500/40'
                    : 'bg-[#181c26] border-white/[0.05]'
                }`}
              >
                <div className={`text-xs font-medium mb-1.5 ${isToday ? 'text-blue-400' : 'text-slate-400'}`}>
                  {day}
                </div>
                <div className="space-y-1">
                  {dayTasks.slice(0, 3).map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onSelectTask(t)}
                      className="w-full text-left text-[11px] px-2 py-1 rounded-md bg-[#222736] hover:bg-blue-600/30 text-slate-200 truncate block"
                    >
                      <span className="font-mono text-[10px] text-blue-400 mr-1">{t.issueKey}</span>
                      {t.title}
                    </button>
                  ))}
                  {dayTasks.length > 3 && (
                    <div className="text-[10px] text-slate-500 px-1">+{dayTasks.length - 3} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
