import React, { useCallback, useEffect, useState } from 'react';
import { GraduationCap, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import toast from 'react-hot-toast';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

interface Application {
  _id: string;
  userId: { _id: string; name: string; email: string; role: string };
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  languages: string;
  experienceYears: number;
  availability: string;
  message: string;
  status: string;
  adminNote: string;
  createdAt: string;
}

export const TutorApplicationsAdmin: React.FC = () => {
  const [items, setItems] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/tutor-applications`, { headers: headers() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not load applications');
      setItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.error(err.message || 'Could not load applications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const review = async (id: string, status: 'approved' | 'rejected') => {
    setBusyId(id);
    try {
      const res = await fetch(`${API}/api/v1/tutor-applications/${id}`, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify({ status, adminNote: notes[id] || '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not update application');
      toast.success(status === 'approved' ? 'Application approved. User is now a tutor.' : 'Application rejected.');
      load();
    } catch (err: any) {
      toast.error(err.message || 'Could not update application');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400 text-xs">Loading tutor applications...</div>;

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-emerald-600" /> Tutor Applications
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Approve a student application to give the tutor role.</p>
        </div>
        <Button variant="outline" className="h-8 text-xs gap-1.5" onClick={load}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-10 bg-white rounded-2xl border border-slate-200">
          No tutor applications yet. Students can apply from "Become a Tutor" in their dashboard.
        </p>
      ) : (
        <div className="space-y-4">
          {items.map(app => (
            <div key={app._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex flex-wrap justify-between items-start gap-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-800">{app.fullName}</h3>
                  <p className="text-xs text-slate-500">{app.email} {app.phone ? `• ${app.phone}` : ''} • Current role: {app.userId?.role || 'student'}</p>
                </div>
                <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                  app.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                  app.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {app.status}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl border border-slate-100 p-3">
                <p><strong>Qualification:</strong> {app.qualification}</p>
                <p><strong>Experience:</strong> {app.experienceYears} years</p>
                <p><strong>Languages:</strong> {app.languages || '-'}</p>
                <p><strong>Availability:</strong> {app.availability || '-'}</p>
                <p className="md:col-span-2"><strong>Message:</strong> {app.message}</p>
                {app.adminNote && <p className="md:col-span-2"><strong>Admin note:</strong> {app.adminNote}</p>}
              </div>
              {app.status === 'pending' && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={notes[app._id] || ''}
                    onChange={e => setNotes({ ...notes, [app._id]: e.target.value })}
                    placeholder="Optional note for the applicant"
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                  />
                  <Button
                    disabled={busyId === app._id}
                    onClick={() => review(app._id, 'approved')}
                    className="h-9 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button
                    disabled={busyId === app._id}
                    onClick={() => review(app._id, 'rejected')}
                    variant="outline"
                    className="h-9 text-xs gap-1.5 text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
