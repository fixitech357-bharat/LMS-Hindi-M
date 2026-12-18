import React, { useState } from 'react';
import { Button } from './ui/button';
import { Settings, User, Mail, Lock, CheckCircle2 } from 'lucide-react';

export const SettingsPanel: React.FC = () => {
  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  });

  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    const token = localStorage.getItem('token');
    if (!token) return;

    setLoading(true);
    try {
      const payload: any = { name, email };
      if (password.trim()) payload.password = password;

      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/auth/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update profile');

      // Update state and localStorage
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      setPassword('');
      setSuccess('Your profile settings have been successfully updated!');
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
          <Settings className="h-5 w-5 text-slate-600 animate-spin" style={{ animationDuration: '6s' }} /> Profile Settings
        </h2>
        <p className="text-xs text-slate-500 mb-6">Modify your registration email, name, and passwords.</p>

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs p-3 rounded-lg mb-6 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors font-sans font-semibold text-slate-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors font-sans font-semibold text-slate-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Change Password (leave empty to keep current)</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs outline-none focus:border-blue-500 transition-colors"
              />
            </div>
          </div>

          <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-xs py-2.5 h-auto" disabled={loading}>
            {loading ? 'Saving Changes...' : 'Save Settings'}
          </Button>
        </form>
      </div>
    </div>
  );
};
