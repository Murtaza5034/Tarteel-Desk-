import React, { useState, useEffect } from 'react';
import { X, Moon, Sun, Languages, Check, KeyRound, Phone, CheckCircle2, AlertCircle, Loader2, Globe, Search } from 'lucide-react';
import { api, TeacherUser } from '../api';
import PasswordResetOtpFlow from './PasswordResetOtpFlow';
import { CLOCK_CITIES, formatCityClock, getEffectiveTimezone, resolveCityById } from '../utils/clockCities';

export interface StudioSettings {
  darkMode: boolean;
  language: 'en' | 'ar';
  clockCityId?: string;
  clockTimezone?: string;
}

interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  teacher?: TeacherUser | null;
  onTeacherUpdated?: (next: TeacherUser) => void;
  onUpdate: (next: StudioSettings) => void;
  onClose: () => void;
}

export default function SettingsModal({
  open,
  settings,
  teacher,
  onTeacherUpdated,
  onUpdate,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'reset'>('general');
  const [phoneInput, setPhoneInput] = useState(teacher?.phone || '');
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneMsg, setPhoneMsg] = useState<string | null>(null);
  const [phoneErr, setPhoneErr] = useState<string | null>(null);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);
  const [citySearch, setCitySearch] = useState('');
  const [previewNow, setPreviewNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setPreviewNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (open) {
      setPhoneInput(teacher?.phone || '');
      setPhoneMsg(null);
      setPhoneErr(null);
      setResetSuccessMsg(null);
      setCitySearch('');
    }
  }, [open, teacher?.phone]);

  if (!open) return null;
  const isAr = settings.language === 'ar';

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneErr(null);
    setPhoneMsg(null);
    setSavingPhone(true);
    try {
      const res = await api.updatePhone(phoneInput);
      if (teacher && onTeacherUpdated) {
        onTeacherUpdated({ ...teacher, phone: res.phone });
      }
      setPhoneMsg(isAr ? 'تم حفظ رقم الهاتف بنجاح.' : 'Recovery phone number saved.');
    } catch (err: any) {
      setPhoneErr(err?.message || 'Failed to save phone number.');
    } finally {
      setSavingPhone(false);
    }
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#3D2716]/60 p-4 backdrop-blur-xs ${
        isAr ? 'font-al-kanz' : ''
      }`}
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[28px] border-2 border-[#C69C4B] bg-[#FAF6EE] p-6 text-[#3D2716] shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#C69C4B]/30 pb-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#3D2716]">
              {isAr ? 'إعدادات ترتيل ديسك' : 'Tarteel Desk Settings'}
            </h3>
            <p className="text-xs text-[#6E4D36]">
              {isAr
                ? 'تخصيص المظهر واللغة وإعادة تعيين كلمة المرور'
                : 'Theme, language, and account password reset'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#C69C4B]/40 bg-white p-2 text-[#3D2716] hover:bg-stone-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Settings Tabs: General | Reset Password */}
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#C69C4B]/35 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === 'general'
                ? 'bg-[#4A2E1B] text-white shadow-xs'
                : 'text-[#6E4D36] hover:text-[#3D2716]'
            }`}
          >
            {isAr ? 'المظهر واللغة' : 'Theme & Language'}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('reset');
              setResetSuccessMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === 'reset'
                ? 'bg-[#4A2E1B] text-white shadow-xs'
                : 'text-[#6E4D36] hover:text-[#3D2716]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{isAr ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}</span>
          </button>
        </div>

        {activeTab === 'general' ? (
          <div className="space-y-4">
            {/* Dark Mode Toggle */}
            <div className="flex items-center justify-between rounded-2xl border border-[#C69C4B]/40 bg-white p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/40 text-[#8C6422]">
                  {settings.darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#3D2716]">
                    {isAr ? 'الوضع الداكن' : 'Dark Mode'}
                  </p>
                  <p className="text-[11px] text-[#6E4D36]">
                    {isAr ? 'مريح للعين في الجلسات المسائية' : 'Eye-friendly dark theme for night sessions'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUpdate({ ...settings, darkMode: !settings.darkMode })}
                className={`relative h-7 w-13 rounded-full transition cursor-pointer ${
                  settings.darkMode ? 'bg-[#4A2E1B]' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    settings.darkMode ? 'left-7' : 'left-1'
                  }`}
                />
              </button>
            </div>

            {/* Language Switcher (English / Arabic Al Kanz) */}
            <div className="rounded-2xl border border-[#C69C4B]/40 bg-white p-4">
              <div className="mb-3 flex items-center gap-2.5">
                <Languages className="h-4.5 w-4.5 text-[#C69C4B]" />
                <div>
                  <p className="text-sm font-extrabold text-[#3D2716]">
                    {isAr ? 'لغة الواجهة' : 'Interface Language'}
                  </p>
                  <p className="text-[11px] text-[#6E4D36]">
                    {isAr ? 'الخط العربي: الكنز (Al Kanz)' : 'Arabic uses Al Kanz font • English stays classic'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdate({ ...settings, language: 'en' })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold transition cursor-pointer ${
                    settings.language === 'en'
                      ? 'border-[#4A2E1B] bg-[#4A2E1B] text-white shadow-xs'
                      : 'border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2]'
                  }`}
                >
                  {settings.language === 'en' && <Check className="h-3.5 w-3.5 text-[#E5C271]" />}
                  <span>English</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdate({ ...settings, language: 'ar' })}
                  className={`font-al-kanz flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-bold transition cursor-pointer ${
                    settings.language === 'ar'
                      ? 'border-[#4A2E1B] bg-[#4A2E1B] text-white shadow-xs'
                      : 'border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2]'
                  }`}
                >
                  {settings.language === 'ar' && <Check className="h-3.5 w-3.5 text-[#E5C271]" />}
                  <span>العربية (الكنز)</span>
                </button>
              </div>
            </div>

            {/* Full-Screen Clock City & Timezone Selector */}
            {(() => {
              const activeCity = resolveCityById(settings.clockCityId);
              const activeTz = getEffectiveTimezone(settings.clockCityId, settings.clockTimezone);
              const liveClock = formatCityClock(previewNow, activeTz, settings.language);
              const q = citySearch.trim().toLowerCase();
              const filteredCities = q
                ? CLOCK_CITIES.filter(
                    (c) =>
                      c.name.toLowerCase().includes(q) ||
                      c.country.toLowerCase().includes(q) ||
                      c.nameAr.includes(q) ||
                      c.countryAr.includes(q) ||
                      c.id === activeCity.id
                  )
                : CLOCK_CITIES;

              return (
                <div className="rounded-2xl border border-[#C69C4B]/40 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF6EE] border border-[#C69C4B]/40 text-[#8C6422]">
                        <Globe className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-sm font-extrabold text-[#3D2716]">
                          {isAr ? 'مدينة ساعة العرض الكامل' : 'Full-Screen Clock City'}
                        </p>
                        <p className="text-[11px] text-[#6E4D36]">
                          {isAr ? 'يظهر التوقيت الحي في شاشة المصحف الكاملة' : 'Displayed live at center of Quran Full Screen'}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-2.5 py-1 text-right">
                      <p className="font-mono text-xs font-extrabold tabular-nums text-[#3D2716]">
                        {liveClock.hours}:{liveClock.minutes}:{liveClock.seconds}{' '}
                        <span className="text-[10px] text-[#8C6422]">{liveClock.dayPeriod}</span>
                      </p>
                      <p className="text-[10px] font-bold text-[#6E4D36]">{liveClock.tzShort}</p>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C6422]" />
                    <input
                      type="text"
                      value={citySearch}
                      onChange={(e) => setCitySearch(e.target.value)}
                      placeholder={isAr ? 'ابحث عن مدينة أو دولة...' : 'Search city or country...'}
                      className="w-full rounded-xl border border-[#C69C4B]/35 bg-[#FAF6EE] py-2 pl-8 pr-3 text-xs font-medium text-[#3D2716] placeholder:text-[#8C6422]/60 focus:border-[#C69C4B] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <select
                    value={activeCity.id}
                    onChange={(e) => {
                      const chosen = resolveCityById(e.target.value);
                      onUpdate({
                        ...settings,
                        clockCityId: chosen.id,
                        clockTimezone: chosen.timezone || undefined,
                      });
                    }}
                    className="w-full rounded-xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-3 py-2.5 text-xs font-bold text-[#3D2716] focus:border-[#C69C4B] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {filteredCities.map((city) => (
                      <option key={city.id} value={city.id}>
                        {isAr
                          ? `${city.nameAr} — ${city.countryAr}`
                          : `${city.name} — ${city.country}`}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })()}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Recovery Phone Number Setup/Update */}
            {teacher && (
              <form
                onSubmit={handleSavePhone}
                className="rounded-2xl border border-[#C69C4B]/40 bg-white p-4 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#C69C4B]" />
                  <p className="text-xs font-extrabold text-[#3D2716]">
                    {isAr ? 'رقم هاتف الاسترداد' : 'Recovery Phone Number'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="min-w-0 flex-1 rounded-xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-3 py-2 text-xs font-medium text-[#3D2716] focus:border-[#C69C4B] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingPhone}
                    className="shrink-0 rounded-xl bg-[#4A2E1B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#3D2716] disabled:opacity-60 cursor-pointer"
                  >
                    {savingPhone ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : isAr ? 'حفظ' : 'Save'}
                  </button>
                </div>
                {phoneMsg && (
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{phoneMsg}</span>
                  </p>
                )}
                {phoneErr && (
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>{phoneErr}</span>
                  </p>
                )}
              </form>
            )}

            {/* Full Phone -> OTP -> New & Confirm Password Reset Flow */}
            <div className="rounded-2xl border border-[#C69C4B]/40 bg-white p-4 space-y-3">
              <div>
                <p className="text-xs font-extrabold text-[#3D2716]">
                  {isAr ? 'إعادة تعيين كلمة المرور عبر OTP' : 'Reset Password via Phone OTP'}
                </p>
                <p className="text-[11px] text-[#6E4D36]">
                  {isAr
                    ? 'أدخل رقم الهاتف لاستلام الرمز وتعيين كلمة مرور جديدة'
                    : 'Enter your phone, verify the 6-digit OTP, and set a new password.'}
                </p>
              </div>

              {resetSuccessMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{resetSuccessMsg}</span>
                </div>
              )}

              <PasswordResetOtpFlow
                key={teacher?.phone || 'settings-reset'}
                initialPhone={phoneInput}
                language={settings.language}
                onSuccess={(msg) => setResetSuccessMsg(msg)}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-[#4A2E1B] py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#3D2716] cursor-pointer"
        >
          {isAr ? 'حفظ وإغلاق' : 'Done'}
        </button>
      </div>
    </div>
  );
}
