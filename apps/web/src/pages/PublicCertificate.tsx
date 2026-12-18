import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Award, CheckCircle, XCircle } from 'lucide-react';

export const PublicCertificate: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [certData, setCertData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/v1/certificates/verify/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('Certificate not found or invalid');
        return res.json();
      })
      .then(data => {
        setCertData(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><p className="text-slate-500 animate-pulse">Verifying certificate...</p></div>;
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 space-y-4">
        <XCircle className="h-16 w-16 text-red-500" />
        <h1 className="text-xl font-bold text-slate-800">Verification Failed</h1>
        <p className="text-slate-500">{error}</p>
        <Link to="/" className="text-blue-600 hover:underline">Return to Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden">
        <div className="bg-emerald-600 p-6 text-center text-white space-y-2">
          <CheckCircle className="h-12 w-12 mx-auto" />
          <h1 className="text-2xl font-bold">Certificate Verified</h1>
          <p className="opacity-90">This is a valid credential issued by Quick Hindi LMS</p>
        </div>
        
        <div className="p-8 space-y-6">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
            <div className="h-16 w-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-2xl">
              {certData?.studentId?.name?.charAt(0) || 'S'}
            </div>
            <div>
              <p className="text-sm text-slate-500">Issued to</p>
              <h2 className="text-xl font-bold text-slate-800">{certData?.studentId?.name}</h2>
              <Link to={`/member/${certData?.studentId?.memberId}`} className="text-sm text-blue-600 hover:underline">
                View Member Profile ({certData?.studentId?.memberId})
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-slate-500">Course</p>
              <p className="font-semibold text-slate-800">{certData?.courseId?.title}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Certificate ID</p>
              <p className="font-semibold text-slate-800">{certData?.certificateId}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Issue Date</p>
              <p className="font-semibold text-slate-800">{new Date(certData?.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Score Achieved</p>
              <p className="font-semibold text-slate-800">{certData?.score}%</p>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 flex items-center justify-center gap-2 text-slate-400">
            <Award className="h-5 w-5" />
            <span className="text-sm font-semibold">Quick Hindi Learning Academy</span>
          </div>
        </div>
      </div>
    </div>
  );
};
