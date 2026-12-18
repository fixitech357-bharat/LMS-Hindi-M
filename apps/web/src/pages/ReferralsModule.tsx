import React, { useState } from 'react';
import { Gift, Copy, CheckCircle2, Users, Settings } from 'lucide-react';
import { Role } from '@xtutiraiseup/shared';
import { Button } from '../components/ui/button';
import toast from 'react-hot-toast';

interface ReferralsModuleProps {
  role: Role;
}

export const ReferralsModule: React.FC<ReferralsModuleProps> = ({ role }) => {
  const [copied, setCopied] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(() => Number(localStorage.getItem('referralReward')) || 1000);
  const [minDays, setMinDays] = useState(() => Number(localStorage.getItem('referralMinDays')) || 7);

  const userObj = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();
  const referralCode = userObj?.memberId || userObj?.userIdCode || 'QHL2026';
  const referralLink = `${window.location.origin}/register?ref=${referralCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success('Referral link copied');
    setTimeout(() => setCopied(false), 3000);
  };

  const handleSaveConfig = () => {
    localStorage.setItem('referralReward', String(rewardAmount));
    localStorage.setItem('referralMinDays', String(minDays));
    toast.success('Referral configuration saved on this device');
  };

  if (role === Role.ADMIN || role === Role.SUPERADMIN) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Gift className="h-6 w-6 text-pink-500" /> Referrals Data & Rewards
          </h2>
          <p className="text-sm text-slate-500 mt-1">Configure the reward for each successful referral.</p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-bold text-sm text-slate-800 mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5 text-indigo-500" /> Refer & Earn Configuration
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Reward Per Referral (₹)</label>
              <input type="number" value={rewardAmount} onChange={e => setRewardAmount(Number(e.target.value))} className="w-full border border-slate-200 rounded-lg px-4 py-2 text-xs focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Minimum Days Active Required</label>
              <input type="number" value={minDays} onChange={e => setMinDays(Number(e.target.value))} className="w-full border border-slate-200 rounded-lg px-4 py-2 text-xs focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
          <Button onClick={handleSaveConfig} className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-xs py-2 px-6 h-auto">Save Configuration</Button>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h3 className="font-bold text-sm text-slate-700">Recent Referrals</h3>
          </div>
          <div className="p-10 text-center text-xs text-slate-400">
            <Users className="h-8 w-8 mx-auto mb-2 text-slate-300" />
            No referral records yet. Each member can share the referral link shown on their Refer & Earn page.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-gradient-to-br from-pink-500 to-rose-600 p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 max-w-lg">
          <span className="bg-white/20 text-white text-[10px] px-3 py-1.5 rounded-full font-bold uppercase tracking-widest inline-flex items-center gap-1.5 border border-white/20">
            <Gift className="w-3 h-3" /> Refer & Earn Rewards
          </span>
          <h2 className="text-3xl sm:text-4xl font-black mt-5 tracking-tight">Invite Friends, Get Gift Cards!</h2>
          <p className="text-sm mt-3 text-pink-100 leading-relaxed">
            Share your link with friends. When a friend joins using your link and stays active for {minDays} days, you earn a <strong className="text-white">₹{rewardAmount} Amazon Gift Card</strong>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-center">
          <h3 className="font-bold text-sm text-slate-800 mb-4">Your Unique Referral Link</h3>
          <div className="flex items-center gap-2 mb-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 truncate flex-1 font-mono">
              {referralLink}
            </div>
            <Button onClick={handleCopy} className="h-[42px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shrink-0">
              {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-[10px] text-slate-400">Your referral code is your Member ID: {referralCode}</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 mb-4">Referral History</h3>
          <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
            <Users className="h-8 w-8 mx-auto mb-2 text-slate-300" />
            No referrals yet.
          </div>
        </div>
      </div>
    </div>
  );
};
