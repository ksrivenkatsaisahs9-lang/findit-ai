import { useState } from 'react';
import { Lock, Mail, User, Building2, ArrowLeft, ShieldCheck, AlertTriangle } from 'lucide-react';
import { CAMPUSES } from '../shared/constants.js';
import { DEMO_USERS } from '../data/demoData.js';
import { apiClient } from '../services/apiClient.js';

export default function AuthGate({ onAuthenticated, onDemoLogin, onBack }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'verify' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [campusId, setCampusId] = useState(CAMPUSES[0].id);
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    try {
      const res = await apiClient.login({ email, password });
      onAuthenticated(res.user, res.token);
    } catch (err) {
      setErrorMsg(
        err.message === 'INVALID_CREDENTIALS'
          ? 'Invalid email or password.'
          : 'Authentication service unavailable in static preview. Use Isolated Demo Mode below or deploy with API/Supabase.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    try {
      await apiClient.signup({ email, password, fullName, campusId });
      setStatusMsg('Account created. Enter your verification token to confirm your email.');
      setMode('verify');
    } catch (err) {
      setErrorMsg(err.message || 'Could not create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await apiClient.verifyEmail({ email, token });
      setStatusMsg('Email verified! You can now log in.');
      setMode('login');
    } catch (err) {
      setErrorMsg(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      if (!token) {
        await apiClient.requestReset(email);
        setStatusMsg('If that email exists, a reset token has been issued.');
      } else {
        await apiClient.completeReset({ email, token, newPassword });
        setStatusMsg('Password updated. Please log in.');
        setMode('login');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060B19] text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to Landing Page
        </button>

        <main className="glass-card rounded-2xl p-6 sm:p-7 space-y-5 border border-blue-500/25">
          <div>
            <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-sky-400" aria-hidden="true" />
              {mode === 'login' && 'Sign in to FindIt AI'}
              {mode === 'signup' && 'Create Campus Account'}
              {mode === 'verify' && 'Verify Your Email'}
              {mode === 'reset' && 'Reset Password'}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Campus Lost &amp; Found data is protected. Sign in to view matches, submit private evidence, or review claims.
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div role="status" className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-xs">
              {statusMsg}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="text-xs font-semibold text-slate-300 block">
                  Campus Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="text-xs font-semibold text-slate-300 block">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>

              <div className="flex items-center justify-between text-xs text-sky-400 pt-1">
                <button type="button" onClick={() => setMode('signup')} className="hover:underline cursor-pointer">
                  Create account
                </button>
                <button type="button" onClick={() => setMode('reset')} className="hover:underline cursor-pointer">
                  Forgot password?
                </button>
              </div>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="signup-name" className="text-xs font-semibold text-slate-300 block">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="signup-email" className="text-xs font-semibold text-slate-300 block">
                  Campus Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="signup-campus" className="text-xs font-semibold text-slate-300 block">
                  Campus
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <select
                    id="signup-campus"
                    value={campusId}
                    onChange={(e) => setCampusId(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    {CAMPUSES.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="signup-password" className="text-xs font-semibold text-slate-300 block">
                  Password (min 8 chars)
                </label>
                <input
                  id="signup-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
              >
                {loading ? 'Creating...' : 'Create Student Account'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs text-sky-400 hover:underline cursor-pointer"
              >
                Already have an account? Sign in
              </button>
            </form>
          )}

          {mode === 'verify' && (
            <form onSubmit={handleVerify} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="verify-token" className="text-xs font-semibold text-slate-300 block">
                  Verification Token
                </label>
                <input
                  id="verify-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer">
                Verify Email
              </button>
              <button type="button" onClick={() => setMode('login')} className="w-full text-xs text-sky-400 hover:underline cursor-pointer">
                Back to Sign In
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="reset-email" className="text-xs font-semibold text-slate-300 block">
                  Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="reset-token" className="text-xs font-semibold text-slate-300 block">
                  Reset Token (leave blank to request)
                </label>
                <input
                  id="reset-token"
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              {token && (
                <div className="space-y-1">
                  <label htmlFor="reset-new-pw" className="text-xs font-semibold text-slate-300 block">
                    New Password
                  </label>
                  <input
                    id="reset-new-pw"
                    type="password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              )}
              <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer">
                {token ? 'Set New Password' : 'Request Password Reset'}
              </button>
              <button type="button" onClick={() => setMode('login')} className="w-full text-xs text-sky-400 hover:underline cursor-pointer">
                Back to Sign In
              </button>
            </form>
          )}

          {/* Isolated Fictional Demo Access */}
          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Isolated Demo Mode (Fictional Local Data Only)</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => onDemoLogin(u)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left text-xs transition cursor-pointer"
                >
                  <span className="font-semibold text-slate-100">{u.fullName}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 uppercase text-[10px] font-bold">
                    {u.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
