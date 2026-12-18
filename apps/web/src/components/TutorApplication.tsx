import React, { useEffect, useState } from 'react';
import { GraduationCap, CheckCircle2, Clock, XCircle, Send } from 'lucide-react';
import { Button } from './ui/button';
import toast from 'react-hot-toast';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

interface Application {
  _id: string;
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

export const TutorApplication: React.FC = () => {
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  const [form, setForm] = useState({
    fullName: user.name || '',
    phone: user.phone || '',
    qualification: '',
    languages: 'Hindi, English, Tamil',
    experienceYears: 0,
    availability: '',
    message: '',
  });

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` });

  useEffect(() => {
    fetch(`${API}/api/v1/tutor-applications/me`, { headers: headers() })
      .then(res => (res.ok ? res.json() : null))
      .then(data => setApplication(data && data._id ? data : null))
      .catch(() => setApplication(null))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API}/api/v1/tutor-applications`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ ...form, experienceYears: Number(form.experienceYears) || 0 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not submit application');
      setApplication(data);
      toast.success('Application submitted. Admin will review it soon.');
    } catch (err: any) {
      toast.error(err.message || 'Could not submit application');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400 text-xs">Loading application...</div>;

  if (application) {
    const styles: Record<string, string> = {
      pending: 'bg-amber-50 border-amber-200 text-amber-800',
      approved: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      rejected: 'bg-red-50 border-red-200 text-red-800',
    };
    const Icon = application.status === 'approved' ? CheckCircle2 : application.status === 'rejected' ? XCircle : Clock;
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-emerald-600" /> Tutor Application
        </h2>
        <div className={`border rounded-xl p-4 flex items-start gap-3 ${styles[application.status] || styles.pending}`}>
          <Icon className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold uppercase tracking-wide">{application.status}</p>
            {application.status === 'pending' && <p>Your application is with the admin team. You will get a notification after review.</p>}
            {application.status === 'approved' && <p>You are now a tutor. Log out and log in again to open the tutor workspace.</p>}
            {application.status === 'rejected' && <p>Your application was not approved this time. You can apply again later.</p>}
            {application.adminNote && <p className="font-semibold">Admin note: {application.adminNote}</p>}
          </div>
        </div>
        <div className="bg-slate-50 rounded-xl border border-slate-100 p-4 text-xs text-slate-600 space-y-1">
          <p><strong>Name:</strong> {application.fullName}</p>
          <p><strong>Qualification:</strong> {application.qualification}</p>
          <p><strong>Languages:</strong> {application.languages}</p>
          <p><strong>Experience:</strong> {application.experienceYears} years</p>
          <p><strong>Availability:</strong> {application.availability || '-'}</p>
          <p><strong>Message:</strong> {application.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-1">
        <GraduationCap className="h-5 w-5 text-emerald-600" /> Become a Hindi Tutor
      </h2>
      <p className="text-xs text-slate-500 mb-6">Fill this form to apply as a tutor. An admin will review your application.</p>
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Full Name</label>
            <input required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Phone</label>
            <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+91..." className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Qualification</label>
            <input required value={form.qualification} onChange={e => setForm({ ...form, qualification: e.target.value })} placeholder="e.g. B.A. Hindi, B.Ed" className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Teaching Experience (years)</label>
            <input type="number" min={0} max={50} value={form.experienceYears} onChange={e => setForm({ ...form, experienceYears: Number(e.target.value) })} className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Languages You Speak</label>
            <input value={form.languages} onChange={e => setForm({ ...form, languages: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Available Time</label>
            <input value={form.availability} onChange={e => setForm({ ...form, availability: e.target.value })} placeholder="e.g. Weekdays 6 PM - 9 PM" className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500" />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Why do you want to teach on Quick Hindi?</label>
          <textarea required rows={3} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Tell us about your teaching style and experience." className="w-full border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-blue-500 font-sans" />
        </div>
        <Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-700 text-xs py-2 px-5 h-auto gap-1.5">
          <Send className="h-3.5 w-3.5" /> {saving ? 'Submitting...' : 'Submit Application'}
        </Button>
      </form>
    </div>
  );
};
