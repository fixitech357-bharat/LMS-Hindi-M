import React, { useState, useEffect } from 'react';
import { Logo } from './Logo';
import { Role } from '@xtutiraiseup/shared';
import { 
  Users, BookOpen, Calendar, Settings, BarChart2, 
  Shield, Video, Award, HelpCircle, MessageSquare, 
  ChevronDown, User as UserIcon, LogOut, Heart, 
  Bell, CreditCard, FileText, ListTodo, Sparkles,
  Gamepad2, UserCircle, CalendarCheck, BarChart3, Gift, GraduationCap, Languages, BadgeCheck
} from 'lucide-react';

interface SidebarItem {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
}

interface DashboardLayoutProps {
  currentRole: Role;
  onRoleChange: (role: Role) => void;
  onLogout?: () => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  children: React.ReactNode;
}

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  read: boolean;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ 
  currentRole,
  onRoleChange,
  activeTab, 
  onTabChange, 
  onLogout,
  children 
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [platformStats, setPlatformStats] = useState<any>(null);
  
  const userStr = localStorage.getItem('user');
  const userObj = userStr ? JSON.parse(userStr) : null;
  const userName = userObj?.name || 'Student';

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setNotifications(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/stats/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setPlatformStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    fetchStats();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/notifications/${id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const getSidebarItems = (): SidebarItem[] => {
    switch (currentRole) {
      case Role.SUPERADMIN:
        return [
          { label: 'Admin Dashboard', icon: <BarChart2 className="h-4 w-4" />, active: activeTab === 'Admin Dashboard' || activeTab === 'Overview' },
          { label: 'Manage Admins', icon: <Shield className="h-4 w-4" />, active: activeTab === 'Manage Admins' },
          { label: 'Manage Tutors', icon: <Users className="h-4 w-4" />, active: activeTab === 'Manage Tutors' },
          { label: 'Tutor Applications', icon: <GraduationCap className="h-4 w-4 text-emerald-600" />, active: activeTab === 'Tutor Applications' },
          { label: 'Member Mgmt', icon: <Users className="h-4 w-4" />, active: activeTab === 'Member Mgmt' },
          { label: 'Subscriptions', icon: <Award className="h-4 w-4" />, active: activeTab === 'Subscriptions' },
          { label: 'Payment Verification', icon: <BadgeCheck className="h-4 w-4 text-emerald-600" />, active: activeTab === 'Payment Verification' },
          { label: 'Schedule Classes', icon: <Calendar className="h-4 w-4" />, active: activeTab === 'Schedule Classes' },
          { label: 'Course Publishing', icon: <BookOpen className="h-4 w-4" />, active: activeTab === 'Course Publishing' },
          { label: 'Manage Notes', icon: <FileText className="h-4 w-4" />, active: activeTab === 'Manage Notes' },
          { label: 'Content Library', icon: <Video className="h-4 w-4 text-rose-500" />, active: activeTab === 'Content Library' },
          { label: 'AI Training', icon: <Sparkles className="h-4 w-4 text-orange-500" />, active: activeTab === 'AI Training' },
          { label: 'Chat Moderation', icon: <MessageSquare className="h-4 w-4" />, active: activeTab === 'Chat Moderation' },
          { label: 'Platform Stats', icon: <BarChart3 className="h-4 w-4 text-emerald-500" />, active: activeTab === 'Platform Stats' },
          { label: 'Referrals Data', icon: <Gift className="h-4 w-4 text-pink-500" />, active: activeTab === 'Referrals Data' },
          { label: 'Attendance', icon: <CalendarCheck className="h-4 w-4 text-blue-500" />, active: activeTab === 'Attendance' },
          { label: 'Games Manager', icon: <Gamepad2 className="h-4 w-4 text-indigo-500" />, active: activeTab === 'Games Manager' },
          { label: 'System Settings', icon: <Settings className="h-4 w-4" />, active: activeTab === 'System Settings' },
          { label: 'Security Logs', icon: <Shield className="h-4 w-4 text-red-500" />, active: activeTab === 'Security Logs' },
          { label: 'Translator', icon: <Languages className="h-4 w-4 text-orange-500" />, active: activeTab === 'Translator' },
          { label: 'Profile Settings', icon: <Settings className="h-4 w-4 text-slate-400" />, active: activeTab === 'Profile Settings' },
          { label: 'My Profile', icon: <UserCircle className="h-4 w-4 text-slate-500" />, active: activeTab === 'My Profile' }
        ];
      case Role.ADMIN:
        return [
          { label: 'LMS Overview', icon: <BarChart2 className="h-4 w-4" />, active: activeTab === 'LMS Overview' || activeTab === 'Overview' },
          { label: 'Member Mgmt', icon: <Users className="h-4 w-4" />, active: activeTab === 'Member Mgmt' },
          { label: 'Payment Verification', icon: <BadgeCheck className="h-4 w-4 text-emerald-600" />, active: activeTab === 'Payment Verification' },
          { label: 'Tutor Applications', icon: <GraduationCap className="h-4 w-4 text-emerald-600" />, active: activeTab === 'Tutor Applications' },
          { label: 'Tutors & Students', icon: <Users className="h-4 w-4" />, active: activeTab === 'Tutors & Students' },
          { label: 'Schedule Classes', icon: <Calendar className="h-4 w-4" />, active: activeTab === 'Schedule Classes' },
          { label: 'Course Publishing', icon: <BookOpen className="h-4 w-4" />, active: activeTab === 'Course Publishing' },
          { label: 'Manage Notes', icon: <FileText className="h-4 w-4" />, active: activeTab === 'Manage Notes' },
          { label: 'Content Library', icon: <Video className="h-4 w-4 text-rose-500" />, active: activeTab === 'Content Library' },
          { label: 'AI Training', icon: <Sparkles className="h-4 w-4 text-orange-500" />, active: activeTab === 'AI Training' },
          { label: 'Chat Moderation', icon: <MessageSquare className="h-4 w-4" />, active: activeTab === 'Chat Moderation' },
          { label: 'Platform Stats', icon: <BarChart3 className="h-4 w-4 text-emerald-500" />, active: activeTab === 'Platform Stats' },
          { label: 'Referrals Data', icon: <Gift className="h-4 w-4 text-pink-500" />, active: activeTab === 'Referrals Data' },
          { label: 'Attendance', icon: <CalendarCheck className="h-4 w-4 text-blue-500" />, active: activeTab === 'Attendance' },
          { label: 'Games Manager', icon: <Gamepad2 className="h-4 w-4 text-indigo-500" />, active: activeTab === 'Games Manager' },
          { label: 'Translator', icon: <Languages className="h-4 w-4 text-orange-500" />, active: activeTab === 'Translator' },
          { label: 'Profile Settings', icon: <Settings className="h-4 w-4 text-slate-400" />, active: activeTab === 'Profile Settings' },
          { label: 'My Profile', icon: <UserCircle className="h-4 w-4 text-slate-500" />, active: activeTab === 'My Profile' }
        ];
      case Role.TUTOR:
        return [
          { label: 'Tutor Workspace', icon: <BarChart2 className="h-4 w-4" />, active: activeTab === 'Tutor Workspace' || activeTab === 'Overview' },
          { label: 'My Courses', icon: <BookOpen className="h-4 w-4" />, active: activeTab === 'My Courses' },
          { label: 'Live Classes', icon: <Video className="h-4 w-4" />, active: activeTab === 'Live Classes' },
          { label: 'Grade Homework', icon: <Award className="h-4 w-4" />, active: activeTab === 'Grade Homework' },
          { label: 'Manage Notes', icon: <FileText className="h-4 w-4" />, active: activeTab === 'Manage Notes' },
          { label: 'Content Library', icon: <Video className="h-4 w-4 text-rose-500" />, active: activeTab === 'Content Library' },
          { label: 'Discussions', icon: <HelpCircle className="h-4 w-4" />, active: activeTab === 'Discussions' },
          { label: 'Chat Room', icon: <MessageSquare className="h-4 w-4" />, active: activeTab === 'Chat Room' },
          { label: 'Attendance', icon: <CalendarCheck className="h-4 w-4 text-blue-500" />, active: activeTab === 'Attendance' },
          { label: 'Refer & Earn', icon: <Gift className="h-4 w-4 text-pink-500" />, active: activeTab === 'Refer & Earn' },
          { label: 'Translator', icon: <Languages className="h-4 w-4 text-orange-500" />, active: activeTab === 'Translator' },
          { label: 'Profile Settings', icon: <Settings className="h-4 w-4 text-slate-400" />, active: activeTab === 'Profile Settings' },
          { label: 'My Profile', icon: <UserCircle className="h-4 w-4 text-slate-500" />, active: activeTab === 'My Profile' }
        ];
      case Role.STUDENT:
        return [
          { label: 'My Progress', icon: <BarChart2 className="h-4 w-4" />, active: activeTab === 'My Progress' || activeTab === 'Overview' },
          { label: 'All Courses', icon: <BookOpen className="h-4 w-4" />, active: activeTab === 'All Courses' },
          { label: 'Beginner Notes', icon: <FileText className="h-4 w-4" />, active: activeTab === 'Beginner Notes' },
          { label: 'Join Live Class', icon: <Video className="h-4 w-4" />, active: activeTab === 'Join Live Class' },
          { label: 'Daily Tasks', icon: <ListTodo className="h-4 w-4" />, active: activeTab === 'Daily Tasks' },
          { label: 'Ask a Doubt', icon: <HelpCircle className="h-4 w-4" />, active: activeTab === 'Ask a Doubt' },
          { label: 'Chat Room', icon: <MessageSquare className="h-4 w-4" />, active: activeTab === 'Chat Room' },
          { label: 'Content Library', icon: <Video className="h-4 w-4 text-rose-500" />, active: activeTab === 'Content Library' },
          { label: 'Payments & Tiers', icon: <CreditCard className="h-4 w-4" />, active: activeTab === 'Payments & Tiers' },
          { label: 'Certificates', icon: <Award className="h-4 w-4 text-orange-500" />, active: activeTab === 'Certificates' },
          { label: 'Attendance', icon: <CalendarCheck className="h-4 w-4 text-blue-500" />, active: activeTab === 'Attendance' },
          { label: 'Games', icon: <Gamepad2 className="h-4 w-4 text-indigo-500" />, active: activeTab === 'Games' },
          { label: 'Refer & Earn', icon: <Gift className="h-4 w-4 text-pink-500" />, active: activeTab === 'Refer & Earn' },
          { label: 'Become a Tutor', icon: <GraduationCap className="h-4 w-4 text-emerald-600" />, active: activeTab === 'Become a Tutor' },
          { label: 'Translator', icon: <Languages className="h-4 w-4 text-orange-500" />, active: activeTab === 'Translator' },
          { label: 'Profile Settings', icon: <Settings className="h-4 w-4 text-slate-400" />, active: activeTab === 'Profile Settings' },
          { label: 'My Profile', icon: <UserCircle className="h-4 w-4 text-slate-500" />, active: activeTab === 'My Profile' }
        ];
    }
    return [];
  };

  const roleLabel = {
    [Role.SUPERADMIN]: 'Super Admin',
    [Role.ADMIN]: 'Academy Admin',
    [Role.TUTOR]: 'Certified Tutor',
    [Role.STUDENT]: 'Hindi Student'
  };

  const roleBadgeColor = {
    [Role.SUPERADMIN]: 'bg-purple-100 text-purple-800 border-purple-300',
    [Role.ADMIN]: 'bg-blue-100 text-blue-800 border-blue-300',
    [Role.TUTOR]: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    [Role.STUDENT]: 'bg-orange-100 text-orange-800 border-orange-300'
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex md:flex-col md:w-64 bg-white border-r border-slate-200 shrink-0 no-print">
        <div className="p-4 border-b border-slate-200">
          <Logo size="md" />
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {getSidebarItems().map((item, idx) => (
            <button
              key={idx}
              onClick={() => onTabChange(item.label)}
              className={`flex items-center gap-3 w-full px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                item.active 
                  ? 'bg-blue-50 text-blue-600 shadow-sm border-l-2 border-blue-600' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 bg-slate-50/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                {roleLabel[currentRole][0]}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-slate-800 truncate max-w-[110px]">
                  {roleLabel[currentRole]}
                </h4>
                <p className="text-[9px] text-slate-400 truncate">quickhindi.com</p>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="p-1 hover:bg-slate-200 rounded-md text-slate-400 hover:text-slate-600 shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-20 shadow-sm shrink-0 no-print">
          <div className="md:hidden">
            <Logo size="sm" />
          </div>
          <div className="hidden md:flex flex-col">
            <h1 className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-2">
              Welcome back, {userName}! 👋
            </h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-0.5">Quick Hindi Academy Portal</p>
          </div>
          
          <div className="hidden lg:flex items-center ml-auto mr-8">
            <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 rounded-full px-4 py-1.5 flex items-center gap-2 shadow-sm">
              <Users className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-700">Total Registered Members:</span>
              <span className="text-sm font-black text-indigo-600">
                {platformStats?.totalUsers ? platformStats.totalUsers.toLocaleString() : '...'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className="p-2 hover:bg-slate-100 rounded-full relative text-slate-500 hover:text-slate-700 transition-colors"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-orange-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-4 space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800">Notifications</span>
                    <button onClick={() => setShowNotifMenu(false)} className="text-[10px] text-slate-400 hover:text-slate-600">Close</button>
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="text-[10px] text-slate-400 text-center py-2">No alerts found</p>
                    ) : (
                      notifications.map(notif => (
                        <div key={notif._id} className="pt-2 text-[11px] flex justify-between items-start gap-2">
                          <div>
                            <h5 className={`font-bold ${notif.read ? 'text-slate-400' : 'text-slate-700'}`}>{notif.title}</h5>
                            <p className="text-[10px] text-slate-400 leading-normal mt-0.5">{notif.message}</p>
                          </div>
                          {!notif.read && (
                            <button 
                              onClick={() => handleMarkRead(notif._id)} 
                              className="text-[9px] font-bold text-blue-600 hover:underline shrink-0"
                            >
                              Read
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Sandbox switcher */}
            {import.meta.env.VITE_ENABLE_SANDBOX === 'true' && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                <span className="hidden sm:inline">Dashboard:</span>
                <select
                  value={currentRole}
                  onChange={e => onRoleChange(e.target.value as Role)}
                  className={`border border-slate-300 rounded-md px-2 py-1 text-xs outline-none font-semibold ${roleBadgeColor[currentRole]}`}
                >
                  <option value={Role.STUDENT}>Student</option>
                  <option value={Role.TUTOR}>Tutor</option>
                  <option value={Role.ADMIN}>Admin</option>
                  <option value={Role.SUPERADMIN}>Super Admin</option>
                </select>
              </div>
            )}
          </div>
        </header>

        {/* Dashboard Body */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {children}
        </main>
      </div>
    </div>
  );
};
