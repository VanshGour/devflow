import React, { useEffect, useState } from 'react';
import { Bell, Calendar as CalendarIcon, ChevronDown, ListFilter, Pause, Play } from 'lucide-react';
import type { ActivityItem, HeatmapCell, NotificationItem } from '../types';

interface RightActivityPanelProps {
  heatmap: HeatmapCell[];
  activities: ActivityItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  onMarkAllRead: () => void;
  onMarkRead: (id: number) => void;
  onLogTrackedTime: (minutes: number) => Promise<void>;
}

function formatDuration(totalSeconds: number) {
  const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

function formatHoursMinutes(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function formatClockTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  } catch {
    return 'now';
  }
}

export function RightActivityPanel({
  heatmap,
  activities,
  notifications,
  unreadCount,
  onMarkAllRead,
  onMarkRead,
  onLogTrackedTime,
}: RightActivityPanelProps) {
  const [selectedCellIdx, setSelectedCellIdx] = useState<number>(17);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [inboxScope, setInboxScope] = useState<'today' | 'all'>('today');
  const [showBellMenu, setShowBellMenu] = useState(false);

  // Live stopwatch starting at 03:37:52 (13072s) matching visual feel, persisting increments on pause
  const [elapsedSeconds, setElapsedSeconds] = useState(3 * 3600 + 37 * 60 + 52);
  const [running, setRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const toggleTimer = async () => {
    if (running) {
      setRunning(false);
      const minsToLog = Math.max(1, Math.round(sessionSeconds / 60));
      setSessionSeconds(0);
      await onLogTrackedTime(minsToLog);
    } else {
      setRunning(true);
    }
  };

  const activeIdx = hoveredIdx !== null ? hoveredIdx : selectedCellIdx;
  const cells = heatmap.length === 35 ? heatmap : Array.from({ length: 35 }, (_, i) => ({
    date: `2026-12-${String((i % 28) + 1).padStart(2, '0')}`,
    dayOfWeek: i % 7,
    minutes: i % 5 === 0 ? 0 : i % 3 === 0 ? 515 : 270,
  }));

  const filteredActivities =
    inboxScope === 'today' ? activities.slice(0, 8) : activities;

  return (
    <aside className="w-[310px] shrink-0 bg-[#101218] border-l border-white/[0.06] flex flex-col h-full select-none relative">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h2 className="text-[15px] font-semibold text-slate-100 tracking-tight">My Activity</h2>
        <div className="relative">
          <button
            onClick={() => setShowBellMenu((v) => !v)}
            className="w-8 h-8 rounded-xl bg-[#181c25] border border-white/[0.07] flex items-center justify-center text-slate-300 hover:text-white hover:border-white/15 transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-blue-500 text-[10px] font-bold text-white flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showBellMenu && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#181c25] border border-white/10 shadow-2xl z-50 p-3">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/[0.06]">
                <span className="text-xs font-semibold text-slate-200">Notifications</span>
                <button
                  onClick={onMarkAllRead}
                  className="text-[11px] text-blue-400 hover:text-blue-300"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">You're all caught up.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => onMarkRead(n.id)}
                      className={`p-2 rounded-xl cursor-pointer transition-colors ${
                        n.read ? 'bg-transparent opacity-60' : 'bg-blue-500/10 border border-blue-500/20'
                      }`}
                    >
                      <div className="text-xs font-medium text-slate-100">{n.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Working Time Heatmap */}
      <div className="px-5 py-2">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[12px] font-medium text-slate-300">Working Time</span>
          <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-[10px] text-slate-400 mb-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] heatmap-hatch border border-white/10" />
            0h
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#2a3f6e]" />
            &gt;2h
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#4870c4]" />
            &gt;4h
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[3px] bg-[#7ba4f7]" />
            &gt;8h
          </span>
        </div>

        {/* 7x5 Heatmap Grid with floating tooltip */}
        <div className="relative">
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              const mins = cell.minutes;
              let colorCls = 'heatmap-hatch border border-white/[0.06]';
              if (mins >= 480) colorCls = 'bg-[#7ba4f7]';
              else if (mins >= 240) colorCls = 'bg-[#4870c4]';
              else if (mins >= 120) colorCls = 'bg-[#2a3f6e]';

              const isActive = activeIdx === idx;

              return (
                <div key={idx} className="relative">
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setSelectedCellIdx(idx)}
                    className={`w-full aspect-square rounded-[5px] transition-all ${colorCls} ${
                      isActive ? 'ring-2 ring-white/80 scale-105' : 'hover:opacity-90'
                    }`}
                  />
                  {isActive && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-[#0b0d11] border border-white/15 text-[10px] font-mono text-white whitespace-nowrap shadow-xl z-20 pointer-events-none">
                      {formatHoursMinutes(mins)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 gap-1.5 mt-2 text-center text-[10px] text-slate-500">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>
        </div>
      </div>

      {/* Inbox Feed */}
      <div className="flex-1 flex flex-col min-h-0 px-5 pt-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[13px] font-semibold text-slate-100">Inbox</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setInboxScope((s) => (s === 'today' ? 'all' : 'today'))}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
            >
              {inboxScope === 'today' ? 'Today' : 'All'}
              <ChevronDown className="w-3 h-3" />
            </button>
            <ListFilter className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          {filteredActivities.map((act) => {
            const isSystem = act.actorName === 'System' || act.actorName === 'GitHub';
            const initials = act.actorName
              .split(' ')
              .map((s) => s[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            // Highlight target phrase in crisp blue matching screenshot
            const highlight = act.highlightText;
            const detail = act.detailText || '';
            const idx = highlight ? detail.indexOf(highlight) : -1;

            return (
              <div key={act.id} className="flex items-start gap-2.5 group">
                <div
                  className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-semibold text-white mt-0.5"
                  style={{
                    backgroundColor: isSystem ? '#1e222d' : act.actorColor || '#3b82f6',
                    border: isSystem ? '1px solid rgba(255,255,255,0.1)' : 'none',
                  }}
                >
                  {isSystem ? (act.actorName === 'GitHub' ? 'GH' : 'S') : initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-slate-100 truncate">
                      {act.actorName}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono shrink-0">
                      {formatClockTime(act.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    {idx >= 0 ? (
                      <>
                        {detail.slice(0, idx)}
                        <span className="text-sky-400 font-medium">{highlight}</span>
                        {detail.slice(idx + highlight.length)}
                      </>
                    ) : (
                      detail
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Time Tracking Widget */}
      <div className="p-4 border-t border-white/[0.06]">
        <div className="rounded-2xl bg-[#161922] border border-white/[0.07] p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
              Time tracking
              {running && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
            </div>
            <div className="text-[20px] font-semibold font-mono tracking-tight text-white mt-0.5">
              {formatDuration(elapsedSeconds)}
            </div>
          </div>
          <button
            onClick={toggleTimer}
            className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg transition-all ${
              running
                ? 'bg-amber-500 hover:bg-amber-400 shadow-amber-500/25'
                : 'bg-[#2563eb] hover:bg-blue-500 shadow-blue-600/30'
            }`}
            title={running ? 'Pause & Log Session' : 'Start Focus Timer'}
          >
            {running ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
