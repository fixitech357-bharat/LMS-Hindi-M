import React from 'react';
import { ScrollText, ShieldCheck, FileText, CheckCircle2 } from 'lucide-react';
import { Button } from './ui/button';

interface TermsAndConditionsProps {
  onAccept?: () => void;
  onDecline?: () => void;
  isStandalone?: boolean;
}

export const TermsAndConditions: React.FC<TermsAndConditionsProps> = ({ onAccept, onDecline, isStandalone = false }) => {
  const content = (
    <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col font-sans max-h-[85vh]">
      <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <ScrollText className="h-6 w-6 text-blue-600" /> Terms & Conditions
          </h2>
          <p className="text-xs text-slate-500 mt-1">Last updated: June 2026 • Quick Hindi Academy</p>
        </div>
        <ShieldCheck className="h-10 w-10 text-emerald-500 opacity-20" />
      </div>

      <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-600 flex-1">
        <section className="space-y-2">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5"><FileText className="h-4 w-4" /> 1. Introduction</h3>
          <p className="leading-relaxed">
            Welcome to Quick Hindi Academy. By accessing our platform, you agree to these terms. We provide language learning resources, live video classes, and AI-assisted tutoring.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5"><FileText className="h-4 w-4" /> 2. User Accounts & Subscriptions</h3>
          <p className="leading-relaxed">
            You must maintain the confidentiality of your account credentials. Subscription plans (Quick Start, Kids Hindi, Speak & Practice, Personal Guidance) grant access to locked modules. Payments are non-refundable after the first 7 days of usage.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5"><FileText className="h-4 w-4" /> 3. Code of Conduct</h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>Users must maintain respectful behavior in Live Jitsi Classes and Chat Rooms.</li>
            <li>Hate speech, spam, or harassment will result in immediate account termination.</li>
            <li>Tutors reserve the right to remove disruptive students from live sessions.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5"><FileText className="h-4 w-4" /> 4. Intellectual Property</h3>
          <p className="leading-relaxed">
            All course materials, PDFs, and video content are the exclusive property of Quick Hindi Academy. Unauthorized distribution or resale is strictly prohibited.
          </p>
        </section>
        
        <section className="space-y-2">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5"><FileText className="h-4 w-4" /> 5. Data & Privacy</h3>
          <p className="leading-relaxed">
            We collect basic analytics and progress tracking (e.g., video watch times, quiz scores) to improve your learning experience. We do not sell your personal data to third parties.
          </p>
        </section>
      </div>

      {(!isStandalone && onAccept) && (
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
          {onDecline && (
            <Button onClick={onDecline} variant="outline" className="text-xs h-9">
              Decline
            </Button>
          )}
          <Button onClick={onAccept} className="bg-blue-600 hover:bg-blue-700 text-xs h-9 gap-1.5">
            <CheckCircle2 className="h-4 w-4" /> Accept Terms
          </Button>
        </div>
      )}
    </div>
  );

  if (isStandalone) {
    return (
      <div className="min-h-screen bg-slate-100 p-8 flex items-center justify-center">
        {content}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      {content}
    </div>
  );
};
