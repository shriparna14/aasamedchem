import React, { useState, useEffect } from 'react';
import { dashboardService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Users as UsersIcon, Mail, ShieldAlert, Loader } from 'lucide-react';

export default function Users() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await dashboardService.getUsers();
        setUsers(data.users);
      } catch (error) {
        console.error('Error fetching users list:', error);
        showToast('Error loading registered users', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [showToast]);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-rose-50 border-rose-200 text-rose-700';
      case 'SELLER':
        return 'bg-amber-50 border-amber-200 text-amber-700';
      case 'BUYER':
        return 'bg-emerald-50 border-emerald-200 text-emerald-700';
      default:
        return 'bg-slate-50 border-slate-200 text-slate-700';
    }
  };

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 font-sans">User Management</h1>
        <p className="text-slate-500 text-xs mt-1">
          Review accounts registered on AasaMedChem system and verify authorized user roles.
        </p>
      </div>

      {/* Users table list */}
      {loading ? (
        <div className="h-[40vh] flex items-center justify-center">
          <Loader className="animate-spin text-primary-500 h-8 w-8" />
        </div>
      ) : users.length === 0 ? (
        <div className="h-[30vh] border border-slate-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-slate-400 gap-2 bg-white shadow-sm">
          <UsersIcon size={28} className="text-slate-400" />
          <p className="text-sm font-medium">No registered users found.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-6 py-4">User ID</th>
                  <th className="px-6 py-4">Username</th>
                  <th className="px-6 py-4">Email Address</th>
                  <th className="px-6 py-4">Assigned Role</th>
                  <th className="px-6 py-4">Registration Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-slate-500 font-mono">#{u.id}</td>
                    <td className="px-6 py-4 text-slate-900 font-bold">{u.username}</td>
                    <td className="px-6 py-4 text-slate-600 flex items-center gap-1.5 mt-0.5">
                      <Mail size={12} className="text-slate-500" />
                      {u.email}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block text-[9px] font-extrabold px-2.5 py-0.5 rounded-full border ${getRoleBadge(u.role)}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(u.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
