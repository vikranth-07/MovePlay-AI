import { useState } from 'react';
import { Loader2, LogIn, UserPlus, X } from 'lucide-react';
import { authService } from '../../services/authService';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === 'login') {
        await authService.login(identifier, password);
      } else {
        await authService.register({
          username,
          email,
          password,
          displayName: displayName || username,
        });
      }
      setPassword('');
      onAuthenticated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel relative w-full max-w-md rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-white">
          {mode === 'login' ? 'Sign In to MovePlay AI' : 'Create Account'}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Sync your gameplay statistics and compete on the PostgreSQL leaderboard.
        </p>

        <div className="mt-4 inline-flex w-full rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'login' ? 'bg-purple-500/30 text-white' : 'text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'register' ? 'bg-purple-500/30 text-white' : 'text-slate-400'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === 'login' ? (
            <label className="block text-xs text-slate-300">
              Username or Email
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2.5 text-sm text-white focus:border-purple-400 focus:outline-none"
              />
            </label>
          ) : (
            <>
              <label className="block text-xs text-slate-300">
                Username
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  pattern="[a-zA-Z0-9_-]+"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </label>
              <label className="block text-xs text-slate-300">
                Email
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </label>
              <label className="block text-xs text-slate-300">
                Display Name
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={60}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2 text-sm text-white focus:border-purple-400 focus:outline-none"
                />
              </label>
            </>
          )}

          <label className="block text-xs text-slate-300">
            Password
            <input
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1227] px-3.5 py-2.5 text-sm text-white focus:border-purple-400 focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === 'login' ? (
              <LogIn className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
