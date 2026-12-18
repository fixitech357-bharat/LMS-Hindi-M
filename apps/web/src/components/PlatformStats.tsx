import React, { useState, useEffect } from 'react';
import { Users, GraduationCap, BookOpen, Video, FileText, CreditCard, PlayCircle, Shield, Award, CalendarDays, Activity } from 'lucide-react';
import { Role } from '@xtutiraiseup/shared';

interface PlatformStatsProps {
  role: string;
}

export const PlatformStats: React.FC<PlatformStatsProps> = ({ role }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, [role]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/stats/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load stats');
      const data = await res.json();
      setStats(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400 text-xs">Loading statistics...</div>;
  
  if (error) return (
    <div className="p-8 text-center">
      <div className="text-red-500 text-xs mb-4">{error}</div>
      <button onClick={fetchStats} className="text-xs bg-slate-100 px-4 py-2 rounded-lg hover:bg-slate-200">Retry</button>
    </div>
  );

  if (!stats) return null;

  if (role === Role.SUPERADMIN || role === Role.ADMIN) {
    const adminCards = [
      { label: 'Total Students', value: stats.totalStudents, icon: <GraduationCap className="h-5 w-5 text-blue-500" />, color: 'bg-blue-50 border-blue-100' },
      { label: 'Total Tutors', value: stats.totalTutors, icon: <Users className="h-5 w-5 text-green-500" />, color: 'bg-green-50 border-green-100' },
      { label: 'Total Admins', value: stats.totalAdmins, icon: <Shield className="h-5 w-5 text-purple-500" />, color: 'bg-purple-50 border-purple-100' },
      { label: 'Courses', value: stats.totalCourses, icon: <BookOpen className="h-5 w-5 text-orange-500" />, color: 'bg-orange-50 border-orange-100' },
      { label: 'Lessons', value: stats.totalLessons, icon: <FileText className="h-5 w-5 text-indigo-500" />, color: 'bg-indigo-50 border-indigo-100' },
      { label: 'Notes', value: stats.totalNotes, icon: <FileText className="h-5 w-5 text-teal-500" />, color: 'bg-teal-50 border-teal-100' },
      { label: 'Videos', value: stats.totalVideos, icon: <PlayCircle className="h-5 w-5 text-rose-500" />, color: 'bg-rose-50 border-rose-100' },
      { label: 'Live Classes', value: stats.totalLiveClasses, icon: <Video className="h-5 w-5 text-cyan-500" />, color: 'bg-cyan-50 border-cyan-100' },
      { label: 'Premium Users', value: stats.activePremiumUsers, icon: <Award className="h-5 w-5 text-yellow-600" />, color: 'bg-yellow-50 border-yellow-200' },
      { label: 'Payments', value: stats.totalPayments, icon: <CreditCard className="h-5 w-5 text-emerald-500" />, color: 'bg-emerald-50 border-emerald-100' },
      { label: 'Active Today', value: stats.todayActiveUsers, icon: <Activity className="h-5 w-5 text-pink-500" />, color: 'bg-pink-50 border-pink-100' },
    ];

    return (
      <div className="space-y-6">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-600" />
          Platform Statistics
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {adminCards.map((card, i) => (
            <div key={i} className={`p-5 rounded-xl border transition-all hover:shadow-md hover:-translate-y-1 ${card.color}`}>
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-white p-2 rounded-lg shadow-sm">
                  {card.icon}
                </div>
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">{card.label}</span>
              </div>
              <div className="text-3xl font-black text-slate-800">{card.value}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (role === Role.TUTOR) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-xl border border-slate-200 shadow-sm bg-white">
          <div className="text-slate-500 text-xs font-bold uppercase mb-2">My Students</div>
          <div className="text-3xl font-black text-slate-800">{stats.myStudents}</div>
        </div>
        <div className="p-6 rounded-xl border border-slate-200 shadow-sm bg-white">
          <div className="text-slate-500 text-xs font-bold uppercase mb-2">My Sessions</div>
          <div className="text-3xl font-black text-slate-800">{stats.mySessions}</div>
        </div>
        <div className="p-6 rounded-xl border border-slate-200 shadow-sm bg-white">
          <div className="text-slate-500 text-xs font-bold uppercase mb-2">Notes Created</div>
          <div className="text-3xl font-black text-slate-800">{stats.myNotes}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-2 text-blue-600">
          <BookOpen className="h-4 w-4" />
          <span className="text-xs font-bold uppercase">Lessons</span>
        </div>
        <div className="text-2xl font-black text-slate-800">{stats.lessonsCompleted}</div>
      </div>
      <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-2 text-orange-500">
          <Activity className="h-4 w-4" />
          <span className="text-xs font-bold uppercase">Streak</span>
        </div>
        <div className="text-2xl font-black text-slate-800">{stats.currentStreak} Days</div>
      </div>
      <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-2 text-emerald-500">
          <CalendarDays className="h-4 w-4" />
          <span className="text-xs font-bold uppercase">Attendance</span>
        </div>
        <div className="text-2xl font-black text-slate-800">{stats.attendancePercentage}%</div>
      </div>
      <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-2 text-purple-500">
          <PlayCircle className="h-4 w-4" />
          <span className="text-xs font-bold uppercase">Videos</span>
        </div>
        <div className="text-2xl font-black text-slate-800">{stats.videosWatched}</div>
      </div>
    </div>
  );
};
