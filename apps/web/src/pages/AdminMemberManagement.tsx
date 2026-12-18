import React, { useState, useEffect } from 'react';
import { Shield, Search, Download, Trash2, Ban, Eye } from 'lucide-react';

export const AdminMemberManagement = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchStats();
    fetchMembers();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/v1/users/stats`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/v1/users`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setMembers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredMembers = members.filter(m => 
    (m.memberId && m.memberId.toLowerCase().includes(searchTerm.toLowerCase())) ||
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Member Management</h2>
          <p className="text-gray-500 dark:text-gray-400">View and manage all registered platform members.</p>
        </div>
        <div className="flex space-x-3">
          <button className="flex items-center space-x-2 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-lg font-medium hover:bg-indigo-100 transition-colors">
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="p-6 bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-0 shadow-lg shadow-indigo-500/20 rounded-xl">
          <h3 className="text-lg font-medium opacity-90">Total Members</h3>
          <p className="text-3xl font-bold mt-2">{stats?.totalUsers || 0}</p>
        </div>
        <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 dark:bg-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Premium Members</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            {members.filter(m => m.subscription && m.subscription !== 'Free').length}
          </p>
        </div>
        <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 dark:bg-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Students</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{stats?.students || 0}</p>
        </div>
        <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 dark:bg-gray-800">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Blocked Accounts</h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
            {members.filter(m => m.status === 'blocked').length}
          </p>
        </div>
      </div>

      <div className="overflow-hidden bg-white rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 dark:bg-gray-800">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-900/50">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by ID, name, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="px-6 py-4 font-medium text-gray-500 dark:text-gray-400">Member Info</th>
                <th className="px-6 py-4 font-medium text-gray-500 dark:text-gray-400">Member ID</th>
                <th className="px-6 py-4 font-medium text-gray-500 dark:text-gray-400">Role</th>
                <th className="px-6 py-4 font-medium text-gray-500 dark:text-gray-400">Subscription</th>
                <th className="px-6 py-4 font-medium text-gray-500 dark:text-gray-400">Join Date</th>
                <th className="px-6 py-4 font-medium text-gray-500 dark:text-gray-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredMembers.map(member => (
                <tr key={member._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      {member.avatar ? (
                        <img src={member.avatar} alt="" className="w-10 h-10 rounded-full" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-medium">
                          {member.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">{member.name}</div>
                        <div className="text-sm text-gray-500">{member.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-gray-700 dark:text-gray-300">
                      {member.memberId || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 capitalize text-gray-700 dark:text-gray-300">{member.role}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      member.subscription === 'Platinum' ? 'bg-slate-900 text-slate-100 dark:bg-slate-100 dark:text-slate-900' :
                      member.subscription === 'Gold' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      member.subscription === 'Silver' ? 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-300' :
                      'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400'
                    }`}>
                      {member.subscription}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                    {member.memberSince ? new Date(member.memberSince).toLocaleDateString() : 'Legacy'}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button className="p-2 text-gray-400 hover:text-indigo-600 transition-colors">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-gray-400 hover:text-amber-600 transition-colors">
                      <Ban className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
