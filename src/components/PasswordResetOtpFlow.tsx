import React, { useState } from 'react';
import {
  Phone,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api';
import PasswordStrengthWall, { evaluatePasswordSecurity } from './PasswordStrengthWall';

interface PasswordResetOtpFlowProps {
  initialPhone?: string;
  language?: 'en' | 'ar';
  onSuccess: (message: string) => void;
}

/**
 * Shared 3-step Phone -> 6-digit OTP -> New & Confirm Password reset flow
 * used on both the Sign-In page and inside Settings.
 */
export default function PasswordResetOtpFlow({
  initialPhone = '',
  language = 'en',
  onSuccess,
}: PasswordResetOtpFlowProps) {
  const isAr = language === 'ar';
  const [step, setStep] = useState<'phone' | 'otp' | 'reset'>('phone');
  const [phone, setPhone] = useState(initialPhone);
  const [otp, setOtp] = useState('');
  const [otpInfo, setOtpInfo] = useState<{
    delivery: string;
    maskedPhone: string;
    demoOtp?: string;
  } | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.forgotPassword(phone);
      setOtpInfo({ delivery: res.delivery, maskedPhone: res.maskedPhone, demoOtp: res.demoOtp });
      setStep('otp');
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
      const res = await api.verifyOtp(phone, otp);
      setResetToken(res.resetToken);
      setStep('reset');
    } catch (err: any) {
      setError(err?.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const check = evaluatePasswordSecurity(newPassword);
    if (!check.isStrong) {
      setError(check.firstError || 'New password does not meet security requirements.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      return;
    }
    setLoading(true);
    try {
      await api.resetPassword(resetToken, newPassword);
      setStep('phone');
      setOtp('');
      setOtpInfo(null);
      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
      onSuccess(
        isAr
          ? 'تم تغيير كلمة المرور بنجاح!'
          : 'Password reset successfully! You can now sign in with your new password.'
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {step === 'phone' && (
        <form onSubmit={handleSendOtp} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
              {isAr ? 'رقم الهاتف المسجل' : 'Registered Phone Number'}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] transition"
              />
            </div>
            <PasswordStrengthWall password={newPassword} language={language} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#4A2E1B] to-[#3D2716] hover:from-[#5A3A22] hover:to-[#4A2E1B] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#E5C271]" />
                <span>{isAr ? 'جاري الإرسال...' : 'Sending OTP...'}</span>
              </>
            ) : (
              <>
                <span>{isAr ? 'إرسال رمز التحقق OTP' : 'Send OTP'}</span>
                <ArrowRight className="w-4 h-4 text-[#E5C271]" />
              </>
            )}
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleVerifyOtp} className="space-y-3.5">
          {otpInfo?.demoOtp ? (
            <div className="p-3 rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/50 text-xs text-[#4A2E1B]">
              <span className="font-bold">Verification OTP:</span>{' '}
              <span className="font-mono text-sm font-extrabold tracking-widest text-[#8C6422]">
                {otpInfo.demoOtp}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>OTP sent to {otpInfo?.maskedPhone || phone}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
              {isAr ? 'رمز التحقق (6 أرقام)' : '6-Digit OTP Code'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#C69C4B]/45 text-sm font-mono font-bold tracking-widest text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] transition"
              />
            </div>
            <PasswordStrengthWall password={newPassword} language={language} />
          </div>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setError(null);
              }}
              className="font-bold text-[#6E4D36] hover:text-[#3D2716] cursor-pointer"
            >
              {isAr ? 'تغيير الرقم' : 'Change Phone'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleSendOtp}
              className="font-bold text-[#8C6422] hover:text-[#3D2716] cursor-pointer"
            >
              {isAr ? 'إعادة إرسال OTP' : 'Resend OTP'}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#4A2E1B] to-[#3D2716] hover:from-[#5A3A22] hover:to-[#4A2E1B] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#E5C271]" />
                <span>{isAr ? 'جاري التحقق...' : 'Verifying OTP...'}</span>
              </>
            ) : (
              <>
                <span>{isAr ? 'تحقق من الرمز' : 'Verify OTP'}</span>
                <ArrowRight className="w-4 h-4 text-[#E5C271]" />
              </>
            )}
          </button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={handleResetPassword} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
              {isAr ? 'كلمة المرور الجديدة' : 'New Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8C6422] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, A-Z, 0-9 & symbol"
                className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-white border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] transition"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C6422] hover:text-[#3D2716] p-1 cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <PasswordStrengthWall password={newPassword} language={language} />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5A3A22] mb-1.5">
              {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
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
                className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-white border border-[#C69C4B]/45 text-sm font-medium text-[#3D2716] placeholder-[#9C826B] focus:outline-none focus:border-[#C69C4B] transition"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C6422] hover:text-[#3D2716] p-1 cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <PasswordStrengthWall password={newPassword} language={language} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#4A2E1B] to-[#3D2716] hover:from-[#5A3A22] hover:to-[#4A2E1B] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#E5C271]" />
                <span>{isAr ? 'جاري التحديث...' : 'Resetting Password...'}</span>
              </>
            ) : (
              <>
                <span>{isAr ? 'حفظ كلمة المرور الجديدة' : 'Reset Password'}</span>
                <ArrowRight className="w-4 h-4 text-[#E5C271]" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
