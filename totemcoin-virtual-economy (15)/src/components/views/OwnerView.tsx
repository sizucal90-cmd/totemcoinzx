import React, { useState, useEffect } from 'react';
import { UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { Crown, Shield, UserCheck, Key, ShieldAlert, Sparkles, CheckCircle2, AlertCircle, Users, Activity, Settings, RefreshCw, Coins, Mail, UserPlus } from 'lucide-react';

interface OwnerViewProps {
  currentUser: UserProfile;
}

export const OwnerView: React.FC<OwnerViewProps> = ({ currentUser }) => {
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [role, setRole] = useState<'user' | 'moderator' | 'admin' | 'owner'>('admin');
  const [grantEmailInput, setGrantEmailInput] = useState('');
  const [grantRole, setGrantRole] = useState<'admin' | 'moderator' | 'owner' | 'user'>('admin');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchUsers = async () => {
    try {
      const res = await apiFetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsersList(data.users || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleGrantAdminByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmailInput.trim()) {
      setMessage({ text: 'Please enter a user email, username, or Minecraft IGN', type: 'error' });
      return;
    }
    setMessage(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/owner/grant-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email_or_identifier: grantEmailInput.trim(),
          role: grantRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      setGrantEmailInput('');
      fetchUsers();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRole = async (targetUserId: string, newRole: 'user' | 'moderator' | 'admin' | 'owner') => {
    setMessage(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/owner/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_user_id: targetUserId,
          role: newRole,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
      fetchUsers();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleFormAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      setMessage({ text: 'Please select a user', type: 'error' });
      return;
    }
    handleAssignRole(selectedUser, role);
  };

  const staffMembers = usersList.filter(u => u.role !== 'user');

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Executive Banner */}
      <div className="bg-gradient-to-r from-amber-950/90 via-[#221003]/90 to-purple-950/90 border border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(245,158,11,0.2)] flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-amber-500/20 border border-amber-500/40 rounded-full text-amber-300 text-[10px] font-mono font-bold tracking-widest uppercase">
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            EXECUTIVE OWNER CONTROL ROOM
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight uppercase flex items-center gap-2">
            Platform Owner Operations
          </h1>
          <p className="text-xs text-amber-200/70 max-w-xl">
            Granular privilege elevation, staff role hierarchy management, and DonutSMP owner authority tools.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={fetchUsers}
            className="px-4 py-2.5 bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/30 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span>Refresh Staff List</span>
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold border flex items-center gap-2.5 shadow-lg ${
            message.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
              : 'bg-red-950/80 border-red-500/50 text-red-300'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* System Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'TOTAL USERS', value: usersList.length.toString(), icon: <Users className="w-4 h-4 text-purple-400" /> },
          { label: 'TOTAL BALANCE', value: '...', icon: <Coins className="w-4 h-4 text-amber-400" /> },
          { label: 'SERVER STATUS', value: 'ONLINE', icon: <Activity className="w-4 h-4 text-emerald-400" /> },
          { label: 'AUDIT LOGS', value: '42', icon: <Settings className="w-4 h-4 text-cyan-400" /> },
        ].map((stat, i) => (
          <div key={i} className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-4 flex items-center justify-between shadow-lg">
            <div className="space-y-0.5">
              <div className="text-[9px] font-black text-purple-300/60 uppercase tracking-wider">{stat.label}</div>
              <div className="text-lg font-black text-white">{stat.value}</div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-purple-950/60 flex items-center justify-center border border-purple-800/30">
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Grid Layout: Active Staff Cards + Assign Role Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Staff Directory */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                ACTIVE STAFF & MODERATION TEAM ({staffMembers.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {staffMembers.map((member) => (
                <div
                  key={member.id}
                  className="bg-[#140833] border border-purple-900/40 rounded-xl p-4 space-y-3 hover:border-amber-500/40 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                        {member.role === 'owner' && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                        {member.role === 'admin' && <ShieldAlert className="w-3.5 h-3.5 text-red-400" />}
                        {member.role === 'moderator' && <UserCheck className="w-3.5 h-3.5 text-blue-400" />}
                        <span>{member.username}</span>
                      </div>
                      <div className="text-[10px] text-purple-300/60 font-mono">IGN: {member.minecraft_username}</div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded text-[9px] font-mono font-black uppercase ${
                        member.role === 'owner'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : member.role === 'admin'
                          ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                          : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                      }`}
                    >
                      {member.role}
                    </span>
                  </div>

                  {/* Quick Role Change Buttons */}
                  <div className="flex items-center gap-1.5 pt-2 border-t border-purple-900/30 text-[10px] font-mono">
                    <span className="text-purple-400/60 mr-1">Change:</span>
                    {(['user', 'moderator', 'admin', 'owner'] as const).map((r) => (
                      <button
                        key={r}
                        disabled={loading || member.id === currentUser.id}
                        onClick={() => handleAssignRole(member.id, r)}
                        className={`px-2 py-0.5 rounded transition-all ${
                          member.role === r
                            ? 'bg-white/20 text-white font-bold'
                            : 'bg-white/5 hover:bg-white/10 text-purple-300/70'
                        }`}
                      >
                        {r.slice(0, 3).toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Role Assignment Form & Direct Grant Tool */}
        <div className="space-y-6">
          {/* Grant Admin Access by Email */}
          <div className="bg-gradient-to-b from-[#190938] to-[#0e0524] border border-amber-500/50 rounded-2xl p-6 space-y-4 shadow-[0_0_25px_rgba(245,158,11,0.15)] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
              <UserPlus className="w-24 h-24 text-amber-400" />
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/20 border border-amber-500/40 rounded-full text-amber-300 text-[9px] font-mono font-bold tracking-widest uppercase">
                <ShieldAlert className="w-3 h-3 text-amber-400" />
                INSTANT ELEVATION
              </div>
              <h2 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Mail className="w-4 h-4 text-amber-400" />
                GRANT ADMIN BY EMAIL
              </h2>
              <p className="text-[11px] text-purple-200/70">
                Enter the email address (or Username / Minecraft IGN) a user logged in with to instantly grant them Admin Panel access.
              </p>
            </div>

            <form onSubmit={handleGrantAdminByEmail} className="space-y-3 pt-1">
              <div>
                <label className="text-[10px] uppercase font-mono font-bold text-amber-300/90 block mb-1">
                  User Email / Username / Minecraft IGN
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-purple-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={grantEmailInput}
                    onChange={(e) => setGrantEmailInput(e.target.value)}
                    placeholder="e.g. admin@example.com or AvgeekChicken"
                    className="w-full bg-black/80 border border-purple-500/30 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-mono text-white placeholder-purple-400/40 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/40 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-mono font-bold text-amber-300/90 block mb-1">
                  Target Privilege Level
                </label>
                <select
                  value={grantRole}
                  onChange={(e) => setGrantRole(e.target.value as any)}
                  className="w-full bg-black/80 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/40"
                >
                  <option value="admin">ADMINISTRATOR (Full Admin Access)</option>
                  <option value="moderator">MODERATOR (Chat & Forum Staff)</option>
                  <option value="owner">OWNER (Full Sovereign Control)</option>
                  <option value="user">USER (Standard Player)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-amber-500 via-amber-600 to-purple-600 hover:from-amber-400 hover:to-purple-500 font-black text-xs uppercase text-white rounded-xl tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4 text-amber-200" />
                <span>GRANT ADMIN PANEL ACCESS</span>
              </button>
            </form>
          </div>

          <div className="bg-[#0e0524]/90 border border-amber-500/30 rounded-2xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Key className="w-4 h-4 text-amber-400" />
              ELEVATE USER PERMISSIONS
            </h2>

            <form onSubmit={handleFormAssign} className="space-y-4">
              <div>
                <label className="text-xs uppercase font-mono text-amber-300/80 block mb-1">Target Account</label>
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="w-full bg-black/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white outline-none focus:border-amber-500"
                >
                  <option value="">-- Choose Registered User --</option>
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username} ({u.email}) - {u.role.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs uppercase font-mono text-amber-300/80 block mb-1">Assign Role Privilege</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full bg-black/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white outline-none focus:border-amber-500"
                >
                  <option value="user">USER (Standard Player)</option>
                  <option value="moderator">MODERATOR (Chat & Forum Staff)</option>
                  <option value="admin">ADMINISTRATOR (Full Admin Access)</option>
                  <option value="owner">OWNER (Full Sovereign Control)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 font-black text-xs uppercase text-white rounded-xl tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-all"
              >
                APPLY ROLE ASSIGNMENT
              </button>
            </form>
          </div>

          {/* System Authority Status */}
          <div className="bg-[#0e0524]/90 border border-purple-900/40 rounded-2xl p-6 space-y-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              Owner Sovereign Status
            </h3>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between p-2 bg-white/5 rounded-lg text-purple-200">
                <span>Database Engine:</span>
                <span className="text-emerald-400 font-bold">ONLINE (File JSON)</span>
              </div>
              <div className="flex justify-between p-2 bg-white/5 rounded-lg text-purple-200">
                <span>Owner Master Account:</span>
                <span className="text-amber-300 font-bold">Llaserboom1</span>
              </div>
              <div className="flex justify-between p-2 bg-white/5 rounded-lg text-purple-200">
                <span>In-Game Deposit Command:</span>
                <span className="text-purple-300 font-bold">/pay Llaserboom1</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
