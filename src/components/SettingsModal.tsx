import React from 'react';
import { X, Moon, Sun, Languages, Check } from 'lucide-react';

export interface StudioSettings {
  darkMode: boolean;
  language: 'en' | 'ar';
}

interface SettingsModalProps {
  open: boolean;
  settings: StudioSettings;
  onUpdate: (next: StudioSettings) => void;
  onClose: () => void;
}

export default function SettingsModal({
  open,
  settings,
  onUpdate,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;
  const isAr = settings.language === 'ar';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#3D2716]/60 p-4 backdrop-blur-xs ${
        isAr ? 'font-al-kanz' : ''
      }`}
    >
      <div className="w-full max-w-md rounded-[28px] border-2 border-[#C69C4B] bg-[#FAF6EE] p-6 text-[#3D2716] shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#C69C4B]/30 pb-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#3D2716]">
              {isAr ? 'إعدادات ترتيل ديسك' : 'Tarteel Desk Settings'}
            </h3>
            <p className="text-xs text-[#6E4D36]">
              {isAr
                ? 'تخصيص المظهر واللغة لوضع التدريس'
                : 'Customize theme & language for Normal & Online modes'}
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
        </div>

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
