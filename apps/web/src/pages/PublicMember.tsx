import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { User, Award, ShieldCheck, XCircle } from 'lucide-react';

export const PublicMember: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [memberData, setMemberData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/users/member/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('Member not found');
        return res.json();
      })
      .then(data => {
        setMemberData(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><p className="text-slate-500 animate-pulse">Loading profile...</p></div>;
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 space-y-4">
        <XCircle className="h-16 w-16 text-red-500" />
        <h1 className="text-xl font-bold text-slate-800">Profile Not Found</h1>
        <p className="text-slate-500">{error}</p>
        <Link to="/" className="text-blue-600 hover:underline">Return to Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative">
          <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700"></div>
          <div className="px-8 pb-8">
            <div className="relative -mt-16 mb-4 flex items-end justify-between">
              <div className="h-32 w-32 bg-white rounded-full p-2">
                <div className="h-full w-full bg-slate-100 rounded-full flex items-center justify-center text-4xl font-bold text-slate-400">
                  {memberData?.avatar ? (
                    <img src={memberData.avatar} alt="Avatar" className="h-full w-full rounded-full object-cover" />
                  ) : (
                    memberData?.name?.charAt(0) || 'M'
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-bold mb-4">
                <ShieldCheck className="h-4 w-4" /> Verified {memberData?.role || 'student'}
              </div>
            </div>
            
            <h1 className="text-2xl font-bold text-slate-800">{memberData?.name}</h1>
            <p className="text-slate-500 font-mono mt-1">Member ID: {memberData?.memberId}</p>
            
            <div className="mt-6 flex flex-wrap gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[150px]">
                <p className="text-xs text-slate-500">Role</p>
                <p className="font-semibold text-slate-800 capitalize">{memberData?.role || 'Student'}</p>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[150px]">
                <p className="text-xs text-slate-500">Joined</p>
                <p className="font-semibold text-slate-800">
                  {memberData?.memberSince || memberData?.createdAt ? new Date(memberData.memberSince || memberData.createdAt).toLocaleDateString() : 'Unknown'}
                </p>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 min-w-[150px]">
                <p className="text-xs text-slate-500">Plan</p>
                <p className="font-semibold text-slate-800">{memberData?.subscription || 'Free'}</p>
              </div>
            </div>
          </div>
        </div>

        {memberData?.certificates && memberData.certificates.length > 0 && (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Award className="h-5 w-5 text-orange-500" /> Academic Credentials
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {memberData.certificates.map((cert: any) => (
                <div key={cert._id} className="border border-slate-200 rounded-xl p-4 flex justify-between items-center hover:border-blue-300 transition-colors">
                  <div>
                    <h3 className="font-semibold text-slate-700 text-sm">{cert.courseId?.title || 'Course Certificate'}</h3>
                    <p className="text-xs text-slate-400 mt-1">Issued: {new Date(cert.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Link to={`/certificate/${cert.certificateId}`} className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg font-medium hover:bg-blue-100">
                    Verify
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
