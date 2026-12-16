import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Mail, Phone, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../api/client';

type AuthMode = 'login' | 'register' | 'forgot';

export const AuthPage: React.FC<{ initialMode?: AuthMode }> = ({ initialMode = 'login' }) => {
  const { login, register, showToast } = useStore();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devResetHint, setDevResetHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const loggedIn = await login(email, password);
        navigate(loggedIn.role === 'admin' ? '/admin' : '/');
      } else if (mode === 'register') {
        await register({ name, email, phone, password });
        navigate('/');
      } else if (mode === 'forgot') {
        if (!resetToken) {
          const res = await apiFetch<{ message: string; devResetToken?: string }>(
            '/api/auth/forgot-password',
            {
              method: 'POST',
              body: JSON.stringify({ email }),
            }
          );
          if (res.devResetToken) {
            setDevResetHint(res.devResetToken);
            setResetToken(res.devResetToken);
          }
          showToast(res.message, 'info');
        } else {
          await apiFetch('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ token: resetToken, newPassword }),
          });
          showToast('Password updated! Please sign in.');
          setMode('login');
          setResetToken('');
          setDevResetHint('');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="font-editorial text-3xl font-bold bg-gradient-to-r from-[#5546FF] via-[#8B5CF6] to-[#FF647C] bg-clip-text text-transparent">
              KORA
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
          </Link>
          <p className="text-xs text-neutral-500 dark:text-slate-400 mt-1">
            Sign in to sync your theme, orders, wishlist &amp; bag
          </p>
        </div>

        <div className="bg-white dark:bg-[#1E2740] border border-[#E7E2FA] dark:border-[#2A3556] rounded-3xl p-7 shadow-xl shadow-[#5546FF]/10 space-y-5">
          <div className="flex border-b border-[#EFEBFD] dark:border-[#2A3556] pb-3 gap-5 text-sm font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={
                mode === 'login'
                  ? 'text-[#5546FF] dark:text-indigo-300 border-b-2 border-[#5546FF] pb-1'
                  : 'text-neutral-400'
              }
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={
                mode === 'register'
                  ? 'text-[#5546FF] dark:text-indigo-300 border-b-2 border-[#5546FF] pb-1'
                  : 'text-neutral-400'
              }
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setError('');
              }}
              className={
                mode === 'forgot'
                  ? 'text-[#5546FF] dark:text-indigo-300 border-b-2 border-[#5546FF] pb-1'
                  : 'text-neutral-400'
              }
            >
              Reset Password
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-[#8B5CF6] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Arjun Sharma"
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl pl-10 pr-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Mobile Number (10 digits)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#8B5CF6] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl pl-10 pr-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8B5CF6] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.in"
                  className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl pl-10 pr-3 py-2.5 text-sm"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8B5CF6] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full border border-[#E2DDF8] dark:border-[#2A3556] bg-[#F7F5FF] dark:bg-[#171E33] rounded-xl pl-10 pr-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}

            {mode === 'forgot' && devResetHint && (
              <div className="space-y-3 bg-[#5546FF]/10 border border-[#5546FF]/25 rounded-2xl p-3.5 text-xs">
                <div className="font-semibold text-[#5546FF] dark:text-indigo-300">
                  Reset token issued:
                </div>
                <input
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740] font-mono text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl px-3 py-2 bg-white dark:bg-[#1E2740] text-sm"
                />
              </div>
            )}

            {error && (
              <div className="text-xs text-[#FF647C] font-medium bg-[#FF647C]/10 border border-[#FF647C]/30 p-3 rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-[#5546FF] to-[#8B5CF6] hover:from-[#4637EB] hover:to-[#7C4DFF] text-white rounded-full text-sm font-bold transition shadow-md"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : resetToken
                      ? 'Confirm Password Reset'
                      : 'Send Reset Token'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="border-t border-[#EFEBFD] dark:border-[#2A3556] pt-4 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" /> Quick Demo Accounts
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('arjun.sharma@example.in');
                    setPassword('Customer@123');
                  }}
                  className="p-2.5 border border-[#E2DDF8] dark:border-[#2A3556] rounded-xl hover:border-[#5546FF] text-left transition"
                >
                  <div className="font-bold">Customer Demo</div>
                  <div className="text-[11px] text-neutral-500 dark:text-slate-400 truncate">
                    arjun.sharma@example.in
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@bazaarkart.in');
                    setPassword('Admin@123456');
                  }}
                  className="p-2.5 border border-[#10B981]/35 bg-[#10B981]/8 rounded-xl hover:border-[#10B981] text-left transition"
                >
                  <div className="font-bold text-[#10B981] flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Admin Demo
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-slate-400 truncate">
                    admin@bazaarkart.in
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
