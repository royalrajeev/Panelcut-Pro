import React, { useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';

interface AdminLoginViewProps {
  onSuccess: (token: string) => void;
  onBackToFrontend: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  onSuccess,
  onBackToFrontend,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Please enter your admin username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && typeof data.token === 'string') {
        setPassword('');
        onSuccess(data.token);
        return;
      }
      setError(data?.error || 'Invalid admin username or password.');
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F4F6F9] text-[#0F172A] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white border border-[#E5E9F0] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-9 h-9 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="font-display text-[15px] font-bold text-[#0F172A] leading-tight">
              PanelCut Pro
            </h1>
            <p className="text-[11.5px] text-[#64748B]">Workshop Admin Sign In</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="admin-username"
              className="block text-[11px] font-semibold text-[#334155] mb-1"
            >
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              className="w-full h-9 px-3 rounded-lg bg-[#F8FAFC] border border-[#E5E9F0] text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:bg-white transition"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[11px] font-semibold text-[#334155] mb-1"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full h-9 px-3 rounded-lg bg-[#F8FAFC] border border-[#E5E9F0] text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:bg-white transition"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="text-[11.5px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-9 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-60 text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{submitting ? 'Signing in...' : 'Sign In to Dashboard'}</span>
          </button>
        </form>

        <div className="mt-4 pt-3.5 border-t border-[#E5E9F0]">
          <button
            type="button"
            onClick={onBackToFrontend}
            className="w-full inline-flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-[#64748B] hover:text-[#0F172A] transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to PANELCRAFT Website</span>
          </button>
        </div>
      </div>
    </div>
  );
};
