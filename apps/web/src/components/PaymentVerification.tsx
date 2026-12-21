import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Loader2, ExternalLink, RefreshCw, BadgeCheck, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './ui/button';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000');

type Row = {
  payment: {
    _id: string;
    userId: string;
    planName: string;
    amount: number;
    status: string;
    paymentMethod?: string;
    proofUrl?: string;
    proofStatus?: string;
    paymentReference?: string;
    reviewNote?: string;
    razorpayOrderId: string;
    razorpayPaymentId?: string;
    createdAt: string;
  };
  user: { id: string; name: string; email: string; memberId: string };
};

export const PaymentVerification: React.FC = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'failed'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/v1/payments/admin`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const review = async (id: string, action: 'approve' | 'reject') => {
    setBusyId(id);
    try {
      const res = await fetch(`${API}/api/v1/payments/${id}/review`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ action, note: notes[id] || '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Action failed');
      toast.success(data.message || 'Done');
      load();
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  const shown = rows.filter((r) => filter === 'all' || r.payment.status === filter);
  const pendingCount = rows.filter((r) => r.payment.status === 'pending').length;

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Payment Verification</h2>
          <p className="text-xs text-slate-500 mt-1">Check UPI payment screenshots and approve or reject them. Plan activates only after approval.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700">
            <Clock className="h-3.5 w-3.5" /> {pendingCount} pending
          </span>
          <button onClick={load} className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['pending', 'paid', 'failed', 'all'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-[11px] font-bold px-3 py-1.5 rounded-full border transition-colors ${filter === f ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
          >
            {f === 'pending' ? 'Pending' : f === 'paid' ? 'PAID / Approved' : f === 'failed' ? 'Rejected / Failed' : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
        </div>
      ) : shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-400">
          No payments in this list.
        </div>
      ) : (
        <div className="space-y-4">
          {shown.map(({ payment: p, user: u }) => (
            <div key={p._id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col lg:flex-row gap-5">
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border ${
                    p.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : p.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {p.status === 'paid' && <BadgeCheck className="h-3 w-3" />}
                    {p.status === 'paid' ? 'PAID' : p.status}
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">{p.planName}</span>
                  <span className="text-sm font-extrabold text-slate-900">₹{p.amount.toLocaleString('en-IN')}</span>
                  <span className="text-[10px] text-slate-400">{new Date(p.createdAt).toLocaleString()}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Student</p>
                    <p className="font-bold text-slate-800">{u.name}</p>
                    <p className="text-[11px] text-slate-500">{u.email}</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Member ID</p>
                    <p className="font-mono font-bold text-slate-800">{u.memberId || 'N/A'}</p>
                    <p className="text-[11px] text-slate-500">Order: {p.razorpayOrderId}</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Method</p>
                    <p className="font-semibold text-slate-700">{p.paymentMethod || 'razorpay'}</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">UPI / Payment Reference</p>
                    <p className="font-mono text-slate-700 break-all">{p.paymentReference || p.razorpayPaymentId || '—'}</p>
                  </div>
                </div>

                {p.reviewNote && <p className="text-[11px] text-slate-500">Admin note: {p.reviewNote}</p>}

                {p.status !== 'paid' && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      value={notes[p._id] || ''}
                      onChange={(e) => setNotes((n) => ({ ...n, [p._id]: e.target.value }))}
                      placeholder="Note (optional)"
                      className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-orange-400"
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() => review(p._id, 'approve')}
                        disabled={busyId === p._id}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9 gap-1.5"
                      >
                        {busyId === p._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Approve
                      </Button>
                      <Button
                        onClick={() => review(p._id, 'reject')}
                        disabled={busyId === p._id}
                        variant="outline"
                        className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs h-9 gap-1.5"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="w-full lg:w-52 shrink-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1.5">Payment Screenshot</p>
                {p.proofUrl ? (
                  <a href={p.proofUrl} target="_blank" rel="noreferrer" className="block group">
                    <img src={p.proofUrl} alt="Payment proof" className="w-full max-h-40 object-contain rounded-xl border border-slate-200 bg-slate-50 group-hover:border-orange-300" />
                    <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-blue-600">
                      <ExternalLink className="h-3 w-3" /> Open full screenshot
                    </span>
                  </a>
                ) : (
                  <div className="h-24 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-400">No screenshot</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
