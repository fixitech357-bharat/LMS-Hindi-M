import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, Calendar, BookOpen, AlertCircle } from 'lucide-react';

export const MemberVerification = () => {
  const { memberId } = useParams();
  const [member, setMember] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const verifyMember = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/v1/users/verify/${memberId}`);
        if (!res.ok) {
          throw new Error('Member not found or invalid ID');
        }
        const data = await res.json();
        setMember(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (memberId) verifyMember();
  }, [memberId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full p-8 text-center bg-white shadow-2xl rounded-2xl border border-gray-200">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Verification Failed</h1>
          <p className="text-gray-500 mb-6">{error}</p>
          <Link to="/" className="text-indigo-600 hover:text-indigo-700 font-medium">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-br from-indigo-600 to-purple-700 opacity-10 blur-3xl transform -skew-y-6 -translate-y-32"></div>
      
      <div className="max-w-md w-full overflow-hidden shadow-2xl rounded-2xl border border-gray-200/50 dark:border-gray-700/50 relative z-10 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl">
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-6 text-center">
          <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <ShieldCheck className="w-10 h-10 text-emerald-500" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Verified Member</h1>
          <p className="text-emerald-100 font-medium">QuickHindiLearning Academy</p>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex flex-col items-center text-center">
            {member.avatar ? (
              <img src={member.avatar} alt={member.name} className="w-24 h-24 rounded-full border-4 border-white shadow-md mb-4" />
            ) : (
              <div className="w-24 h-24 rounded-full border-4 border-white shadow-md mb-4 bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-3xl font-bold">
                {member.name.charAt(0)}
              </div>
            )}
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{member.name}</h2>
            <div className="mt-2 inline-block px-3 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300 rounded-full font-mono font-bold">
              {member.memberId}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center text-gray-700 dark:text-gray-300">
              <BookOpen className="w-5 h-5 mr-3 text-indigo-500" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Current Course</p>
                <p className="font-medium">Hindi Fluency Masterclass</p>
              </div>
            </div>
            <div className="flex items-center text-gray-700 dark:text-gray-300">
              <Calendar className="w-5 h-5 mr-3 text-indigo-500" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Join Date</p>
                <p className="font-medium">
                  {member.memberSince ? new Date(member.memberSince).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Legacy Member'}
                </p>
              </div>
            </div>
            <div className="flex items-center text-gray-700 dark:text-gray-300">
              <ShieldCheck className="w-5 h-5 mr-3 text-indigo-500" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Status</p>
                <p className="font-medium capitalize text-emerald-600">{member.status}</p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
            <p className="text-xs text-gray-500">
              This digital pass verifies that {member.name} is an active registered member of the platform.
            </p>
          </div>
        </div>
      </div>
      
      <div className="mt-8 text-center relative z-10">
        <Link to="/" className="text-gray-500 hover:text-indigo-600 transition-colors font-medium">
          QuickHindiLearning.com
        </Link>
      </div>
    </div>
  );
};
