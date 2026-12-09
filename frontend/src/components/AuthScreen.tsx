import React, { useEffect, useState } from 'react';
import { ArrowRight, Lock, Mail, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import type { User } from '../types';
import { Avatar } from './Avatar';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: User) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('alex@devflow.io');
  const [password, setPassword] = useState('devflow123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);

  useEffect(() => {
    api.demoUsers().then(setDemoUsers).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({ name, email, password });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(demoEmail, 'devflow123');
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quick login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0f13] flex items-center justify-center p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-3xl bg-[#13161f] border border-white/[0.08] overflow-hidden shadow-2xl">
        {/* Left: Brand & Demo Roles */}
        <div className="p-8 bg-gradient-to-br from-[#161b28] to-[#0f1219] border-b md:border-b-0 md:border-r border-white/[0.06] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-600/30">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">DevFlow</h1>
                <p className="text-xs text-slate-400">Engineering Project Management</p>
              </div>
            </div>

            <h2 className="text-xl font-semibold text-white leading-snug mb-2">
              Real-time Sprints, Kanban & GitHub Telemetry
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Powered by Java Spring Boot, PostgreSQL, Redis Pub/Sub, STOMP WebSockets, and JWT RBAC.
            </p>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2.5">
              One-Click Demo Role Access
            </div>
            <div className="space-y-2">
              {demoUsers.slice(0, 4).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => quickLogin(u.email)}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] hover:bg-blue-600/15 border border-white/[0.06] hover:border-blue-500/30 transition-all text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar user={u} size="sm" />
                    <div>
                      <div className="text-xs font-medium text-slate-100">{u.name}</div>
                      <div className="text-[10px] text-slate-400">{u.title}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-blue-300">
                    {u.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Sign In / Register */}
        <div className="p-8 flex flex-col justify-center">
          <div className="flex items-center gap-2 p-1 rounded-xl bg-[#0d0f14] border border-white/[0.06] mb-6 w-fit">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'login' ? 'bg-white text-[#101218]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === 'register' ? 'bg-white text-[#101218]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[11px] text-slate-400 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Johnson"
                  className="w-full bg-[#0d0f14] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] text-slate-400 mb-1.5">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0d0f14] border border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0d0f14] border border-white/10 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#2563eb] hover:bg-blue-500 text-sm font-medium text-white shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to Workspace' : 'Create Developer Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
