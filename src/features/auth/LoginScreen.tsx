import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, KeyRound, Mail, Phone, ShieldCheck } from 'lucide-react';
import { HelpingHandsBackdropSvg, SafeRouteLogo } from '../../components/illustrations/HelpingHandsSvg';
import { DEMO_OTP_CODE } from '../../mock/seedData';
import type { UserSession } from '../../types';

interface LoginScreenProps {
  onAuthenticated: (session: UserSession) => void;
}

type AuthTab = 'signin' | 'signup';
type AuthMethod = 'email' | 'phone';

export const LoginScreen: React.FC<LoginScreenProps> = ({ onAuthenticated }) => {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [method, setMethod] = useState<AuthMethod>('email');
  const [forgotMode, setForgotMode] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const resetMessages = () => {
    setError('');
    setInfoMessage('');
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (forgotMode) {
      if (!email.trim() || !email.includes('@')) {
        setError('Please enter a valid email address so we can send reset instructions.');
        return;
      }
      setInfoMessage(`Demo password reset link sent to ${email.trim()}. You can sign in anytime.`);
      setForgotMode(false);
      return;
    }

    if (tab === 'signup' && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    onAuthenticated({
      id: `user-${email.trim().toLowerCase()}`,
      name: tab === 'signup' ? name.trim() : email.split('@')[0] || 'Explorer',
      email: email.trim(),
      authMethod: 'email',
      signedInAt: new Date().toISOString(),
      isDemoSession: true,
    });
  };

  const handleSendOtp = () => {
    resetMessages();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7) {
      setError('Please enter a valid phone number (at least 7 digits).');
      return;
    }
    setOtpSent(true);
    setInfoMessage(`Demo OTP: ${DEMO_OTP_CODE} — enter it below to continue.`);
  };

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!otpSent) {
      handleSendOtp();
      return;
    }
    if (otpCode.trim() !== DEMO_OTP_CODE) {
      setError(`Invalid OTP. Please enter Demo OTP: ${DEMO_OTP_CODE}.`);
      return;
    }

    onAuthenticated({
      id: `user-phone-${phone.replace(/\D/g, '')}`,
      name: name.trim() || 'Explorer',
      phone: phone.trim(),
      authMethod: 'phone',
      signedInAt: new Date().toISOString(),
      isDemoSession: true,
    });
  };

  const handleGoogleDemo = () => {
    onAuthenticated({
      id: 'user-google-demo',
      name: 'Explorer (Google Demo)',
      email: 'explorer@saferoute.demo',
      authMethod: 'google',
      signedInAt: new Date().toISOString(),
      isDemoSession: true,
    });
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center lg:items-end justify-center px-4 sm:px-8 lg:pr-24 py-8 overflow-hidden bg-[#FAF8F5]">
      <HelpingHandsBackdropSvg />

      <div className="hidden lg:flex fixed left-16 top-1/2 -translate-y-1/2 z-10 max-w-sm flex-col gap-3 pointer-events-none">
        <div className="text-xs font-bold tracking-wide text-[#157A54]">
          SafeRoute AI · Community Walkability
        </div>
        <div className="font-display text-3xl font-bold text-[#0F3D2E] leading-tight">
          Walking safely, together.
        </div>
        <p className="text-sm text-[#4B635B] leading-relaxed">
          Real-time footpath updates, step-free curb ramps, and profile-aware navigation built with community care.
        </p>
      </div>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 w-full max-w-md rounded-3xl bg-white/95 backdrop-blur-md border border-[#E2DDD5] shadow-xl p-6 sm:p-8"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <SafeRouteLogo />
          <p className="text-xs font-medium text-[#157A54] mt-2">
            Because getting there safely matters more than getting there first.
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F3D2E] mt-4 tracking-tight text-balance">
            Every journey deserves a helping hand.
          </h1>
          <p className="text-sm text-[#4B635B] mt-2 max-w-sm leading-relaxed">
            Find safer paths, explore your surroundings, and help make every street accessible.
          </p>
        </div>

        {/* Demo auth disclosure */}
        <div className="mb-5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#0F3D2E]">
          <ShieldCheck className="w-4 h-4 text-[#157A54] shrink-0 mt-0.5" />
          <span>
            <strong>Demo Authentication:</strong> Sessions are stored locally in your browser so you can explore right away.
          </span>
        </div>

        {/* Sign In / Create Account tabs */}
        {!forgotMode && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F2EFE9] mb-4" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'signin'}
              onClick={() => {
                setTab('signin');
                resetMessages();
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                tab === 'signin'
                  ? 'bg-white text-[#0F3D2E] shadow-xs'
                  : 'text-[#4B635B] hover:text-[#0F3D2E]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'signup'}
              onClick={() => {
                setTab('signup');
                resetMessages();
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                tab === 'signup'
                  ? 'bg-white text-[#0F3D2E] shadow-xs'
                  : 'text-[#4B635B] hover:text-[#0F3D2E]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Method selector */}
        {!forgotMode && (
          <div className="flex items-center gap-2 mb-4">
            <button
              type="button"
              onClick={() => {
                setMethod('email');
                resetMessages();
              }}
              className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold border transition-colors ${
                method === 'email'
                  ? 'bg-[#ECFDF5] text-[#0F3D2E] border-[#157A54]'
                  : 'bg-white text-[#4B635B] border-[#E2DDD5]'
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>Email</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMethod('phone');
                resetMessages();
              }}
              className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-semibold border transition-colors ${
                method === 'phone'
                  ? 'bg-[#ECFDF5] text-[#0F3D2E] border-[#157A54]'
                  : 'bg-white text-[#4B635B] border-[#E2DDD5]'
              }`}
            >
              <Phone className="w-4 h-4" />
              <span>Phone + OTP</span>
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}
        {infoMessage && (
          <div role="status" className="mb-4 rounded-xl bg-[#ECFDF5] border border-[#6EE7B7] px-3.5 py-2.5 text-xs font-medium text-[#0F3D2E] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#157A54] shrink-0" />
            <span>{infoMessage}</span>
          </div>
        )}

        {method === 'email' || forgotMode ? (
          <form onSubmit={handleEmailSubmit} className="space-y-3.5" noValidate>
            {tab === 'signup' && !forgotMode && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                  Your Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3.5 text-sm text-[#112A22] focus:border-[#157A54]"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="explorer@example.com"
                className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3.5 text-sm text-[#112A22] focus:border-[#157A54]"
              />
            </div>

            {!forgotMode && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-[#0F3D2E]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      resetMessages();
                    }}
                    className="text-xs font-medium text-[#0D9488] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3.5 text-sm text-[#112A22] focus:border-[#157A54]"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#0F3D2E] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#157A54] transition-colors shadow-sm"
            >
              <span>
                {forgotMode
                  ? 'Send Reset Instructions'
                  : tab === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {forgotMode && (
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  resetMessages();
                }}
                className="w-full min-h-[44px] text-xs font-semibold text-[#4B635B] hover:text-[#0F3D2E]"
              >
                Back to Sign In
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={handlePhoneSubmit} className="space-y-3.5" noValidate>
            {tab === 'signup' && (
              <div>
                <label htmlFor="auth-phone-name" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                  Your Name
                </label>
                <input
                  id="auth-phone-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3.5 text-sm text-[#112A22]"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                Phone Number
              </label>
              <div className="flex gap-2">
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 415 555 0142"
                  className="flex-1 min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white px-3.5 text-sm text-[#112A22]"
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#ECFDF5] text-[#0F3D2E] border border-[#A7F3D0] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#D1FAE5]"
                >
                  {otpSent ? 'Resend' : 'Send OTP'}
                </button>
              </div>
            </div>

            {otpSent && (
              <div>
                <label htmlFor="auth-otp" className="block text-xs font-semibold text-[#0F3D2E] mb-1">
                  Verification Code (Demo OTP: {DEMO_OTP_CODE})
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#4B635B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                    className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white pl-10 pr-3.5 text-sm font-mono-tabular text-[#112A22]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#0F3D2E] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#157A54] transition-colors"
            >
              <span>{otpSent ? 'Verify & Continue' : 'Send Demo OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {!forgotMode && (
          <div className="mt-5 pt-4 border-t border-[#E2DDD5] space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleDemo}
              className="w-full min-h-[44px] rounded-xl border border-[#E2DDD5] bg-white hover:bg-[#FAF8F5] text-sm font-semibold text-[#112A22] flex items-center justify-center gap-2.5 transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Continue with Google (Demo)</span>
            </button>
          </div>
        )}
      </motion.main>
    </div>
  );
};
