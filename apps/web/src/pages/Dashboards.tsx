import React, { useState, useEffect } from 'react';
import { Role, PLANS, isPaidPlan } from '@xtutiraiseup/shared';
import { useNavigate } from 'react-router-dom';
import { JitsiMeeting } from '../components/JitsiMeeting';
import { AIAssistant } from '../components/AIAssistant';
import { NotesCrud } from '../components/NotesCrud';
import { ChatModule } from '../components/ChatModule';
import { TasksModule } from '../components/TasksModule';
import { SettingsPanel } from '../components/SettingsPanel';
import { PaymentHistory } from '../components/PaymentHistory';
import { PaymentVerification } from '../components/PaymentVerification';
import { TranslatorModule } from '../components/TranslatorModule';
import { LiveCalendar } from '../components/LiveCalendar';
import { MyCertificates } from '../components/MyCertificates';
import { TutorApplication } from '../components/TutorApplication';
import { TutorApplicationsAdmin } from '../components/TutorApplicationsAdmin';
import { SecurityLogs } from '../components/security/SecurityLogs';
import { ContentLibrary } from './ContentLibrary';
import { AiTrainingPanel } from '../components/AiTrainingPanel';
import { LessonPlayer } from '../components/LessonPlayer';
import { AttendanceModule } from '../components/AttendanceModule';
import { HindiGames } from '../components/HindiGames';
import { GamesManager } from '../components/GamesManager';
import { AdminMemberManagement } from '../components/AdminMemberManagement';
import { UserProfileCard } from '../components/UserProfileCard';
import { PlatformStats } from '../components/PlatformStats';
import { ReferralsModule } from './ReferralsModule';
import { CourseCatalog } from '../components/CourseCatalog';
import { Button } from '../components/ui/button';
import { BookOpen, GraduationCap, Users, LayoutDashboard, PlayCircle, Clock, CheckCircle2, Lock, ArrowRight, UserPlus, FileText, Settings, HelpCircle, Activity, Award, Calendar, Folder, Video, BookMarked, Sparkles, Award as AwardIcon, Unlock, Play, BookOpenText, TrendingUp, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface DashboardsProps {
  role: Role;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const Dashboards: React.FC<DashboardsProps> = ({ role, activeTab, onTabChange }) => {
  const currentUserName = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}').name || 'Hindi Student';
    } catch {
      return 'Hindi Student';
    }
  })();
  // Common states
  const [sessions, setSessions] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [overviewStats, setOverviewStats] = useState<any | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [courseProgressData, setCourseProgressData] = useState<any[]>([]);
  const [activeSession, setActiveSession] = useState<any | null>(null);

  // Student specific states
  const [quizScore, setQuizScore] = useState<any | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizAttempted, setQuizAttempted] = useState(false);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [firstCourseId, setFirstCourseId] = useState<string>('');
  const [avgWatchPercent, setAvgWatchPercent] = useState<number>(0);
  const [avgQuizScore, setAvgQuizScore] = useState<number>(0);

  // Admin/SuperAdmin lists come from the real users API.
  const tutorsList = allUsers.filter((u: any) => u.role === 'tutor').map((u: any) => u.name);
  const studentsList = allUsers.filter((u: any) => u.role === 'student').map((u: any) => u.name);




  const fetchCourseProgress = () => {
    if (!firstCourseId) return;
    const token = localStorage.getItem('token');
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/lesson-progress/course/${firstCourseId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const completed = data.filter((r: any) => r.completed).map((r: any) => r.lessonId);
          setCompletedLessons(completed);
          
          let totalWatch = 0;
          let totalScore = 0;
          data.forEach((r: any) => {
             totalWatch += r.watchPercentage || 0;
             totalScore += r.quizScore || 0;
          });
          if (data.length > 0) {
             setAvgWatchPercent(totalWatch / data.length);
             setAvgQuizScore(totalScore / data.length);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    
    // Fetch live sessions
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/live-sessions`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed');
        return res.json();
      })
      .then(data => setSessions(Array.isArray(data) ? data : []))
      .catch(() => {
        setSessions([]);
      });

    // Fetch courses
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/courses`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed');
        return res.json();
      })
      .then(data => {
        const coursesData = Array.isArray(data) ? data : [];
        setCourses(coursesData);
        if (coursesData.length > 0) {
          setFirstCourseId(coursesData[0]._id);
        }
      })
      .catch(() => {
        setCourses([]);
      });

    // Auto-mark daily login attendance
    if (token) {
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/attendance/mark-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
      }).catch(() => {});
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/stats/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => (res.ok ? res.json() : null))
        .then(data => { if (data) setOverviewStats(data); })
        .catch(() => {});
      if (role === Role.ADMIN || role === Role.SUPERADMIN) {
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/users`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
          .then(res => (res.ok ? res.json() : []))
          .then(data => { if (Array.isArray(data)) setAllUsers(data); })
          .catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    fetchCourseProgress();
  }, [firstCourseId]);

  useEffect(() => {
    if (courses.length === 0) return;
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all(
      courses.map(async (c: any) => {
        const [lessonsRes, progressRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/lessons/course/${c._id}`, { headers }),
          fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/lesson-progress/course/${c._id}`, { headers }),
        ]);
        const lessons = lessonsRes.ok ? await lessonsRes.json() : [];
        const progress = progressRes.ok ? await progressRes.json() : [];
        const completed = Array.isArray(progress) ? progress.filter((p: any) => p.completed).length : 0;
        const total = Array.isArray(lessons) ? lessons.length : 0;
        return { name: c.plan || c.title, completed, total, progress: total > 0 ? Math.round((completed / total) * 100) : 0 };
      })
    ).then(setCourseProgressData).catch(() => {});
  }, [courses]);

  const handleQuizSubmit = () => {
    let score = 0;
    if (selectedAnswers[0] === 0) score++;
    if (selectedAnswers[1] === 2) score++;
    
    setQuizScore({
      score,
      total: 2,
      percentage: (score / 2) * 100
    });
    setQuizAttempted(true);
  };

  // ==========================================
  // VIEW DIRECTORY REDIRECTS
  // ==========================================

  if (activeTab === 'Beginner Notes' || activeTab === 'Manage Notes') {
    return <NotesCrud isManageable={role !== Role.STUDENT} />;
  }

  if (activeTab === 'Daily Tasks') {
    return <TasksModule />;
  }

  if (activeTab === 'Chat Room' || activeTab === 'Discussions') {
    return <ChatModule />;
  }

  if (activeTab === 'Payments & Tiers' || activeTab === 'Subscriptions') {
    return <PaymentHistory />;
  }

  if (activeTab === 'Payment Verification') {
    return <PaymentVerification />;
  }

  if (activeTab === 'Translator') {
    return <TranslatorModule />;
  }

  if (activeTab === 'Certificates') {
    return <MyCertificates />;
  }

  if (activeTab === 'Become a Tutor') {
    return <TutorApplication />;
  }

  if (activeTab === 'Tutor Applications') {
    return <TutorApplicationsAdmin />;
  }

  if (activeTab === 'Profile Settings') {
    return <SettingsPanel />;
  }

  if (activeTab === 'Content Library') {
    return <ContentLibrary isManageable={role !== Role.STUDENT} />;
  }

  if (activeTab === 'AI Training') {
    return <AiTrainingPanel />;
  }

  if (activeTab === 'Schedule Classes' || activeTab === 'Live Classes') {
    return <LiveCalendar canSchedule={role !== Role.STUDENT} userName={currentUserName} />;
  }

  if (activeTab === 'Attendance') {
    return <AttendanceModule isAdmin={role === Role.ADMIN || role === Role.SUPERADMIN} />;
  }

  if (activeTab === 'Games Manager') {
    return <GamesManager />;
  }

  if (activeTab === 'Games') {
    return <HindiGames />;
  }

  if (activeTab === 'My Profile') {
    return <UserProfileCard onTabChange={onTabChange} />;
  }

  if (activeTab === 'Platform Stats') {
    return <PlatformStats role={role} />;
  }

  if (activeTab === 'Refer & Earn' || activeTab === 'Referrals Data') {
    return <ReferralsModule role={role} />;
  }

  // ==========================================
  // MISSING TAB FALLBACK HANDLERS
  // ==========================================

  // Security Logs
  if (activeTab === 'Security Logs') {
    return <SecurityLogs />;
  }

  // Tabs that show NotesCrud (notes management for Tutors/Admins)
  if (activeTab === 'All Courses' || activeTab === 'Course Publishing' || activeTab === 'My Courses') {
    return <CourseCatalog role={role} />;
  }

  // Grade Homework - shows notes in manageable mode for tutors
  if (activeTab === 'Grade Homework') {
    return <NotesCrud isManageable={true} />;
  }

  // Ask a Doubt - student goes to AIAssistant, so no fallback needed here

  // Chat Moderation - same as Chat Room for admin
  if (activeTab === 'Chat Moderation') {
    return <ChatModule />;
  }

  // Join Live Class - shows live calendar
  if (activeTab === 'Join Live Class') {
    return <LiveCalendar userName={currentUserName} />;
  }

  // Manage Admins / Manage Tutors / Tutors & Students / Member Mgmt - shows user management
  if (activeTab === 'Manage Admins') {
    return <AdminMemberManagement filterRole="admin" />;
  }
  if (activeTab === 'Manage Tutors') {
    return <AdminMemberManagement filterRole="tutor" />;
  }
  if (activeTab === 'Tutors & Students' || activeTab === 'Member Mgmt') {
    return <AdminMemberManagement />;
  }

  // System Settings - same as Profile Settings
  if (activeTab === 'System Settings') {
    return <SettingsPanel />;
  }

  // LMS Overview / Admin Dashboard / Tutor Workspace / My Progress - role dashboards
  if (activeTab === 'LMS Overview' || activeTab === 'Admin Dashboard' || activeTab === 'Tutor Workspace' || activeTab === 'My Progress') {
    // Fall through to role-specific dashboard render below
  }

  // ==========================================
  // RENDER STUDENT
  // ==========================================
  const renderStudent = () => {
    const activeMeeting = sessions.find(s => s.status === 'scheduled');
    


    if (activeTab === 'Join Live Class') {
      return (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Video className="h-5 w-5 text-orange-500" />
              <h3 className="font-bold text-sm text-slate-800">Live Class Room Jitsi Panel</h3>
            </div>
            {activeMeeting && (
              <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-semibold">Live Room Ready</span>
            )}
          </div>

          {activeSession ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">Currently attending: <strong>{activeSession.title}</strong></p>
                <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setActiveSession(null)}>Leave Room</Button>
              </div>
              <div className="h-[500px] border border-slate-100 rounded-xl overflow-hidden shadow-inner">
                <JitsiMeeting 
                  roomName={activeSession.roomName} 
                  displayName="Hindi Student" 
                  onLeave={() => setActiveSession(null)} 
                />
              </div>
            </div>
          ) : activeMeeting ? (
            <div className="bg-slate-50 p-6 rounded-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h4 className="font-semibold text-xs text-slate-800">{activeMeeting.title}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{activeMeeting.description}</p>
                <p className="text-[10px] text-slate-400 mt-1">Instructor: {activeMeeting.tutorName} • Start: {new Date(activeMeeting.startTime).toLocaleTimeString()}</p>
              </div>
              <Button 
                onClick={() => setActiveSession(activeMeeting)}
                className="bg-blue-600 hover:bg-blue-700 text-xs py-2 px-4 h-auto gap-2"
              >
                <Play className="h-3 w-3 fill-white" /> Join Jitsi Room
              </Button>
            </div>
          ) : (
            <p className="text-xs text-slate-400">No live classes scheduled for today.</p>
          )}
        </div>
      );
    }

    if (activeTab === 'Ask a Doubt') {
      return (
        <div className="grid grid-cols-1 gap-6 max-w-4xl mx-auto">
          <AIAssistant />
        </div>
      );
    }

    if (activeTab === 'My Assignments') {
      return (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm max-w-3xl mx-auto">
          <h3 className="font-bold text-sm text-slate-800 mb-6 flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-600" /> Module 1 Evaluation: Devanagari Script Quiz
          </h3>

          {!quizAttempted ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">1. What is the Devanagari representation of "Namaste"?</p>
                <div className="grid grid-cols-2 gap-3">
                  {['नमस्ते', 'अलविदा', 'धन्यवाद', 'शुभ प्रभात'].map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedAnswers(prev => ({ ...prev, 0: i }))}
                      className={`p-3 text-xs rounded-lg border text-left transition-colors ${
                        selectedAnswers[0] === i 
                          ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold' 
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-slate-700">2. What does "धन्यवाद" (Dhanyavad) mean?</p>
                <div className="grid grid-cols-2 gap-3">
                  {['Hello', 'Goodbye', 'Thank you', 'Please'].map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedAnswers(prev => ({ ...prev, 1: i }))}
                      className={`p-3 text-xs rounded-lg border text-left transition-colors ${
                        selectedAnswers[1] === i 
                          ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold' 
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <Button 
                onClick={handleQuizSubmit} 
                className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700 text-xs py-2.5 h-auto"
                disabled={selectedAnswers[0] === undefined || selectedAnswers[1] === undefined}
              >
                Submit Quiz Attempt
              </Button>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto mb-2" />
              <h4 className="font-bold text-sm text-emerald-800">Quiz Completed Successfully!</h4>
              <p className="text-xs text-emerald-600 mt-1">
                Your Score: {quizScore?.score} / {quizScore?.total} ({quizScore?.percentage}%)
              </p>
              <Button 
                variant="outline" 
                className="mt-4 text-xs h-8 border-emerald-300 hover:bg-emerald-100 text-emerald-700"
                onClick={() => {
                  setQuizAttempted(false);
                  setSelectedAnswers({});
                  setQuizScore(null);
                }}
              >
                Try Again
              </Button>
            </div>
          )}
        </div>
      );
    }

    // Default student view Overview
    const weeklyData = courseProgressData.length > 0
      ? courseProgressData
      : courses.map((c: any) => ({ name: c.plan || c.title, completed: 0, total: 0, progress: 0 }));

    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-orange-500 to-amber-600 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
          <div className="z-10 relative max-w-xl">
            <span className="bg-orange-600 text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider font-sans">Learning Streak: {overviewStats?.currentStreak ?? 0} Days 🔥</span>
            <h2 className="text-2xl font-bold mt-3">नमस्ते! Learn Hindi Daily</h2>
            <p className="text-sm mt-1 text-orange-100">Keep up your daily streaks to earn exclusive completion rewards.</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-10 font-bold text-9xl">हिन्दी</div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            
            {/* Chart Visualization */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider font-sans mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-orange-500" /> Course Completion Progress
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      itemStyle={{ fontSize: '12px' }}
                      labelStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#334155' }}
                    />
                    <Bar dataKey="progress" name="Completion (%)" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider font-sans">Your Assigned Course</h3>
                <Button onClick={() => onTabChange('All Courses')} variant="ghost" className="text-xs text-blue-600 p-0 h-auto hover:bg-transparent">Open Course</Button>
              </div>
              <div className="p-3 border border-slate-100 rounded-lg flex justify-between items-center text-xs">
                <div>
                  <h4 className="font-bold text-slate-700">{courses[0]?.title || 'No course published yet'}</h4>
                  <p className="text-[10px] text-slate-400">{courses[0]?.duration || ''}{courses[0]?.plan ? ` • ${courses[0].plan}` : ''} • {completedLessons.length} lessons completed</p>
                </div>
                <Button onClick={() => onTabChange('All Courses')} variant="outline" className="h-7 text-[10px]">Resume</Button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-xs text-slate-800 mb-4 flex items-center gap-2">
                <BookOpenText className="h-4 w-4 text-slate-600" /> Study Materials
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-orange-500" />
                    <div>
                      <h4 className="text-xs font-semibold text-slate-700">Hindi Study Notes</h4>
                      <p className="text-[9px] text-slate-400">Words, sentences, quizzes with Tamil meaning</p>
                    </div>
                  </div>
                  <Button onClick={() => onTabChange('Beginner Notes')} variant="outline" className="h-7 text-[10px] text-blue-600 hover:underline">Open</Button>
                </div>
                <div className="flex items-center justify-between p-3 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2">
                    <AwardIcon className="h-4 w-4 text-amber-500" />
                    <div>
                      <h4 className="text-xs font-semibold text-slate-700">My Certificates</h4>
                      <p className="text-[9px] text-slate-400">Generate and verify course certificates</p>
                    </div>
                  </div>
                  <Button onClick={() => onTabChange('Certificates')} variant="outline" className="h-7 text-[10px] text-blue-600 hover:underline">Open</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER TUTOR
  // ==========================================
  const renderTutor = () => {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Active Students</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.myStudents ?? 0}</h3>
            </div>
            <Users className="h-8 w-8 text-blue-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">My Sessions</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.mySessions ?? 0}</h3>
            </div>
            <Video className="h-8 w-8 text-emerald-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">My Courses</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.myCourses ?? 0}</h3>
            </div>
            <Award className="h-8 w-8 text-orange-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">My Lessons</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.myLessons ?? 0}</h3>
            </div>
            <BookOpen className="h-8 w-8 text-indigo-500 opacity-80" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">Class Curriculum Syllabus</h3>
                <Button onClick={() => onTabChange('My Courses')} variant="outline" className="h-7 text-[10px] text-blue-600 border-blue-200 bg-blue-50 hover:bg-blue-100">Manage</Button>
              </div>
              <div className="space-y-3">
                {courses.map((course: any) => (
                  <div key={course._id} className="p-3 border border-slate-100 rounded-lg flex justify-between items-center text-xs">
                    <div>
                      <h4 className="font-bold text-slate-700">{course.title}</h4>
                      <p className="text-[10px] text-slate-400 line-clamp-1">{course.description}</p>
                    </div>
                    <span className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{course.plan || course.difficulty}</span>
                  </div>
                ))}
                {courses.length === 0 && <p className="text-[11px] text-slate-400">No courses published yet.</p>}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-xs text-slate-800 mb-4">My Courses</h3>
              <p className="text-[11px] text-slate-500 mb-3">Open your published plan courses and lessons.</p>
              <Button onClick={() => onTabChange('My Courses')} variant="outline" className="h-7 text-[10px]">Open My Courses</Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER ADMIN
  // ==========================================
  const renderAdmin = () => {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Total Tutors</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.totalTutors ?? 0}</h3>
            </div>
            <Users className="h-8 w-8 text-blue-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Total Students</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.totalStudents ?? 0}</h3>
            </div>
            <Users className="h-8 w-8 text-orange-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Live Classes</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.totalLiveClasses ?? 0}</h3>
            </div>
            <Video className="h-8 w-8 text-emerald-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Paid Payments</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.totalPayments ?? 0}</h3>
            </div>
            <DollarSign className="h-8 w-8 text-indigo-500 opacity-80" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider font-sans">Active Certified Tutors</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {tutorsList.map((tutor, idx) => (
                <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-700">{tutor}</span>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Assigned</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-xs text-slate-800 mb-4 flex items-center gap-2">
              <Users className="h-4 w-4 text-orange-500" /> Active Students
            </h3>
            <div className="divide-y divide-slate-100">
              {studentsList.slice(0, 3).map((student, idx) => (
                <div key={idx} className="py-2 flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-700">{student}</span>
                  <span className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">Active</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER SUPER ADMIN
  // ==========================================
  const renderSuperAdmin = () => {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Active Subscriptions</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.activeSubscriptions ?? 0}</h3>
            </div>
            <Award className="h-8 w-8 text-blue-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Monthly Recurring Revenue</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">₹{Number(overviewStats?.mrr ?? 0).toLocaleString('en-IN')}</h3>
            </div>
            <DollarSign className="h-8 w-8 text-emerald-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Paid Payments</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.totalPayments ?? 0}</h3>
            </div>
            <Activity className="h-8 w-8 text-orange-500 opacity-80" />
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Registered Members</p>
              <h3 className="text-lg font-bold text-slate-800 mt-1">{overviewStats?.totalUsers ?? 0}</h3>
            </div>
            <Settings className="h-8 w-8 text-indigo-500 opacity-80" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-xs text-slate-800 uppercase tracking-wider">Active Subscription Packages</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {PLANS.map((plan) => (
                <div key={plan.name} className="py-2 flex justify-between text-xs">
                  <span>{plan.name}</span>
                  <span className="font-bold text-slate-700">₹{plan.price.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-xs text-slate-800 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-orange-500" /> Upcoming Live Sessions
            </h3>
            <div className="space-y-3">
              {sessions.slice(0, 3).map((s: any) => (
                <div key={s._id} className="p-2 border border-slate-100 rounded text-[11px] bg-slate-50">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span className="truncate">{s.title}</span>
                    <span className="text-[9px] text-slate-400">{new Date(s.startTime).toLocaleDateString()}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">{s.tutorName} • {s.status}</p>
                </div>
              ))}
              {sessions.length === 0 && <p className="text-[11px] text-slate-400">No live sessions scheduled.</p>}
            </div>
          </div>
        </div>
      </div>
    );
  };

  switch (role) {
    case Role.SUPERADMIN:
      return renderSuperAdmin();
    case Role.ADMIN:
      return renderAdmin();
    case Role.TUTOR:
      return renderTutor();
    case Role.STUDENT:
      return renderStudent();
    default:
      return renderStudent();
  }
};
