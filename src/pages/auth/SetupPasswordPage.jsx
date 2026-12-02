import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { authApi } from '../../services/authApi';
import { useAuth } from '../../context/AuthContext';
import logoImg from '../../assets/logo.png';

const SetupPasswordPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [accountInfo, setAccountInfo] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;

    if (!token) {
      setVerifying(false);
      setTokenValid(false);
      setVerifyError('Missing password setup token. Please use the link sent to your email.');
      return () => {
        active = false;
      };
    }

    setVerifying(true);
    authApi
      .verifySetupToken(token)
      .then((res) => {
        if (!active) return;
        if (res?.success && res?.data) {
          setAccountInfo(res.data);
          setTokenValid(true);
        } else {
          setTokenValid(false);
          setVerifyError(res?.message || 'This setup link is invalid or has expired.');
        }
      })
      .catch((err) => {
        if (!active) return;
        setTokenValid(false);
        setVerifyError(err.message || 'This setup link is invalid or has expired.');
      })
      .finally(() => {
        if (active) setVerifying(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (password.length < 6) {
      setSubmitError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.completePasswordSetup(token, password, confirmPassword);
      if (res?.success) {
        const setupEmail = res.data?.email || accountInfo?.email || '';
        if (isAuthenticated && user?.email?.toLowerCase() !== setupEmail.toLowerCase()) {
          logout();
        }
        setCompleted(true);
        setTimeout(() => {
          navigate('/login', {
            replace: true,
            state: {
              email: setupEmail,
              message: 'Password set successfully! Please sign in with your new password.',
            },
          });
        }, 1800);
      } else {
        setSubmitError(res?.message || 'Unable to set password.');
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to set password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0f172a] text-slate-100 relative overflow-hidden font-sans px-4 py-8">
      {/* Ambient glows matching LoginPage */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl shadow-2xl p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="bg-white rounded-xl px-4 py-2 mb-4 shadow-sm">
            <img src={logoImg} alt="Corrnex ERP" className="h-8 w-auto object-contain" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-[11px] font-semibold mb-3">
            <KeyRound className="w-3.5 h-3.5" />
            Account Password Setup
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {completed ? 'Account Ready!' : 'Set Your Password'}
          </h1>
        </div>

        {verifying ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-400 text-sm">
            <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
            <p>Verifying your setup link...</p>
          </div>
        ) : !tokenValid ? (
          <div className="space-y-5">
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm text-red-200">{verifyError}</div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </button>
          </div>
        ) : completed ? (
          <div className="space-y-5 text-center">
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-5 flex flex-col items-center gap-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-400" />
              <p className="text-sm font-semibold text-emerald-200">
                Your password has been set successfully!
              </p>
              <p className="text-xs text-slate-400">
                Redirecting you to the login screen...
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate('/login', {
                  replace: true,
                  state: {
                    email: accountInfo?.email || '',
                    message: 'Password set successfully! Sign in with your new password.',
                  },
                })
              }
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              Go to Login
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {accountInfo && (
              <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-3.5 text-xs space-y-1">
                <div className="text-slate-200 font-semibold text-sm">
                  Welcome, {accountInfo.name || accountInfo.username}
                </div>
                <div className="text-slate-400">{accountInfo.email}</div>
                {Array.isArray(accountInfo.roles) && accountInfo.roles.length > 0 && (
                  <div className="pt-1 flex items-center gap-1.5 text-indigo-300 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Role: {accountInfo.roles.join(', ')}
                  </div>
                )}
              </div>
            )}

            {submitError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter at least 6 characters"
                  required
                  className="w-full bg-slate-950/70 border border-slate-700 focus:border-indigo-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  required
                  className="w-full bg-slate-950/70 border border-slate-700 focus:border-indigo-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] hover:opacity-95 disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-opacity shadow-lg cursor-pointer mt-2"
            >
              {submitting ? 'Setting Password...' : 'Set Password & Open Account'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                Already have a password? Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default SetupPasswordPage;
