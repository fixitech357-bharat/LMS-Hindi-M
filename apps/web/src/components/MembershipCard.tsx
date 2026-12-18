import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Download, Share2, Shield, Calendar, Award } from 'lucide-react';
import logoImg from '../assets/logo.jpg';
import { isPaidPlan } from '@xtutiraiseup/shared';

interface MembershipCardProps {
  user: {
    name: string;
    memberId: string;
    role?: string;
    subscription: string;
    memberSince?: Date | string;
    createdAt?: Date | string;
    avatar?: string;
  };
}

export const MembershipCard: React.FC<MembershipCardProps> = ({ user }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  
  const verificationUrl = `${window.location.origin}/member/${user.memberId}`;

  const downloadPNG = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, { backgroundColor: null, scale: 2, useCORS: true, allowTaint: true });
      const link = document.createElement('a');
      link.download = `QHL_Member_${user.memberId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Error generating PNG', err);
    }
  };

  const downloadPDF = async () => {
    if (!cardRef.current) return;
    try {
      const canvas = await html2canvas(cardRef.current, { backgroundColor: null, scale: 2, useCORS: true, allowTaint: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`QHL_Member_${user.memberId}.pdf`);
    } catch (err) {
      console.error('Error generating PDF', err);
    }
  };

  const shareCard = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My QuickHindiLearning Membership',
          text: `Check out my verified Hindi Learning profile! Member ID: ${user.memberId}`,
          url: verificationUrl
        });
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else {
      navigator.clipboard.writeText(verificationUrl);
      alert('Verification link copied to clipboard!');
    }
  };

  const isPremium = isPaidPlan(user.subscription) || user.subscription === 'Platinum' || user.subscription === 'Gold' || user.subscription === 'Silver' || user.subscription === 'Premium' || user.subscription === 'Enterprise' || user.subscription === 'Basic';
  const joined = user.memberSince || user.createdAt;

  return (
    <div className="w-full max-w-2xl mx-auto my-8">
      <div className="flex justify-between items-end mb-4 px-2">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">My Quick Hindi ID Card</h3>
        <div className="flex space-x-2">
          <button onClick={downloadPNG} className="p-2 text-gray-500 hover:text-indigo-600 bg-gray-100 hover:bg-indigo-50 dark:bg-gray-800 dark:hover:bg-indigo-900/30 rounded-lg transition-colors" title="Download PNG">
            <Download className="w-4 h-4" />
          </button>
          <button onClick={downloadPDF} className="text-sm font-medium px-3 py-1.5 text-gray-500 hover:text-indigo-600 bg-gray-100 hover:bg-indigo-50 dark:bg-gray-800 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
            PDF
          </button>
          <button onClick={shareCard} className="p-2 text-gray-500 hover:text-indigo-600 bg-gray-100 hover:bg-indigo-50 dark:bg-gray-800 dark:hover:bg-indigo-900/30 rounded-lg transition-colors" title="Share">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div 
        ref={cardRef}
        className={`relative overflow-hidden rounded-2xl shadow-2xl p-6 sm:p-8 border border-white/20 backdrop-blur-md text-white`}
        style={{ 
          minHeight: '320px',
          background: isPremium 
            ? 'linear-gradient(to bottom right, #0f172a, #312e81, #581c87)' 
            : 'linear-gradient(to bottom right, #6366f1, #2563eb)'
        }}
      >
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl translate-y-1/4 -translate-x-1/4"></div>

        <div className="relative z-10 h-full flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div className="flex items-center space-x-3">
              <img src={logoImg} alt="Quick Hindi Learning" className="w-12 h-12 rounded-full border-2 border-white/20 shadow-md" />
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">QuickHindiLearning</h2>
                <p className="text-sm text-indigo-200 font-medium tracking-wide">ACADEMY {String(user.role || 'member').toUpperCase()}</p>
              </div>
            </div>
            {isPremium && (
              <div className="flex items-center px-3 py-1 rounded-full bg-gradient-to-r from-amber-200 to-yellow-500 text-yellow-900 text-xs font-bold uppercase tracking-wider shadow-md">
                <Award className="w-3 h-3 mr-1" />
                {user.subscription}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-end sm:items-center mt-8 gap-6">
            <div className="flex items-center space-x-5 w-full sm:w-auto">
              {user.avatar ? (
                <img src={user.avatar} crossOrigin="anonymous" alt={user.name} className="w-20 h-20 rounded-xl object-cover border-2 border-white/30 shadow-lg" />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-white/10 border-2 border-white/30 shadow-lg flex items-center justify-center text-3xl font-bold text-white/80">
                  {user.name.charAt(0)}
                </div>
              )}
              
              <div className="space-y-1">
                <p className="text-xs text-indigo-200 uppercase tracking-widest font-semibold">Member Name</p>
                <h3 className="text-2xl font-bold">{user.name}</h3>
                <div className="flex items-center space-x-4 mt-2">
                  <div>
                    <p className="text-[10px] text-indigo-200 uppercase tracking-wider">Member ID</p>
                    <p className="font-mono font-medium text-lg">{user.memberId || 'Pending'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-indigo-200 uppercase tracking-wider">Joined</p>
                    <p className="font-medium text-sm mt-0.5">
                      {joined ? new Date(joined).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '-'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-2 rounded-xl shadow-lg self-end sm:self-auto shrink-0">
              <QRCodeSVG 
                value={verificationUrl} 
                size={80}
                bgColor={"#ffffff"}
                fgColor={"#000000"}
                level={"L"}
                includeMargin={false}
              />
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/10 flex justify-between items-center text-xs text-indigo-200/80">
            <div className="flex items-center space-x-1">
              <Shield className="w-3 h-3" />
              <span>Verified Digital Pass</span>
            </div>
            <span>Issued by XSympan Technologies</span>
          </div>
        </div>
      </div>
    </div>
  );
};
