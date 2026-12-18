import React, { useState, useEffect } from 'react';
import { Users, Search, Download, ShieldAlert, UserCheck, Shield, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui/button';

interface UserData {
  _id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  subscription?: string;
  memberId?: string;
  memberSince?: string;
}

export const AdminMemberManagement: React.FC<{ filterRole?: string }> = ({ filterRole }) => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const userStr = localStorage.getItem('user');
  const userObj = userStr ? JSON.parse(userStr) : null;
  const isSuperadmin = userObj?.role === 'superadmin';

  const handleApprove = async (user: UserData) => {
    try {
      const token = localStorage.getItem('token');
      // Generate a quick random ID for now
      const newMemberId = `HIN-${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/users/${user._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ memberId: newMemberId, status: 'active' })
      });
      if (!res.ok) throw new Error('Failed to approve');
      setUsers(users.map(u => u._id === user._id ? { ...u, memberId: newMemberId, status: 'active' } : u));
    } catch (err) {
      alert('Failed to approve user');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      setIsSaving(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/users/${editingUser._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(editingUser)
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to update');
      }
      setUsers(users.map(u => u._id === editingUser._id ? editingUser : u));
      setEditingUser(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/users`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to fetch users');
        const data = await res.json();
        setUsers(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const handleExport = () => {
    const headers = ['Member ID', 'Name', 'Email', 'Role', 'Status', 'Subscription', 'Joined Date'];
    const csvContent = [
      headers.join(','),
      ...users.map(u => [
        u.memberId || 'N/A',
        `"${u.name}"`,
        u.email,
        u.role,
        u.status,
        u.subscription || 'N/A',
        u.memberSince ? new Date(u.memberSince).toLocaleDateString() : 'N/A'
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const filteredUsers = users.filter(u => {
    if (filterRole && u.role !== filterRole) return false;
    return (
      u.name.toLowerCase().includes(search.toLowerCase()) || 
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.memberId && u.memberId.toLowerCase().includes(search.toLowerCase()))
    );
  });

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  if (error) {
    return (
      <div className="bg-red-50 p-6 rounded-xl border border-red-200 text-red-700 flex flex-col items-center justify-center">
        <ShieldAlert className="h-10 w-10 mb-2 text-red-500" />
        <h3 className="font-bold">Error Loading Users</h3>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col">
      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Users className="h-5 w-5 text-indigo-600" />
            Member Management
          </h2>
          <p className="text-sm text-slate-500 mt-1">Manage platform administrators, tutors, and students.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm w-64 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <Button onClick={handleExport} variant="outline" className="flex items-center gap-2 text-sm">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      <div className="p-0 overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">Member ID</th>
              <th className="px-6 py-4">Name & Email</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Joined</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center py-12"><div className="animate-spin h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full mx-auto"></div></td></tr>
            ) : paginatedUsers.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-slate-500">No users found matching "{search}"</td></tr>
            ) : (
              paginatedUsers.map((u) => (
                <tr key={u._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-6 py-4 font-mono text-xs text-slate-500">{u.memberId || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-800">{u.name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      u.role === 'superadmin' ? 'bg-purple-100 text-purple-700' : 
                      u.role === 'admin' ? 'bg-blue-100 text-blue-700' :
                      u.role === 'tutor' ? 'bg-amber-100 text-amber-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {u.role === 'superadmin' ? <Shield className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                      {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button 
                      onClick={async () => {
                        try {
                          const token = localStorage.getItem('token');
                          const newStatus = u.status === 'active' ? 'inactive' : 'active';
                          const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/users/status`, {
                            method: 'PUT',
                            headers: { 
                              'Content-Type': 'application/json',
                              'Authorization': `Bearer ${token}` 
                            },
                            body: JSON.stringify({ userId: u._id, newStatus })
                          });
                          if (!res.ok) throw new Error('Failed to update status');
                          
                          setUsers(users.map(user => 
                            user._id === u._id ? { ...user, status: newStatus } : user
                          ));
                        } catch (err) {
                          alert('Failed to update user status');
                        }
                      }}
                      className={`px-2 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        u.status === 'active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}
                      title="Click to toggle status"
                    >
                      {u.status.toUpperCase()}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    {u.memberSince ? new Date(u.memberSince).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-xs">
                    <div className="flex gap-2">
                      {(!u.memberId || u.memberId === 'Pending') && (
                        <button 
                          onClick={() => handleApprove(u)}
                          className="text-emerald-600 hover:text-emerald-800 font-semibold"
                          title="Generate ID & Approve"
                        >
                          Approve
                        </button>
                      )}
                      <button 
                        onClick={() => setEditingUser(u)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Edit User"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={async () => {
                          if (!confirm(`Are you sure you want to delete ${u.name}?`)) return;
                          try {
                            const token = localStorage.getItem('token');
                            const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/users/${u._id}`, {
                              method: 'DELETE',
                              headers: { 'Authorization': `Bearer ${token}` }
                            });
                            if (!res.ok) throw new Error('Failed to delete user');
                            setUsers(users.filter(user => user._id !== u._id));
                          } catch (err) {
                            alert('Failed to delete user');
                          }
                        }}
                        className="text-red-600 hover:text-red-800"
                        title="Delete User"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && filteredUsers.length > 0 && (
        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 rounded-b-xl">
          <div className="text-xs text-slate-500">
            Showing {(page - 1) * itemsPerPage + 1} to {Math.min(page * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} entries
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => setPage(p => Math.max(1, p - 1))} 
              disabled={page === 1}
              variant="outline" className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
              disabled={page === totalPages}
              variant="outline" className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800">Edit User Details</h3>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-4 space-y-4 text-left">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                <input type="text" required value={editingUser.name} onChange={e => setEditingUser({...editingUser, name: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
                <input type="email" required value={editingUser.email} onChange={e => setEditingUser({...editingUser, email: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                  <select disabled={!isSuperadmin} value={editingUser.role} onChange={e => setEditingUser({...editingUser, role: e.target.value})} className={`w-full border border-slate-200 rounded-lg px-3 py-2 text-sm ${!isSuperadmin ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'}`}>
                    <option value="student">Student</option>
                    <option value="tutor">Tutor</option>
                    <option value="admin">Admin</option>
                    <option value="superadmin">Superadmin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                  <select value={editingUser.status} onChange={e => setEditingUser({...editingUser, status: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Member ID</label>
                  <input type="text" value={editingUser.memberId || ''} onChange={e => setEditingUser({...editingUser, memberId: e.target.value})} placeholder="e.g. HIN-1001" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subscription</label>
                  <select disabled={!isSuperadmin} value={editingUser.subscription || ''} onChange={e => setEditingUser({...editingUser, subscription: e.target.value})} className={`w-full border border-slate-200 rounded-lg px-3 py-2 text-sm ${!isSuperadmin ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'bg-white'}`}>
                    <option value="">None</option>
                    <option value="Free">Free</option>
                    <option value="Quick Start">Quick Start</option>
                    <option value="Kids Hindi">Kids Hindi</option>
                    <option value="Speak & Practice">Speak & Practice</option>
                    <option value="Personal Guidance">Personal Guidance</option>
                    <option value="Basic">Basic (legacy)</option>
                    <option value="Premium">Premium (legacy)</option>
                    <option value="Enterprise">Enterprise (legacy)</option>
                  </select>
                </div>
              </div>
              <div className="pt-4 flex gap-2 justify-end">
                <Button type="button" onClick={() => setEditingUser(null)} variant="outline">Cancel</Button>
                <Button type="submit" disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
