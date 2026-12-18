import React from 'react';
import { Check, ShieldCheck, ShieldAlert } from 'lucide-react';

export interface PasswordSecurityEvaluation {
  minLength: boolean;
  hasLower: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  score: number;
  isStrong: boolean;
  firstError: string | null;
}

export function evaluatePasswordSecurity(password: string): PasswordSecurityEvaluation {
  const pwd = String(password || '');
  const minLength = pwd.length >= 8;
  const hasLower = /[a-z]/.test(pwd);
  const hasUpper = /[A-Z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSpecial = /[^A-Za-z0-9]/.test(pwd);

  const checks = [minLength, hasLower, hasUpper, hasNumber, hasSpecial];
  const score = checks.filter(Boolean).length;
  const isStrong = score === 5;

  let firstError: string | null = null;
  if (!minLength) firstError = 'Password must be at least 8 characters long.';
  else if (!hasLower) firstError = 'Password must include at least one lowercase letter (a–z).';
  else if (!hasUpper) firstError = 'Password must include at least one uppercase letter (A–Z).';
  else if (!hasNumber) firstError = 'Password must include at least one number (0–9).';
  else if (!hasSpecial) firstError = 'Password must include at least one special character (e.g. !@#$%).';

  return {
    minLength,
    hasLower,
    hasUpper,
    hasNumber,
    hasSpecial,
    score,
    isStrong,
    firstError,
  };
}

interface PasswordStrengthWallProps {
  password: string;
  language?: 'en' | 'ar';
}

export default function PasswordStrengthWall({
  password,
  language = 'en',
}: PasswordStrengthWallProps) {
  if (!password) return null;
  const isAr = language === 'ar';
  const ev = evaluatePasswordSecurity(password);

  const tierLabel = isAr
    ? ev.score <= 2
      ? 'ضعيفة'
      : ev.score === 3
      ? 'متوسطة'
      : ev.score === 4
      ? 'جيدة'
      : 'محصنة'
    : ev.score <= 2
    ? 'Weak'
    : ev.score === 3
    ? 'Fair'
    : ev.score === 4
    ? 'Strong'
    : 'Fortified';

  const barColor =
    ev.score <= 2
      ? 'bg-rose-500'
      : ev.score === 3
      ? 'bg-amber-500'
      : ev.score === 4
      ? 'bg-emerald-500'
      : 'bg-emerald-600';

  const rules = [
    { ok: ev.minLength, label: isAr ? '8 أحرف على الأقل' : '8+ characters' },
    { ok: ev.hasUpper, label: isAr ? 'حرف كبير (A-Z)' : 'Uppercase (A–Z)' },
    { ok: ev.hasLower, label: isAr ? 'حرف صغير (a-z)' : 'Lowercase (a–z)' },
    { ok: ev.hasNumber, label: isAr ? 'رقم (0-9)' : 'Number (0–9)' },
    { ok: ev.hasSpecial, label: isAr ? 'رمز خاص (!@#$)' : 'Symbol (!@#$%)' },
  ];

  return (
    <div className="mt-2 rounded-xl border border-[#C69C4B]/35 bg-[#FAF6EE]/90 p-2.5 text-[11px]">
      <div className="mb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-bold text-[#3D2716]">
          {ev.isStrong ? (
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
          )}
          <span>{isAr ? 'جدار أمان كلمة المرور' : 'Password Security Wall'}</span>
        </div>
        <span
          className={`font-extrabold ${
            ev.isStrong ? 'text-emerald-700' : ev.score >= 3 ? 'text-amber-700' : 'text-rose-700'
          }`}
        >
          {tierLabel}
        </span>
      </div>

      <div className="mb-2 grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-colors ${
              idx <= ev.score ? barColor : 'bg-[#C69C4B]/20'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1">
        {rules.map((r) => (
          <div
            key={r.label}
            className={`flex items-center gap-1 font-medium ${
              r.ok ? 'text-emerald-700' : 'text-[#7B604C]'
            }`}
          >
            <span
              className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${
                r.ok ? 'bg-emerald-600 text-white' : 'border border-[#C69C4B]/40 bg-white'
              }`}
            >
              {r.ok && <Check className="h-2.5 w-2.5 stroke-[3]" />}
            </span>
            <span className="truncate">{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
