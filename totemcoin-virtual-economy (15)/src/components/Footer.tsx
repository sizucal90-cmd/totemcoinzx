import React from 'react';

interface FooterProps {
  sfxEnabled: boolean;
  setSfxEnabled: (val: boolean) => void;
  musicEnabled: boolean;
  setMusicEnabled: (val: boolean) => void;
}

export const Footer: React.FC<FooterProps> = ({
  sfxEnabled,
  setSfxEnabled,
  musicEnabled,
  setMusicEnabled,
}) => {
  return (
    <footer className="h-10 bg-black/40 border-t border-white/5 flex items-center justify-between px-4 sm:px-8 text-[10px] uppercase tracking-widest text-purple-200/40 z-10 shrink-0">
      <div className="flex gap-4 sm:gap-6 items-center">
        <span>© 2026 TotemCoin Virtual Economy</span>
        <span className="hidden sm:inline-block border-l border-white/10 pl-4">Server ID: DNT-SMP-294</span>
      </div>
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-ping"></span>
          <span>Online: 1,429 users</span>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setSfxEnabled(!sfxEnabled)} 
            className="hover:text-purple-300 transition-colors"
          >
            SFX: {sfxEnabled ? 'ON' : 'OFF'}
          </button>
          <button 
            onClick={() => setMusicEnabled(!musicEnabled)} 
            className="hover:text-purple-300 transition-colors"
          >
            Music: {musicEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </footer>
  );
};
