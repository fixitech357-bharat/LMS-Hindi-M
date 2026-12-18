import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Calendar, CreditCard, Award, Flame, BookOpen, Star, Mail, Edit3, CheckCircle2, X, Upload, Loader2, Phone, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { Role, isPaidPlan } from '@xtutiraiseup/shared';
import { MembershipCard } from './MembershipCard';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

interface UserProfileCardProps {
  onTabChange?: (tab: string) => void;
}

export const UserProfileCard: React.FC<UserProfileCardProps> = ({ onTabChange }) => {
  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', bio: '', avatar: '' });

  const persistUser = (updated: any) => {
    localStorage.setItem('user', JSON.stringify(updated));
    setUser(updated);
  };

  const refreshProfile = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/v1/users/me`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) {
        const fresh = await res.json();
        persistUser(fresh);
        return fresh;
      }
    } catch {
      // Keep the cached user if the server is not reachable.
    }
    return null;
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const openEditor = () => {
    setForm({
      name: user?.name || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
      avatar: user?.avatar || '',
    });
    setIsEditing(true);
  };

  const saveProfile = async () => {
    if (!form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/v1/auth/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ name: form.name, phone: form.phone, bio: form.bio, avatar: form.avatar }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not update profile');
      persistUser(data.user);
      toast.success('Profile updated successfully');
      setIsEditing(false);
    } catch (err: any) {
      toast.error(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Use a JPG, PNG or WEBP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5MB or less.');
      return;
    }
    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API}/api/v1/media/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');
      setForm(prev => ({ ...prev, avatar: data.url }));
      toast.success('Photo uploaded. Click Save Changes to keep it.');
    } catch (err: any) {
      toast.error(err.message || 'Upload error');
    } finally {
      setUploading(false);
    }
  };

  if (!user) return <div className="p-8 text-center text-slate-400 text-xs">Loading profile...</div>;

  const getRoleColor = (role: string) => {
    switch (role) {
      case Role.SUPERADMIN: return 'bg-red-100 text-red-700';
      case Role.ADMIN: return 'bg-orange-100 text-orange-700';
      case Role.TUTOR: return 'bg-emerald-100 text-emerald-700';
      default: return 'bg-blue-100 text-blue-700';
    }
  };

  const getPlanStyle = (subscription: string) => {
    if (isPaidPlan(subscription)) {
      return 'bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-200 border-yellow-400 text-yellow-900';
    }
    return 'bg-slate-100 border-slate-200 text-slate-700';
  };

  const userIdCode = user.userIdCode || user.memberId || '';
  const avatarSrc = form.avatar || user.avatar;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header Banner */}
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
          <div className="absolute -bottom-12 left-8">
            <div className="w-24 h-24 bg-white rounded-full p-1 shadow-lg">
              {user.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-2xl font-bold text-blue-700">
                  {user.name?.charAt(0)}
                </div>
              )}
            </div>
          </div>

          <button
            onClick={openEditor}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg transition-colors flex items-center gap-2 text-xs font-semibold backdrop-blur-sm"
          >
            <Edit3 className="h-4 w-4" /> Edit Profile
          </button>
        </div>

        <div className="pt-16 px-8 pb-8">
          <div className="flex justify-between items-start mb-6 flex-wrap gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                {user.name}
                {user.subscription !== 'Free' && <CheckCircle2 className="h-5 w-5 text-blue-500" />}
              </h1>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${getRoleColor(user.role)}`}>
                  {user.role}
                </span>
                {userIdCode && (
                  <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {userIdCode}
                  </span>
                )}
              </div>
            </div>

            <div className={`px-4 py-2 rounded-xl border font-bold text-sm flex items-center gap-2 shadow-sm ${getPlanStyle(user.subscription)}`}>
              <Award className="h-5 w-5" />
              {user.subscription} Plan
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <Mail className="h-4 w-4 text-slate-400" />
                {user.email}
              </div>
              {user.phone && (
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Phone className="h-4 w-4 text-slate-400" />
                  {user.phone}
                </div>
              )}
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <Calendar className="h-4 w-4 text-slate-400" />
                Member since: {user.memberSince || user.createdAt ? new Date(user.memberSince || user.createdAt).toLocaleDateString() : '-'}
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <Shield className="h-4 w-4 text-slate-400" />
                Sign-in: <span className="capitalize">{user.authProvider || 'email'}</span>
              </div>
              {user.bio && (
                <div className="flex items-start gap-3 text-sm text-slate-600">
                  <FileText className="h-4 w-4 text-slate-400 mt-0.5" />
                  <span>{user.bio}</span>
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-2"><Flame className="h-4 w-4 text-orange-500" /> Learning Streak</span>
                <span className="font-bold text-slate-800">{user.learningStreak || 0} Days</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-2"><BookOpen className="h-4 w-4 text-blue-500" /> Lessons Done</span>
                <span className="font-bold text-slate-800">{user.totalCompletedLessons || 0}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 flex items-center gap-2"><Star className="h-4 w-4 text-yellow-500" /> Attendance</span>
                <span className="font-bold text-slate-800">{Math.round(user.attendancePercentage || 0)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-blue-600" />
          Subscription & Billing
        </h3>

        <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl bg-slate-50">
          <div>
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Current Plan</div>
            <div className="text-lg font-bold text-slate-800">{user.subscription}</div>
          </div>
          {user.subscription === 'Free' && onTabChange && (
            <button
              onClick={() => onTabChange('Payments & Tiers')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              Upgrade Now
            </button>
          )}
        </div>
      </div>

      <div className="mt-8">
        <MembershipCard user={user} />
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <Edit3 className="h-4 w-4 text-blue-500" />
                Edit Profile
              </h3>
              <button
                onClick={() => !saving && !uploading && setIsEditing(false)}
                className="text-slate-400 hover:bg-slate-200 p-1 rounded-lg transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Profile Picture</label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 border border-slate-200">
                    {avatarSrc ? (
                      <img src={avatarSrc} alt="Avatar preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xl font-bold text-slate-400">{form.name.charAt(0) || '?'}</span>
                    )}
                  </div>
                  <label className="flex-1 border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors cursor-pointer">
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
                    {uploading ? (
                      <span className="flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="h-4 w-4 text-blue-500 animate-spin" /> Uploading...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2 text-xs text-slate-600 font-medium">
                        <Upload className="h-4 w-4 text-blue-600" /> Upload photo (JPG, PNG, WEBP, max 5MB)
                      </span>
                    )}
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">About Me</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={e => setForm({ ...form, bio: e.target.value })}
                  placeholder="Tell your tutor about your Hindi learning goal."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 font-sans"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  onClick={() => setIsEditing(false)}
                  disabled={saving || uploading}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2 rounded-lg text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveProfile}
                  disabled={saving || uploading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg text-xs transition-colors disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
