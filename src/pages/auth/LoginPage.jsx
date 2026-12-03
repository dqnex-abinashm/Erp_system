import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRoute } from '../../utils/rolePermissions';
import logoImg from '../../assets/logo.png';
import loginHeroImg from '../../assets/loginIMG.png';
import {
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  RotateCw,
  Sparkles,
  TrendingDown,
  Settings,
  Home,
  Lightbulb,
} from 'lucide-react';

const LOGO_W = 2170;
const LOGO_H = 724;
const LOGO_FULL = { x: 280, y: 150, w: 1610, h: 400 };

const BrandLogo = ({ height = 38 }) => {
  const scale = height / LOGO_FULL.h;
  return (
    <div
      style={{
        width: LOGO_FULL.w * scale,
        height,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <img
        src={logoImg}
        alt="Corrnex ERP"
        draggable={false}
        style={{
          position: 'absolute',
          left: -LOGO_FULL.x * scale,
          top: -LOGO_FULL.y * scale,
          width: LOGO_W * scale,
          height: LOGO_H * scale,
          maxWidth: 'none',
        }}
      />
    </div>
  );
};

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, initiateLogin, verifyOtpAndLogin, resendOtpCode, isAuthenticated, loading } = useAuth();

  // Step state: 1 = Email + Password, 2 = OTP Verification
  const [step, setStep] = useState(1);

  // Form states
  const [email, setEmail] = useState(() => location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // OTP state (6 digits)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [latestDevOtp, setLatestDevOtp] = useState('');
  const [countdown, setCountdown] = useState(45);
  const [canResend, setCanResend] = useState(false);

  // Status & Feedback
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState(() => location.state?.message || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const otpInputRefs = useRef([]);

  // Redirect if already logged in — always open first item in user's sidebar
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getDefaultRoute(user) || '/', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  // Resend countdown timer
  useEffect(() => {
    let timer;
    if (step === 2 && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  // Handle Step 1: Credentials submission
  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }
    if (!password) {
      setError('Please enter your password');
      return;
    }

    setIsSubmitting(true);
    const result = await initiateLogin(email, password);
    setIsSubmitting(false);

    if (result.success && !result.requiresOtp && result.data?.user) {
      navigate(getDefaultRoute(result.data.user) || '/', { replace: true });
    } else if (result.success && result.requiresOtp) {
      setStep(2);
      setCountdown(45);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
      if (result.data?.devOtp) {
        setLatestDevOtp(result.data.devOtp);
      }
      setInfoMessage(`A 6-digit security code has been sent to ${email}`);
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
    } else {
      setError(result.message || 'Invalid email or password. Please try again.');
    }
  };

  // Handle OTP digit changes
  const handleOtpChange = (index, value) => {
    const cleaned = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = cleaned;
    setOtpDigits(newDigits);
    setError('');

    if (cleaned && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Handle OTP backspace navigation
  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  // Handle OTP paste
  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData) {
      const newDigits = ['', '', '', '', '', ''];
      for (let i = 0; i < pastedData.length; i++) {
        newDigits[i] = pastedData[i];
      }
      setOtpDigits(newDigits);
      const focusIndex = Math.min(pastedData.length, 5);
      otpInputRefs.current[focusIndex]?.focus();
    }
  };

  // Auto-fill OTP
  const handleAutoFillOtp = () => {
    if (latestDevOtp && latestDevOtp.length === 6) {
      setOtpDigits(latestDevOtp.split(''));
      setError('');
      otpInputRefs.current[5]?.focus();
    }
  };

  // Handle Step 2: OTP verification submission
  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    const fullOtp = otpDigits.join('');

    if (fullOtp.length !== 6) {
      setError('Please enter all 6 digits of the verification code');
      return;
    }

    setIsSubmitting(true);
    setError('');
    const result = await verifyOtpAndLogin(email, fullOtp);
    setIsSubmitting(false);

    if (result.success) {
      const loggedUser = result.user || user;
      navigate(getDefaultRoute(loggedUser) || '/', { replace: true });
    } else {
      setError(result.message || 'Invalid or expired OTP code. Please try again.');
    }
  };

  // Handle Resend OTP
  const handleResend = async () => {
    if (!canResend) return;
    setError('');
    setIsSubmitting(true);
    const result = await resendOtpCode(email);
    setIsSubmitting(false);

    if (result.success) {
      setCountdown(45);
      setCanResend(false);
      setOtpDigits(['', '', '', '', '', '']);
      if (result.data?.devOtp) {
        setLatestDevOtp(result.data.devOtp);
      }
      setInfoMessage(`New verification code sent to ${email}`);
      otpInputRefs.current[0]?.focus();
    } else {
      setError(result.message || 'Failed to resend code');
    }
  };

  const handleSupportNotice = (type) => {
    setError('');
    if (type === 'forgot') {
      setInfoMessage('Please contact your ERP administrator to receive a new password setup link via email.');
    } else {
      setInfoMessage('New workspace accounts are provisioned by your administrator in User Management.');
    }
  };

  return (
    <div className="h-screen w-full flex bg-white text-slate-900 font-sans overflow-hidden">
      {/* Left Column — Full-Bleed Visual Showcase */}
      <div className="hidden lg:flex lg:w-[59%] relative overflow-hidden bg-slate-950 flex-col justify-end">
        <img
          src={loginHeroImg}
          alt="Corrnex ERP Workspace"
          className="absolute inset-0 w-full h-full object-cover object-center select-none"
        />

        {/* Subtle legibility gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10 pointer-events-none" />

        {/* Bottom-Left Headline & Highlights */}
        <div className="relative z-10 p-10 xl:p-12 text-white max-w-2xl">
          <h1 className="text-3xl xl:text-[36px] font-semibold tracking-tight leading-[1.2]">
            Everything Your Business Needs.
            <br />
            All In One Place.
          </h1>

          <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 text-[13px] font-medium text-white/95 max-w-md">
            <div className="flex items-center gap-2.5">
              <TrendingDown className="w-4 h-4 text-white/90 shrink-0" strokeWidth={2} />
              <span>Wastage Reduction</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Settings className="w-4 h-4 text-white/90 shrink-0" strokeWidth={2} />
              <span>Operational Efficiency</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Home className="w-4 h-4 text-white/90 shrink-0" strokeWidth={2} />
              <span>Smarter Planning</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Lightbulb className="w-4 h-4 text-white/90 shrink-0" strokeWidth={2} />
              <span>Smarter Decisions</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column — Clean White Login Panel */}
      <div className="w-full lg:w-[41%] h-full bg-white flex flex-col justify-between px-7 py-5 sm:px-10 lg:px-12 overflow-y-auto">
        {/* Centered Form Container */}
        <div className="w-full max-w-[380px] mx-auto my-auto py-2">
          {/* Brand Logo above Welcome back! */}
          <div className="mb-4">
            <BrandLogo height={32} />
          </div>
          {/* Error Banner */}
          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-700 text-xs sm:text-[13px]">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Info Banner */}
          {infoMessage && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-800 text-xs sm:text-[13px]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{infoMessage}</div>
            </div>
          )}

          {/* STEP 1: EMAIL & PASSWORD */}
          {step === 1 && (
            <div>
              <h2 className="text-[26px] sm:text-[30px] font-bold text-[#111827] tracking-tight leading-tight">
                Welcome back!
              </h2>
              <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
                Sign in to your workspace and manage your business operations from one place.
              </p>

              <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    autoComplete="email"
                    required
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#a31073] focus:ring-2 focus:ring-[#a31073]/15 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      className="w-full pl-3.5 pr-10 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#a31073] focus:ring-2 focus:ring-[#a31073]/15 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-slate-300 accent-[#a31073] cursor-pointer"
                    />
                    <span className="text-xs text-slate-500 font-medium">Remember me</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => handleSupportNotice('forgot')}
                    className="text-xs font-bold text-slate-800 hover:text-[#a31073] transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || loading}
                  className="w-full mt-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#c8004b] via-[#a31073] to-[#7c1d96] hover:opacity-95 active:opacity-90 text-white font-semibold text-sm shadow-md shadow-[#a31073]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting || loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Sending OTP...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>
              </form>

              <p className="mt-5 text-xs text-slate-500">
                Need Access?{' '}
                <button
                  type="button"
                  onClick={() => handleSupportNotice('access')}
                  className="font-bold text-slate-900 underline underline-offset-2 hover:text-[#a31073] transition-colors cursor-pointer"
                >
                  Contact Your Administrator
                </button>
              </p>
            </div>
          )}

          {/* STEP 2: 6-DIGIT OTP VERIFICATION */}
          {step === 2 && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError('');
                  setInfoMessage('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-2.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>

              <h2 className="text-[24px] sm:text-[28px] font-bold text-[#111827] tracking-tight leading-tight">
                Verify Email OTP
              </h2>
              <p className="text-[13px] text-slate-500 mt-1">
                Enter the 6-digit security code sent to{' '}
                <span className="font-semibold text-slate-800">{email}</span>.
              </p>

              {latestDevOtp && (
                <div className="mt-3.5 px-3 py-2.5 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#a31073] shrink-0" />
                    <div className="text-xs">
                      <span className="text-slate-600">Security Code: </span>
                      <span className="font-mono font-bold text-[#a31073] tracking-wider text-sm">{latestDevOtp}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoFillOtp}
                    className="px-2.5 py-1 rounded-md bg-[#a31073] hover:bg-[#8c0d62] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Fill OTP
                  </button>
                </div>
              )}

              <form onSubmit={handleOtpSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    6-Digit Security Code
                  </label>
                  <div className="flex justify-between gap-2" onPaste={handleOtpPaste}>
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (otpInputRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className={`w-11 h-11 sm:w-12 sm:h-12 text-center text-lg sm:text-xl font-bold rounded-lg border bg-white text-slate-900 focus:outline-none transition-all ${
                          digit
                            ? 'border-[#a31073] ring-2 ring-[#a31073]/15'
                            : 'border-slate-200 focus:border-[#a31073] focus:ring-2 focus:ring-[#a31073]/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Didn't get the code?</span>
                  {canResend ? (
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1.5 text-[#a31073] hover:text-[#7c1d96] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RotateCw className="w-3 h-3" />
                      Resend OTP
                    </button>
                  ) : (
                    <span className="text-slate-500 font-medium">
                      Resend in <span className="text-slate-800 font-mono font-semibold">{countdown}s</span>
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || loading || otpDigits.join('').length !== 6}
                  className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#c8004b] via-[#a31073] to-[#7c1d96] hover:opacity-95 active:opacity-90 text-white font-semibold text-sm shadow-md shadow-[#a31073]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting || loading ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Verifying Code...
                    </>
                  ) : (
                    'Verify & Sign In'
                  )}
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Bottom Subtle Footer */}
        <div className="w-full max-w-[380px] mx-auto pt-3 flex items-center justify-between text-[11px] text-slate-400">
          <span>&copy; {new Date().getFullYear()} ORRNEX</span>
          <div className="flex items-center gap-4">
            <span className="hover:text-slate-600 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-600 cursor-pointer">Terms of Service</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
