import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, Video, Clock, Plus, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { JitsiMeeting } from './JitsiMeeting';
import toast from 'react-hot-toast';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

interface Session {
  _id?: string;
  id: string;
  title: string;
  description: string;
  tutorName: string;
  startTime: string;
  durationMinutes: number;
  roomName: string;
  meetingLink?: string;
  status: string;
}

interface LiveCalendarProps {
  canSchedule?: boolean;
  userName?: string;
}

export const LiveCalendar: React.FC<LiveCalendarProps> = ({ canSchedule = false, userName = 'Hindi Student' }) => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRoom, setActiveRoom] = useState<Session | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', startTime: '', durationMinutes: 45 });

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` });

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/live-sessions`, { headers: headers() });
      if (!res.ok) throw new Error('Could not load live sessions');
      const data = await res.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.error(err.message || 'Could not load live sessions');
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Title is required');
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        title: form.title,
        description: form.description,
        durationMinutes: Number(form.durationMinutes) || 45,
      };
      if (form.startTime) payload.startTime = new Date(form.startTime).toISOString();
      const res = await fetch(`${API}/api/v1/live-sessions`, { method: 'POST', headers: headers(), body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not schedule class');
      toast.success('Live class scheduled');
      setForm({ title: '', description: '', startTime: '', durationMinutes: 45 });
      setShowForm(false);
      loadSessions();
    } catch (err: any) {
      toast.error(err.message || 'Could not schedule class');
    } finally {
      setSaving(false);
    }
  };

  const enterRoom = async (s: Session) => {
    setActiveRoom(s);
    try {
      await fetch(`${API}/api/v1/attendance/mark`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ type: 'live_class', status: 'present', note: s.title }),
      });
    } catch {
      // Attendance marking is best effort.
    }
  };

  if (activeRoom) {
    return (
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm max-w-4xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-slate-800">{activeRoom.title}</h3>
            <p className="text-[10px] text-slate-400">Tutor: {activeRoom.tutorName} • Room: {activeRoom.roomName}</p>
          </div>
          <Button variant="outline" className="text-xs h-8" onClick={() => setActiveRoom(null)}>Leave Room</Button>
        </div>
        <div className="h-[500px] rounded-xl overflow-hidden border border-slate-200">
          <JitsiMeeting roomName={activeRoom.roomName} displayName={userName} onLeave={() => setActiveRoom(null)} />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-500" /> Scheduled Live Classes Calendar
          </h3>
          <p className="text-xs text-slate-500 mt-1">Review dates, topics, and click to enter the Jitsi room directly.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-8 text-xs gap-1.5" onClick={loadSessions}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          {canSchedule && (
            <Button className="h-8 text-xs gap-1.5 bg-blue-600 hover:bg-blue-700" onClick={() => setShowForm(v => !v)}>
              <Plus className="h-3.5 w-3.5" /> Schedule Class
            </Button>
          )}
        </div>
      </div>

      {showForm && canSchedule && (
        <form onSubmit={handleCreate} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Class Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Live Speaking Practice: Greetings"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Start Time</label>
              <input
                type="datetime-local"
                value={form.startTime}
                onChange={e => setForm({ ...form, startTime: e.target.value })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="What will students practice in this class?"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 font-sans"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Duration (minutes)</label>
              <input
                type="number"
                min={15}
                max={180}
                value={form.durationMinutes}
                onChange={e => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-8 text-xs" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} className="h-8 text-xs bg-blue-600 hover:bg-blue-700">
              {saving ? 'Saving...' : 'Schedule Class'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-slate-400 text-center py-8">Loading live classes...</p>
      ) : sessions.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-8 bg-slate-50 rounded-xl border border-slate-100">
          No live classes scheduled yet.
        </p>
      ) : (
        <div className="space-y-4">
          {sessions.map(s => {
            const startDate = new Date(s.startTime);
            return (
              <div key={s._id || s.id} className="p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="space-y-1">
                  <span className="bg-blue-50 text-blue-700 text-[9px] font-bold px-2 py-0.5 rounded-full inline-block uppercase">
                    {s.status} Room
                  </span>
                  <h4 className="font-bold text-xs text-slate-700">{s.title}</h4>
                  {s.description && <p className="text-[10px] text-slate-500 leading-relaxed font-sans">{s.description}</p>}
                  <div className="flex flex-wrap gap-3 text-[10px] text-slate-400 font-sans pt-1">
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {startDate.toLocaleDateString()} at {startDate.toLocaleTimeString()}</span>
                    <span>Duration: {s.durationMinutes}m</span>
                    <span>Tutor: {s.tutorName}</span>
                  </div>
                </div>
                <Button onClick={() => enterRoom(s)} className="bg-blue-600 hover:bg-blue-700 text-xs py-1.5 px-3 h-auto shrink-0 gap-1.5">
                  <Video className="h-4 w-4" /> Enter Room
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
