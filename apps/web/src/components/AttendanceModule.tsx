import React, { useState, useEffect } from 'react';
import { CalendarDays, CheckCircle2, XCircle, BookOpen, Video, Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Role } from '@xtutiraiseup/shared';

interface AttendanceModuleProps {
  isAdmin?: boolean;
}

export const AttendanceModule: React.FC<AttendanceModuleProps> = ({ isAdmin }) => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [searchName, setSearchName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredData = data.filter(record => {
    let matches = true;
    if (searchName && isAdmin) {
      const studentName = (record.userId?.name || '').toLowerCase();
      if (!studentName.includes(searchName.toLowerCase())) matches = false;
    }
    const recordDateStr = new Date(record.date).toISOString().split('T')[0];
    if (startDate && recordDateStr < startDate) matches = false;
    if (endDate && recordDateStr > endDate) matches = false;
    return matches;
  });

  const handleExportCSV = () => {
    const headers = ['Date', ...(isAdmin ? ['Student'] : []), 'Type', 'Status', 'Duration (min)'];
    const csvRows = [
      headers.join(','),
      ...filteredData.map(record => {
        return [
          new Date(record.date).toLocaleDateString(),
          ...(isAdmin ? [`"${record.userId?.name || 'Unknown'}"`] : []),
          record.type,
          record.status,
          record.durationMinutes || '0'
        ].join(',');
      })
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `attendance_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const handleExportPDF = () => {
    const pdf = new jsPDF();
    pdf.setFontSize(16);
    pdf.text('Attendance Report', 14, 20);
    pdf.setFontSize(10);
    pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 28);
    
    let y = 40;
    const headers = isAdmin ? 'Date | Student | Type | Status | Duration' : 'Date | Type | Status | Duration';
    pdf.text(headers, 14, y);
    y += 10;
    
    filteredData.forEach(record => {
      const dateStr = new Date(record.date).toLocaleDateString();
      const student = isAdmin ? (record.userId?.name || 'Unknown') : '';
      const type = record.type.replace('_', ' ');
      const status = record.status;
      const duration = record.durationMinutes ? `${record.durationMinutes} min` : '-';
      
      const line = isAdmin 
        ? `${dateStr} | ${student} | ${type} | ${status} | ${duration}`
        : `${dateStr} | ${type} | ${status} | ${duration}`;
        
      pdf.text(line, 14, y);
      y += 8;
      if (y > 280) {
        pdf.addPage();
        y = 20;
      }
    });
    
    pdf.save(`attendance_export_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, [isAdmin]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const url = isAdmin 
        ? `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/attendance/admin`
        : `${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/attendance/my`;
        
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch attendance');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'present': return 'bg-emerald-100 text-emerald-700';
      case 'absent': return 'bg-red-100 text-red-700';
      case 'late': return 'bg-amber-100 text-amber-700';
      default: return 'bg-blue-100 text-blue-700';
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400 text-xs">Loading attendance...</div>;
  if (error) return <div className="p-8 text-center text-red-500 text-xs">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-blue-600" />
          Attendance Tracker
        </h2>
        {isAdmin && (
          <div className="flex gap-2">
            <button onClick={handleExportCSV} className="flex items-center gap-1 bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-700">
              <Download className="h-3.5 w-3.5" /> Export Excel
            </button>
            <button onClick={handleExportPDF} className="flex items-center gap-1 bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-700">
              <Download className="h-3.5 w-3.5" /> Export PDF
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-4 mb-2 flex-wrap">
        {isAdmin && (
          <input 
            type="text" 
            placeholder="Search student name..." 
            value={searchName} 
            onChange={(e) => setSearchName(e.target.value)} 
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs w-48"
          />
        )}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">From:</span>
          <input 
            type="date" 
            value={startDate} 
            onChange={(e) => setStartDate(e.target.value)} 
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">To:</span>
          <input 
            type="date" 
            value={endDate} 
            onChange={(e) => setEndDate(e.target.value)} 
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
          />
        </div>
        {(searchName || startDate || endDate) && (
           <button onClick={() => {setSearchName(''); setStartDate(''); setEndDate('');}} className="text-xs text-slate-500 hover:text-slate-800">Clear Filters</button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Present</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{filteredData.filter(d => d.status === 'present').length}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <XCircle className="h-4 w-4 text-red-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Absent</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{filteredData.filter(d => d.status === 'absent').length}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <BookOpen className="h-4 w-4 text-blue-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Lessons</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{filteredData.filter(d => d.type === 'lesson').length}</div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 text-slate-500 mb-2">
            <Video className="h-4 w-4 text-indigo-500" />
            <span className="text-xs font-semibold uppercase tracking-wider">Live Classes</span>
          </div>
          <div className="text-2xl font-bold text-slate-800">{filteredData.filter(d => d.type === 'live_class').length}</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-700 text-sm">
          Recent Records
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="p-3 font-semibold">Date</th>
                {isAdmin && <th className="p-3 font-semibold">Student</th>}
                <th className="p-3 font-semibold">Type</th>
                <th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.slice(0, 50).map((record, i) => (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3 text-slate-700 whitespace-nowrap">
                    {new Date(record.date).toLocaleDateString()}
                  </td>
                  {isAdmin && (
                    <td className="p-3 font-medium text-slate-800">
                      {record.userId?.name || 'Unknown'}
                    </td>
                  )}
                  <td className="p-3">
                    <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md capitalize font-medium text-[10px]">
                      {record.type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-md capitalize font-medium text-[10px] ${getStatusColor(record.status)}`}>
                      {record.status}
                    </span>
                  </td>
                  <td className="p-3 text-slate-500">
                    {record.durationMinutes ? `${record.durationMinutes} min` : '-'}
                  </td>
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="p-8 text-center text-slate-400">
                    No attendance records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
