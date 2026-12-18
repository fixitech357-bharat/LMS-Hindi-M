import React, { useState, useEffect } from 'react';
import { securityAudit, type SecurityEvent } from '../../lib/SecurityAuditService';
import { AlertTriangle, Shield, Trash2, Search } from 'lucide-react';
import { Button } from '../ui/button';

export const SecurityLogs: React.FC = () => {
  const [logs, setLogs] = useState<SecurityEvent[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Load logs on mount
    setLogs(securityAudit.getRecentEvents());
    
    // Auto-refresh every 5 seconds
    const interval = setInterval(() => {
      setLogs(securityAudit.getRecentEvents());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear all security logs?')) {
      securityAudit.clearEvents();
      setLogs([]);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.userName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    log.eventType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="bg-red-50 border border-red-200 rounded-xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-red-800 font-bold flex items-center gap-2">
            <Shield className="h-5 w-5" /> Security & Audit Dashboard
          </h2>
          <p className="text-red-600 text-xs mt-1">Monitor screenshot, screen recording, and unauthorized sharing attempts.</p>
        </div>
        <Button onClick={handleClear} variant="outline" className="text-red-600 border-red-200 bg-white hover:bg-red-50 flex items-center gap-2 h-9 text-xs">
          <Trash2 className="h-4 w-4" /> Clear Logs
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 text-sm">Recent Security Events</h3>
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search user or event..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg outline-none focus:border-blue-500 w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold border-b border-slate-200">Timestamp</th>
                <th className="px-4 py-3 font-semibold border-b border-slate-200">User</th>
                <th className="px-4 py-3 font-semibold border-b border-slate-200">Event Type</th>
                <th className="px-4 py-3 font-semibold border-b border-slate-200">Repeats</th>
                <th className="px-4 py-3 font-semibold border-b border-slate-200">URL / Path</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No security events found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {log.userName}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-red-100 text-red-700 font-semibold text-[10px]">
                        <AlertTriangle className="h-3 w-3" />
                        {log.eventType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {log.attemptCount > 1 ? (
                        <span className="font-bold text-orange-600">{log.attemptCount}x</span>
                      ) : (
                        '1x'
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 truncate max-w-[200px]" title={log.url}>
                      {log.url}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
