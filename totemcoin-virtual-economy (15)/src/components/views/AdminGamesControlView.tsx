import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';
import { Sliders, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface AdminGamesControlViewProps {
  currentUser: UserProfile;
}

export const AdminGamesControlView: React.FC<AdminGamesControlViewProps> = ({ currentUser }) => {
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const handleUpdateGameConfig = async (gameId: string, config: any, reason: string) => {
    try {
      const res = await apiFetch(`/api/admin/games/${gameId}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessage({ text: data.message, type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-black text-white uppercase">Game Control Panel</h2>
      {message && (
        <div className={`p-4 rounded-2xl text-xs font-bold border ${message.type === 'success' ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : 'bg-red-950 border-red-500 text-red-300'}`}>
          {message.text}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {['blackjack', 'mines', 'jackpot', 'coinflip', 'crash', 'double'].map((gameId) => (
          <div key={gameId} className="bg-[#0e0524]/90 border border-purple-900/40 rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-black text-white capitalize">{gameId}</h3>
            <button
              onClick={() => alert(`Opening ${gameId} config modal`)}
              className="px-4 py-2 bg-purple-600 rounded-xl text-xs font-bold text-white hover:bg-purple-500"
            >
              Configure {gameId}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
