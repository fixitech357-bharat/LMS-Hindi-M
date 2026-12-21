import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PLANS, Role, isPaidPlan, getPlan } from '@xtutiraiseup/shared';
import { BookOpen, Clock, Lock, Play, ChevronLeft, Layers, GraduationCap, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/button';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

// Old paid tier names map to a plan rank so legacy accounts still unlock courses.
const LEGACY_RANK: Record<string, number> = {
  Basic: 0, Silver: 0, Premium: 2, Gold: 2, Enterprise: 3, Platinum: 3,
};

const PLAN_BADGE: Record<string, string> = {
  'Quick Start': 'bg-orange-100 text-orange-700 border-orange-200',
  'Kids Hindi': 'bg-pink-100 text-pink-700 border-pink-200',
  'Speak & Practice': 'bg-amber-100 text-amber-800 border-amber-200',
  'Personal Guidance': 'bg-indigo-100 text-indigo-700 border-indigo-200',
  'Free': 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

interface Props {
  role: Role;
}

export const CourseCatalog: React.FC<Props> = ({ role }) => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const isStudent = role === Role.STUDENT;
  const planName: string = user.subscription || 'Free';
  const userRank = isPaidPlan(planName)
    ? PLANS.findIndex((p) => p.name === planName)
    : (LEGACY_RANK[planName] ?? -1);

  const isLocked = (course: any) => {
    if (!isStudent) return false;
    const idx = PLANS.findIndex((p) => p.name === course.plan);
    if (idx === -1) return false;
    return idx > userRank;
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };

    const load = async () => {
      try {
        const res = await fetch(`${API}/api/v1/courses`, { headers });
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setCourses(list);

        const lessonLists = await Promise.all(
          list.map((c: any) =>
            fetch(`${API}/api/v1/lessons/course/${c._id}`, { headers })
              .then((r) => (r.ok ? r.json() : []))
              .catch(() => [])
          )
        );
        const map: Record<string, any[]> = {};
        list.forEach((c: any, i: number) => {
          map[c._id] = Array.isArray(lessonLists[i]) ? lessonLists[i] : [];
        });
        setLessonsByCourse(map);
      } catch (err) {
        console.error(err);
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const selectedCourse = courses.find((c) => c._id === selectedId) || null;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse">
              <div className="h-44 bg-slate-100" />
              <div className="p-5 space-y-3">
                <div className="h-4 bg-slate-100 rounded w-2/3" />
                <div className="h-3 bg-slate-100 rounded w-full" />
                <div className="h-3 bg-slate-100 rounded w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (selectedCourse) {
    const lessons = lessonsByCourse[selectedCourse._id] || [];
    const badgeClass = PLAN_BADGE[selectedCourse.plan] || 'bg-slate-100 text-slate-700 border-slate-200';

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <button
          onClick={() => setSelectedId(null)}
          className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-slate-100 rounded-lg text-slate-700 font-semibold text-xs border border-slate-200 bg-white shadow-sm"
        >
          <ChevronLeft className="h-4 w-4" /> All Courses
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="relative h-56 sm:h-64">
            <img src={selectedCourse.thumbnail} alt={selectedCourse.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {selectedCourse.plan && (
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border bg-white/95 ${badgeClass}`}>
                    {selectedCourse.plan}
                  </span>
                )}
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/20 backdrop-blur text-white border border-white/30">
                  {selectedCourse.difficulty}
                </span>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/20 backdrop-blur text-white border border-white/30 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {selectedCourse.duration}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold leading-tight">{selectedCourse.title}</h2>
              <p className="text-xs text-white/85 mt-1.5 max-w-2xl leading-relaxed">{selectedCourse.description}</p>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-orange-500" /> Course Lessons ({lessons.length})
              </h3>
              <span className="text-xs font-bold text-blue-700">{Number(selectedCourse.price) === 0 ? 'Free course' : `₹${Number(selectedCourse.price).toLocaleString('en-IN')}`}</span>
            </div>

            {lessons.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No lessons in this course yet.</p>
            ) : (
              <div className="space-y-3">
                {lessons.map((lesson: any, idx: number) => {
                  const done = (user.completedLessons || []).includes(lesson._id);
                  return (
                    <div
                      key={lesson._id}
                      className="group flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:shadow-md hover:border-orange-200 transition-all"
                    >
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="relative w-24 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-200 flex items-center justify-center">
                          {lesson.bookContent?.key ? (
                            <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-400 to-emerald-500 text-white text-xl">📖</span>
                          ) : (
                            <img
                              src={lesson.thumbnailUrl || selectedCourse.thumbnail}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                          <span className="absolute top-1 left-1 bg-slate-900/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            {idx + 1}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-800 truncate">{lesson.title}</h4>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{lesson.description}</p>
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-emerald-700">
                            <BookOpen className="h-3 w-3" /> {lesson.bookContent?.key ? 'Interactive book section' : `Video lesson ${idx === 0 ? '• Free preview' : '• Plan lesson'}`}
                          </span>
                        </div>
                      </div>
                      <Button
                        onClick={() => navigate(`/courses/${selectedCourse._id}/lessons/${lesson._id}`)}
                        className={`text-xs h-9 px-4 gap-1.5 shrink-0 ${done ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                      >
                        {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-white" />}
                        {done ? 'Review' : 'Start Lesson'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Hindi Courses</h2>
          <p className="text-xs text-slate-500 mt-1">
            Choose a course that matches your plan. Each course has video lessons, notes and quick tests.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto text-[11px] font-bold px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600">
          <GraduationCap className="h-3.5 w-3.5 text-orange-500" /> {courses.length} Courses
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {courses.map((course: any) => {
          const locked = isLocked(course);
          const lessons = lessonsByCourse[course._id] || [];
          const badgeClass = PLAN_BADGE[course.plan] || 'bg-slate-100 text-slate-700 border-slate-200';

          return (
            <div
              key={course._id}
              className={`bg-white rounded-2xl border shadow-sm overflow-hidden flex flex-col transition-all hover:shadow-lg ${
                locked ? 'border-slate-200 opacity-90' : 'border-slate-200 hover:-translate-y-0.5'
              }`}
            >
              <div className="relative h-44 overflow-hidden bg-slate-100">
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className={`w-full h-full object-cover transition-transform duration-500 ${locked ? 'grayscale-[40%]' : 'hover:scale-105'}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
                {course.plan && (
                  <span className={`absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full border shadow-sm ${badgeClass}`}>
                    {course.plan}
                  </span>
                )}
                <span className="absolute bottom-3 right-3 bg-white/95 text-slate-800 text-xs font-extrabold px-2.5 py-1 rounded-lg shadow">
                  {Number(course.price) === 0 ? 'Free' : `₹${Number(course.price).toLocaleString('en-IN')}`}
                </span>
                {locked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/35">
                    <span className="flex items-center gap-1.5 bg-white/95 text-slate-800 text-[11px] font-bold px-3 py-1.5 rounded-full shadow">
                      <Lock className="h-3.5 w-3.5" /> Unlocks with {course.plan}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-5 flex flex-col flex-1">
                <h3 className="text-base font-extrabold text-slate-900 leading-snug">{course.title}</h3>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed flex-1">{course.description}</p>

                <div className="flex items-center gap-2 mt-3 text-[10px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-1 rounded-md">
                    <Clock className="h-3 w-3" /> {course.duration}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-1 rounded-md">
                    <Layers className="h-3 w-3" /> {lessons.length} Lessons
                  </span>
                  <span className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-1 rounded-md">
                    {course.difficulty}
                  </span>
                </div>

                <Button
                  onClick={() => {
                    if (locked) {
                      toast.error(`This course is available in the ${course.plan} plan. Please upgrade to unlock it.`);
                      return;
                    }
                    setSelectedId(course._id);
                  }}
                  variant={locked ? 'outline' : 'default'}
                  className={`w-full mt-4 text-xs h-10 gap-1.5 ${
                    locked
                      ? 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      : 'bg-orange-500 hover:bg-orange-600 text-white'
                  }`}
                >
                  {locked ? <Lock className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                  {locked ? `Upgrade to ${course.plan}` : 'View Course & Lessons'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {!isStudent && (
        <p className="text-[11px] text-slate-400">
          Showing published plan courses. Use Manage Notes or Content Library to add learning material.
        </p>
      )}
    </div>
  );
};
