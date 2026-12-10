import React, { useState } from 'react';
import {
  BookOpen,
  Lock,
  Mail,
  User,
  Building2,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  FileText,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Loader2,
  Phone,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { api, setStoredToken, TeacherUser } from '../api';
import TarteelDeskLogo from './TarteelDeskLogo';

interface TeacherAuthPageProps {
  onAuthenticated: (teacher: TeacherUser) => void;
}

export default function TeacherAuthPage({ onAuthenticated }: TeacherAuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [academyName, setAcademyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Forgot Password OTP Flow State
  const [forgotStep, setForgotStep] = useState<'phone' | 'otp' | 'reset'>('phone');
  const [forgotPhone, setForgotPhone] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpInfo, setOtpInfo] = useState<{ delivery: string; maskedPhone: string; demoOtp?: string } | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const switchMode = (nextMode: 'login' | 'register' | 'forgot') => {
    setMode(nextMode);
    setError(null);
    if (nextMode !== 'login') setSuccessMsg(null);
    if (nextMode === 'forgot') {
      setForgotStep('phone');
      setOtpInput('');
      setOtpInfo(null);
      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const result =
        mode === 'register'
          ? await api.register({ fullName, academyName, email, phone, password })
          : await api.login({ email, password });

      setStoredToken(result.token);
      onAuthenticated(result.teacher);
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.forgotPassword(forgotPhone);
      setOtpInfo({ delivery: res.delivery, maskedPhone: res.maskedPhone, demoOtp: res.demoOtp });
      setForgotStep('otp');
    } catch (err: any) {
      setError(err?.message || 'Unable to send OTP to this phone number.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.verifyOtp(forgotPhone, otpInput);
      setResetToken(res.resetToken);
      setForgotStep('reset');
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      return;
    }
    setLoading(true);
    try {
      await api.resetPassword(resetToken, newPassword);
      setMode('login');
      setPassword('');
      setSuccessMsg('Password reset successfully! Please sign in with your new password.');
    } catch (err: any) {
      setError(err?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAF6EE] via-[#FFFDF8] to-[#F3E9D2] text-[#3D2716] relative overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-10">
      {/* Subtle Golden Ambient Glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-[#D4AF37]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-[#C69C4B]/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Brand Showcase */}
        <div className="lg:col-span-6 space-y-6 px-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C69C4B] to-[#8C6422] text-white shadow-md">
              <TarteelDeskLogo className="h-7 w-7" />
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#C69C4B]/50 text-[#8C6422] text-xs font-bold tracking-wide shadow-xs">
              <span>Tarteel Desk · Revision Tools &amp; Reporting Dashboard</span>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#3D2716] leading-[1.15]">
              Precision{' '}
              <span className="bg-gradient-to-r from-[#8C6422] via-[#C69C4B] to-[#8C6422] bg-clip-text text-transparent">
                Hifz Evaluation
              </span>{' '}
              for Teachers
            </h1>
            <p className="text-[#6E4D36] text-sm sm:text-base leading-relaxed max-w-lg">
              Sign in or create your personal teacher account to manage your students, mark
              recitations directly on the 15-line Misri Mushaf, and export official evaluation
              sheets.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div className="p-4 rounded-2xl bg-white/90 border border-[#C69C4B]/40 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/40 flex items-center justify-center text-[#8C6422] mb-3">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-sm font-extrabold text-[#3D2716]">Private Teacher Account</h3>
              <p className="text-xs text-[#6E4D36] mt-1 leading-relaxed">
                Keep your student roster, session history, and marking records completely private.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/90 border border-[#C69C4B]/40 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/40 flex items-center justify-center text-[#8C6422] mb-3">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-sm font-extrabold text-[#3D2716]">15-Line Misri Mushaf</h3>
              <p className="text-xs text-[#6E4D36] mt-1 leading-relaxed">
                Authentic Uthmani script with one-tap word highlighting and Tajweed Ahkaam tags.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/90 border border-[#C69C4B]/40 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/40 flex items-center justify-center text-[#8C6422] mb-3">
                <CheckCircle2 className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-sm font-extrabold text-[#3D2716]">All Evaluation Modes</h3>
              <p className="text-xs text-[#6E4D36] mt-1 leading-relaxed">
                Tasmee, Murajah, Juz Hali (5–20 pages), and Jadeed Surah &amp; Ayat tracking.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/90 border border-[#C69C4B]/40 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/40 flex items-center justify-center text-[#8C6422] mb-3">
                <FileText className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-sm font-extrabold text-[#3D2716]">Official Sheet Export</h3>
              <p className="text-xs text-[#6E4D36] mt-1 leading-relaxed">
                Download crisp high-resolution PNG reports or print-ready PDF evaluation sheets.
              </p>
            </div>
          </div>
        </div>

        {/* Right White & Golden Auth Card */}
        <div className="lg:col-span-6">
          <div className="rounded-[28px] bg-white border-2 border-[#C69C4B]/55 shadow-[0_18px_50px_-14px_rgba(61,39,22,0.18)] p-6 sm:p-8">
            {/* Mode Switcher */}
            {mode !== 'forgot' ? (
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#FAF6EE] border border-[#C69C4B]/35 mb-6">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2.5 text-sm font-bold rounded-xl transition-all cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#4A2E1B] text-white shadow-sm'
                      : 'text-[#6E4D36] hover:text-[#3D2716]'
                  }`}
                >
                  Teacher Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-2.5 text-sm font-bold rounded-xl transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#4A2E1B] text-white shadow-sm'
                      : 'text-[#6E4D36] hover:text-[#3D2716]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="mb-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8C6422] hover:text-[#3D2716] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Teacher Sign In</span>
              </button>
            )}

            <div className="mb-6">
              <h2 className="text-xl font-extrabold text-[#3D2716]">
                {mode === 'login'
                  ? 'Welcome back, Ustadh'
                  : mode === 'register'
                  ? 'Create your Teacher Account'
                  : forgotStep === 'phone'
                  ? 'Forgot Password'
                  : forgotStep === 'otp'
                  ? 'Verify Phone OTP'
                  : 'Set New Password'}
              </h2>
              <p className="text-xs text-[#6E4D36] mt-1">
                {mode === 'login'
                  ? 'Sign in to access your students, Mushaf markings, and saved sessions.'
                  : mode === 'register'
                  ? 'Register your teacher profile to keep all student marking data private.'
                  : forgotStep === 'phone'
                  ? 'Enter your registered phone number to receive a 6-digit verification OTP.'
                  : forgotStep === 'otp'
                  ? `Enter the 6-digit OTP for ${otpInfo?.maskedPhone || forgotPhone}.`
                  : 'Create a strong new password and confirm it to finish resetting your account.'}
              </p>
            </div>

            {successMsg && (
              <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            {error && (
              <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div className="space-y-1.5">
                  <p>{error}</p>
                  {mode === 'login' && error.toLowerCase().includes('create account') && (
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="inline-flex items-center gap-1 font-extrabold text-[#4A2E1B] underline hover:text-[#8C6422] cursor-pointer"
                    >
                      <span>Switch to Create Account</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {mode === 'forgot' ? (
              forgotStep === 'phone' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                      Registered Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={forgotPhone}
                        onChange={(e) => setForgotPhone(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#4A2E1B] to-[#3D2716] hover:from-[#5A3A22] hover:to-[#4A2E1B] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#E5C271]" />
                        <span>Sending OTP...</span>
                      </>
                    ) : (
                      <>
                        <span>Send OTP</span>
                        <ArrowRight className="w-4 h-4 text-[#E5C271]" />
                      </>
                    )}
                  </button>
                </form>
              ) : forgotStep === 'otp' ? (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  {otpInfo?.demoOtp && (
                    <div className="p-3 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/50 text-xs text-[#4A2E1B]">
                      <span className="font-bold">Verification OTP:</span>{' '}
                      <span className="font-mono text-sm font-extrabold tracking-widest text-[#8C6422]">
                        {otpInfo.demoOtp}
                      </span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                      6-Digit OTP Code
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-mono font-bold tracking-widest text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('phone');
                        setError(null);
                      }}
                      className="font-bold text-[#6E4D36] hover:text-[#3D2716] cursor-pointer"
                    >
                      Change Phone
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleSendOtp}
                      className="font-bold text-[#8C6422] hover:text-[#3D2716] cursor-pointer"
                    >
                      Resend OTP
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otpInput.length !== 6}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#4A2E1B] to-[#3D2716] hover:from-[#5A3A22] hover:to-[#4A2E1B] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#E5C271]" />
                        <span>Verifying OTP...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify OTP</span>
                        <ArrowRight className="w-4 h-4 text-[#E5C271]" />
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C6422] hover:text-[#3D2716] p-1 cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C6422] hover:text-[#3D2716] p-1 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#4A2E1B] to-[#3D2716] hover:from-[#5A3A22] hover:to-[#4A2E1B] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#E5C271]" />
                        <span>Resetting Password...</span>
                      </>
                    ) : (
                      <>
                        <span>Reset Password</span>
                        <ArrowRight className="w-4 h-4 text-[#E5C271]" />
                      </>
                    )}
                  </button>
                </form>
              )
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                        Teacher Full Name
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Ustadh Muhammad Bilal"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                        Madrasah / Institute <span className="text-[#8D6E63] font-normal">(Optional)</span>
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={academyName}
                          onChange={(e) => setAcademyName(e.target.value)}
                          placeholder="e.g. Al-Noor Hifz Academy"
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="teacher@academy.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                    />
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
                      Phone Number <span className="text-[#8D6E63] font-normal">(For OTP Password Reset)</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-[#5A3A22]">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-[11px] font-bold text-[#8C6422] hover:text-[#3D2716] hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C6422] hover:text-[#3D2716] p-1 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#4A2E1B] to-[#3D2716] hover:from-[#5A3A22] hover:to-[#4A2E1B] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#E5C271]" />
                      <span>{mode === 'register' ? 'Creating Account...' : 'Signing In...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{mode === 'register' ? 'Create Account & Continue' : 'Sign In to Tarteel Desk'}</span>
                      <ArrowRight className="w-4 h-4 text-[#E5C271]" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-[#C69C4B]/40 bg-white/85 px-4 py-3 text-xs text-[#5A3A22] shadow-2xs">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <p className="leading-relaxed">
              <span className="font-bold text-[#3D2716]">Private &amp; Encrypted:</span>{' '}
              Your information and data are encrypted and secure. We cannot read or access your
              private records.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
