import React, { useCallback, useEffect, useState } from 'react';
import { Award, ExternalLink, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import toast from 'react-hot-toast';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

interface Cert {
  _id: string;
  certificateId: string;
  courseId: { _id: string; title: string };
  score: number;
  createdAt: string;
}

interface CourseRow {
  _id: string;
  title: string;
  plan?: string;
  lessons: number;
  completed: number;
}

export const MyCertificates: React.FC = () => {
  const [certs, setCerts] = useState<Cert[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [certsRes, coursesRes] = await Promise.all([
        fetch(`${API}/api/v1/certificates/my`, { headers: headers() }),
        fetch(`${API}/api/v1/courses`, { headers: headers() }),
      ]);
      const certData = certsRes.ok ? await certsRes.json() : [];
      const courseData = coursesRes.ok ? await coursesRes.json() : [];
      setCerts(Array.isArray(certData) ? certData : []);
      const list = Array.isArray(courseData) ? courseData : [];
      const rows: CourseRow[] = await Promise.all(
        list.map(async (c: any) => {
          const [lr, pr] = await Promise.all([
            fetch(`${API}/api/v1/lessons/course/${c._id}`, { headers: headers() }),
            fetch(`${API}/api/v1/lesson-progress/course/${c._id}`, { headers: headers() }),
          ]);
          const lessons = lr.ok ? await lr.json() : [];
          const progress = pr.ok ? await pr.json() : [];
          const completed = Array.isArray(progress) ? progress.filter((p: any) => p.completed).length : 0;
          return { _id: c._id, title: c.title, plan: c.plan, lessons: Array.isArray(lessons) ? lessons.length : 0, completed };
        })
      );
      setCourses(rows);
    } catch {
      setCerts([]);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async (courseId: string) => {
    setBusy(courseId);
    try {
      const res = await fetch(`${API}/api/v1/certificates`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ courseId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not generate certificate');
      toast.success('Certificate ready');
      load();
    } catch (err: any) {
      toast.error(err.message || 'Could not generate certificate');
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400 text-xs">Loading certificates...</div>;

  const certifiedCourseIds = new Set(certs.map(c => c.courseId?._id));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Award className="h-5 w-5 text-orange-500" /> My Certificates
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Complete all lessons with a quiz score of 50% or more to unlock a certificate.</p>
        </div>
        <Button variant="outline" className="h-8 text-xs gap-1.5" onClick={load}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {certs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certs.map(c => (
            <div key={c._id} className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-bold text-sm text-slate-800">{c.courseId?.title || 'Course Certificate'}</h3>
                  <p className="text-[11px] text-slate-500 mt-1 font-mono">{c.certificateId}</p>
                  <p className="text-[11px] text-slate-500">Score: {Math.round(c.score)}% • Issued {new Date(c.createdAt).toLocaleDateString()}</p>
                </div>
                <Award className="h-8 w-8 text-amber-500 shrink-0" />
              </div>
              <a
                href={`/certificate/${c.certificateId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 mt-4 text-xs font-semibold text-blue-600 hover:underline"
              >
                Open public verification page <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
        <h3 className="font-bold text-sm text-slate-800">Course Eligibility</h3>
        {courses.length === 0 ? (
          <p className="text-xs text-slate-400">No courses found.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {courses.map(c => {
              const done = certifiedCourseIds.has(c._id);
              const complete = c.lessons > 0 && c.completed >= c.lessons;
              return (
                <div key={c._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-700">{c.title}</p>
                    <p className="text-[10px] text-slate-400">{c.completed}/{c.lessons} lessons completed{c.plan ? ` • ${c.plan} plan` : ''}</p>
                  </div>
                  {done ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">Issued</span>
                  ) : (
                    <Button
                      disabled={!complete || busy === c._id}
                      onClick={() => generate(c._id)}
                      className="h-8 text-xs bg-orange-600 hover:bg-orange-700 disabled:opacity-50"
                    >
                      {busy === c._id ? 'Generating...' : complete ? 'Generate Certificate' : 'Complete all lessons first'}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
