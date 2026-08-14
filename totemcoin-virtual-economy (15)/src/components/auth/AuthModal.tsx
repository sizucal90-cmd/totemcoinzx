import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { apiFetch } from '../../lib/apiClient';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onAuthSuccess: (user: UserProfile, token: string) => void;
}


export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  onAuthSuccess,
}) => {
  if (!isOpen) return null;

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Register Fields
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMinecraft, setRegMinecraft] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Login Fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');


  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username_or_email: loginIdentifier.trim(),
          password: loginPassword
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');

      localStorage.setItem('totem_token', data.token);
      localStorage.setItem('totem_current_user', JSON.stringify(data.user));

      onAuthSuccess(data.user, data.token);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: regUsername.trim(),
          email: regEmail.trim(),
          minecraft_username: regMinecraft.trim(),
          password: regPassword,
          confirm_password: regConfirmPassword
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      localStorage.setItem('totem_token', data.token);
      localStorage.setItem('totem_current_user', JSON.stringify(data.user));

      onAuthSuccess(data.user, data.token);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-[#12042d] border border-purple-500/40 rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-[0_0_40px_rgba(168,85,247,0.3)] relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/50 hover:text-white font-bold text-lg"
        >
          ✕
        </button>

        <div className="mb-6 text-center">
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            {mode === 'login' ? 'Login to TotemCoin' : 'Create Your TotemCoin Account'}
          </h2>
          <p className="text-xs text-purple-200/60 mt-1">
            {mode === 'login'
              ? 'Access your virtual DonutSMP economy portfolio'
              : 'Join the DonutSMP virtual currency platform'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/40 rounded-xl text-xs font-semibold text-red-200">
            ⚠️ {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="Enter username or email"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-mono text-white outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-mono text-white outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'LOGIN'}
            </button>

            <div className="pt-2 text-center text-xs text-purple-200/60">
              Need an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className="text-purple-300 font-bold hover:underline"
              >
                CREATE ACCOUNT
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            <div>
              <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
                Username
              </label>
              <input
                type="text"
                required
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="Choose username"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
                Email
              </label>
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
                Minecraft Username
              </label>
              <input
                type="text"
                required
                value={regMinecraft}
                onChange={(e) => setRegMinecraft(e.target.value)}
                placeholder="Your DonutSMP IGN"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
                Password
              </label>
              <input
                type="password"
                required
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-purple-300 opacity-70 block mb-1 font-semibold">
                Confirm Password
              </label>
              <input
                type="password"
                required
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] transition-all disabled:opacity-50 mt-2"
            >
              {loading ? 'Creating Account...' : 'CREATE ACCOUNT'}
            </button>

            <div className="pt-2 text-center text-xs text-purple-200/60">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="text-purple-300 font-bold hover:underline"
              >
                LOGIN
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
