import React, { useState, useEffect } from 'react';
import { UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { Link2, Unlink, CheckCircle2, AlertCircle, Shield, ExternalLink } from 'lucide-react';

interface ProfileViewProps {
  currentUser: UserProfile;
  baseRate: number;
  onRefreshUser?: () => void;
}

const DiscordIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
);

export const ProfileView: React.FC<ProfileViewProps> = ({ currentUser, baseRate, onRefreshUser }) => {
  const [manualDiscordInput, setManualDiscordInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [copiedRedirectUri, setCopiedRedirectUri] = useState(false);

  const currentRedirectUri = `${window.location.origin}/auth/discord/callback`;

  const balance = Number(currentUser?.tc_balance) || 0;
  const rate = Number(baseRate) || 100;
  const estimatedDonutCash = Math.round((balance / rate) * 1000000);
  const totalDeposited = Number(currentUser?.total_deposited) || 0;
  const totalWithdrawn = Number(currentUser?.total_withdrawn) || 0;
  const totalWon = Number(currentUser?.total_won) || 0;
  const totalLost = Number(currentUser?.total_lost) || 0;
  const gamesPlayed = Number(currentUser?.games_played) || 0;

  // OAuth Listener
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data?.provider === 'discord') {
        setMessage({ text: 'Discord account connected via OAuth!', type: 'success' });
        if (onRefreshUser) onRefreshUser();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onRefreshUser]);

  const handleDiscordOAuthConnect = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await apiFetch(`/api/auth/discord/url?origin=${encodeURIComponent(window.location.origin)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch Discord OAuth URL');

      const authWindow = window.open(
        data.url,
        'discord_oauth_popup',
        'width=600,height=750,scrollbars=yes,resizable=yes'
      );

      if (!authWindow) {
        setMessage({ text: 'Popup blocked! Please allow popups for this site to connect Discord.', type: 'error' });
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Error launching Discord OAuth', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleManualDiscordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualDiscordInput.trim()) return;

    setLoading(true);
    setMessage(null);
    try {
      const res = await apiFetch('/api/user/discord/link', {
        method: 'POST',
        body: JSON.stringify({ discord_username: manualDiscordInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to link Discord username');

      setMessage({ text: data.message || 'Discord linked successfully!', type: 'success' });
      setManualDiscordInput('');
      if (onRefreshUser) onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to link Discord', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const [showDisconnectConfirm, setShowDisconnectConfirm] = useState(false);

  const handleDiscordUnlink = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await apiFetch('/api/user/discord/unlink', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to unlink Discord');

      setMessage({ text: 'Discord account disconnected successfully.', type: 'success' });
      setShowDisconnectConfirm(false);
      if (onRefreshUser) onRefreshUser();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to disconnect Discord', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Profile Summary */}
      <div className="bg-[#12042d]/80 border border-purple-500/30 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 border-2 border-purple-400/50 flex items-center justify-center text-xl font-extrabold text-white shadow-[0_0_20px_rgba(168,85,247,0.5)]">
            {(currentUser?.username || 'User').substring(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">{currentUser?.username || 'User'}</h1>
              <span className="px-2.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono text-[10px] uppercase font-bold">
                {currentUser?.role || 'user'}
              </span>
            </div>
            <p className="text-xs text-purple-200/70 font-mono mt-0.5">
              DonutSMP IGN: <strong className="text-white">{currentUser?.minecraft_username || 'Unknown'}</strong> | {currentUser?.email || ''}
            </p>
          </div>
        </div>

        <div className="bg-black/40 border border-purple-500/30 rounded-xl p-4 text-right">
          <div className="text-[10px] uppercase tracking-widest text-purple-300/70 font-semibold">Net TC Portfolio</div>
          <div className="text-2xl font-mono text-purple-300 font-extrabold">{balance.toFixed(2)} TC</div>
          <div className="text-xs font-mono text-amber-400">~{estimatedDonutCash.toLocaleString()} Donut Cash</div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#12042d]/80 border border-purple-500/30 rounded-2xl p-5">
          <span className="text-[10px] uppercase tracking-widest text-purple-300/70 block mb-1 font-semibold">Total Deposited</span>
          <span className="text-xl font-mono text-green-400 font-bold">{totalDeposited.toLocaleString()} Donut</span>
        </div>
        <div className="bg-[#12042d]/80 border border-purple-500/30 rounded-2xl p-5">
          <span className="text-[10px] uppercase tracking-widest text-purple-300/70 block mb-1 font-semibold">Total Withdrawn</span>
          <span className="text-xl font-mono text-amber-400 font-bold">{totalWithdrawn.toFixed(2)} TC</span>
        </div>
        <div className="bg-[#12042d]/80 border border-purple-500/30 rounded-2xl p-5">
          <span className="text-[10px] uppercase tracking-widest text-purple-300/70 block mb-1 font-semibold">Total Game Profit</span>
          <span className="text-xl font-mono text-purple-300 font-bold">+{(totalWon - totalLost).toFixed(2)} TC</span>
        </div>
        <div className="bg-[#12042d]/80 border border-purple-500/30 rounded-2xl p-5">
          <span className="text-[10px] uppercase tracking-widest text-purple-300/70 block mb-1 font-semibold">Games Played</span>
          <span className="text-xl font-mono text-white font-bold">{gamesPlayed}</span>
        </div>
      </div>

      {/* Discord Integration Card */}
      <div className="bg-[#120738]/90 border-2 border-[#5865F2]/40 rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_0_40px_rgba(88,101,242,0.15)] relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <DiscordIcon className="w-48 h-48 text-[#5865F2]" />
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#5865F2]/20 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-[#5865F2]/20 border border-[#5865F2]/50 rounded-2xl text-[#5865F2]">
              <DiscordIcon className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2">
                Discord Account Integration
              </h2>
              <p className="text-xs text-purple-200/70">
                Connect your Discord profile for verified badges, rain drops, deposit notifications, and community sync.
              </p>
            </div>
          </div>

          {currentUser.discord_account && (
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-mono font-bold flex items-center gap-1.5 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              VERIFIED & CONNECTED
            </span>
          )}
        </div>

        {message && (
          <div
            className={`p-4 rounded-2xl text-xs font-mono flex items-center gap-2 ${
              message.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-red-500/20 text-red-300 border border-red-500/40'
            }`}
          >
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        {currentUser.discord_account ? (
          /* Connected State */
          <div className="bg-[#180b45] border border-[#5865F2]/40 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {currentUser.discord_account.avatar ? (
                <img
                  src={currentUser.discord_account.avatar}
                  alt="Discord Avatar"
                  className="w-14 h-14 rounded-full border-2 border-[#5865F2]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#5865F2] flex items-center justify-center text-white font-bold text-xl">
                  <DiscordIcon className="w-8 h-8" />
                </div>
              )}
              <div>
                <div className="text-base font-black text-white font-mono flex items-center gap-2">
                  @{currentUser.discord_account.username}
                  {currentUser.discord_account.discriminator && (
                    <span className="text-purple-300/60 text-xs">#{currentUser.discord_account.discriminator}</span>
                  )}
                </div>
                {currentUser.discord_account.global_name && (
                  <div className="text-xs text-purple-300 font-semibold">{currentUser.discord_account.global_name}</div>
                )}
                <div className="text-[10px] text-purple-300/50 font-mono mt-0.5">
                  Connected on: {new Date(currentUser.discord_account.linked_at).toLocaleDateString()}
                </div>
              </div>
            </div>

            {!showDisconnectConfirm ? (
              <button
                type="button"
                onClick={() => setShowDisconnectConfirm(true)}
                disabled={loading}
                className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 rounded-xl text-xs font-bold font-mono transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Unlink className="w-4 h-4" />
                Disconnect Discord
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-red-950/60 border border-red-500/50 p-2 rounded-xl">
                <span className="text-[11px] font-mono text-red-200 font-bold px-2">Confirm?</span>
                <button
                  type="button"
                  onClick={handleDiscordUnlink}
                  disabled={loading}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase rounded-lg transition-all cursor-pointer disabled:opacity-50 shadow-md"
                >
                  {loading ? 'Unlinking...' : 'YES, DISCONNECT'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDisconnectConfirm(false)}
                  className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-purple-200 font-bold text-xs rounded-lg transition-all cursor-pointer"
                >
                  CANCEL
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Not Connected State */
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Option 1: Discord OAuth Popup */}
              <div className="bg-[#180b45]/80 border border-[#5865F2]/40 rounded-2xl p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-mono font-bold text-[#5865F2] tracking-wider block">
                    METHOD 1: OFFICIAL DISCORD OAUTH
                  </span>
                  <h3 className="text-sm font-bold text-white">OAuth Popup Authorization</h3>
                  <p className="text-xs text-purple-200/70">
                    Authorize TotemCoin securely via Discord login popup window.
                  </p>

                  <div className="bg-black/60 border border-[#5865F2]/30 rounded-xl p-2.5 space-y-1">
                    <span className="text-[10px] font-mono text-purple-300 font-bold block">
                      Required Redirect URI for Discord Portal:
                    </span>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-amber-300 bg-purple-950/60 p-1.5 rounded-lg border border-purple-500/20 break-all">
                      <span className="truncate">{currentRedirectUri}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(currentRedirectUri);
                          setCopiedRedirectUri(true);
                          setTimeout(() => setCopiedRedirectUri(false), 2000);
                        }}
                        className="px-2 py-1 bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold text-[10px] rounded uppercase shrink-0 transition-all cursor-pointer"
                      >
                        {copiedRedirectUri ? 'COPIED!' : 'COPY'}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDiscordOAuthConnect}
                  disabled={loading}
                  className="w-full py-3.5 bg-[#5865F2] hover:bg-[#4752C4] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-[0_0_20px_rgba(88,101,242,0.4)] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                >
                  <DiscordIcon className="w-5 h-5" />
                  {loading ? 'Opening OAuth Window...' : 'CONNECT WITH DISCORD'}
                </button>
              </div>

              {/* Option 2: Manual Username Entry */}
              <div className="bg-[#180b45]/80 border border-purple-500/30 rounded-2xl p-5 space-y-3">
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-mono font-bold text-purple-400 tracking-wider block">
                    METHOD 2: MANUAL DISCORD USERNAME
                  </span>
                  <h3 className="text-sm font-bold text-white">Enter Discord Tag / Handle</h3>
                  <p className="text-xs text-purple-200/70">
                    Enter your Discord handle (e.g. <code className="text-amber-300">@llaserboom1</code>) to link immediately.
                  </p>
                </div>

                <form onSubmit={handleManualDiscordSubmit} className="space-y-2">
                  <input
                    type="text"
                    value={manualDiscordInput}
                    onChange={(e) => setManualDiscordInput(e.target.value)}
                    placeholder="e.g. @username or Username#1234"
                    className="w-full bg-black/60 border border-purple-500/40 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-purple-300/40 focus:outline-none focus:border-[#5865F2] font-mono"
                  />
                  <button
                    type="submit"
                    disabled={loading || !manualDiscordInput.trim()}
                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase rounded-xl transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Link2 className="w-4 h-4" />
                    LINK DISCORD HANDLE
                  </button>
                </form>
              </div>
            </div>

            <div className="p-4 bg-purple-950/40 border border-purple-500/20 rounded-2xl flex items-center gap-3 text-xs text-purple-200/70 font-mono">
              <Shield className="w-5 h-5 text-purple-400 shrink-0" />
              <span>Your Discord connection is used exclusively to verify community identity, award exclusive role perks, and receive deposit notifications.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
