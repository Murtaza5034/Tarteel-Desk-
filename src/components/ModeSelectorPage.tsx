import React from 'react';
import { BookOpen, MonitorPlay, Settings, LogOut, ArrowRight, Sparkles } from 'lucide-react';
import { TeacherUser } from '../api';
import { StudioSettings } from './SettingsModal';
import TarteelDeskLogo from './TarteelDeskLogo';

interface ModeSelectorPageProps {
  teacher: TeacherUser;
  settings: StudioSettings;
  onSelectMode: (mode: 'normal' | 'online') => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export default function ModeSelectorPage({
  teacher,
  settings,
  onSelectMode,
  onOpenSettings,
  onLogout,
}: ModeSelectorPageProps) {
  const isAr = settings.language === 'ar';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`min-h-screen bg-gradient-to-br from-[#FAF6EE] via-[#FFFDF8] to-[#F3E9D2] text-[#3D2716] flex flex-col justify-between p-4 sm:p-8 ${
        isAr ? 'font-al-kanz' : ''
      }`}
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C69C4B] to-[#8C6422] text-white shadow-sm">
            <TarteelDeskLogo className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#3D2716]">
              {isAr ? 'ترتيل ديسك' : 'Tarteel Desk'}
            </p>
            <p className="text-[11px] font-semibold text-[#6E4D36]">
              {teacher.fullName}
              {teacher.academyName ? ` · ${teacher.academyName}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-1.5 rounded-xl border border-rose-300/70 bg-white px-3.5 py-2 text-xs font-bold text-rose-700 shadow-xs transition hover:bg-rose-50 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
        </button>
      </div>

      {/* Center 3-Option Selection */}
      <div className="mx-auto my-8 w-full max-w-5xl">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69C4B]/50 bg-white px-3.5 py-1 text-xs font-bold text-[#8C6422] shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-[#C69C4B]" />
            <span>{isAr ? 'اختر وضع العمل' : 'Choose Your Teaching Mode'}</span>
          </span>
          <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#3D2716]">
            {isAr ? 'كيف تود بدء الجلسة اليوم؟' : 'Select How You Want to Mark Today'}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* 1. Normal Mode */}
          <button
            type="button"
            onClick={() => onSelectMode('normal')}
            className="group flex flex-col justify-between rounded-[28px] border-2 border-[#C69C4B]/50 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#C69C4B] hover:shadow-xl cursor-pointer"
          >
            <div>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF6EE] border border-[#C69C4B]/40 text-[#8C6422] group-hover:bg-[#4A2E1B] group-hover:text-[#E5C271] transition">
                <BookOpen className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-extrabold text-[#3D2716]">
                {isAr ? 'الوضع العادي' : 'Normal Mode'}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#6E4D36]">
                {isAr
                  ? 'لوحة التقييم الكاملة مع المصحف المصري الملون بالتجويد، التسميع والمراجعة والجزء الحالي والجديد.'
                  : 'Classic full workspace with 15-line Tajweed Misri Mushaf, Tanbeeh/Talqeen tally, Ahkaam & full export.'}
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#C69C4B]/20 pt-4 text-xs font-extrabold text-[#4A2E1B]">
              <span>{isAr ? 'فتح الوضع العادي' : 'Open Normal Mode'}</span>
              <ArrowRight className="h-4 w-4 text-[#C69C4B] transition group-hover:translate-x-1" />
            </div>
          </button>

          {/* 2. Online Mode */}
          <button
            type="button"
            onClick={() => onSelectMode('online')}
            className="group flex flex-col justify-between rounded-[28px] border-2 border-[#C69C4B] bg-gradient-to-b from-white to-[#FAF6EE] p-6 text-left shadow-md transition hover:-translate-y-1 hover:shadow-xl cursor-pointer"
          >
            <div>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4A2E1B] text-[#E5C271] shadow-xs">
                <MonitorPlay className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-extrabold text-[#3D2716]">
                {isAr ? 'وضع التدريس عن بُعد' : 'Online Mode'}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#6E4D36]">
                {isAr
                  ? 'مصحف ملء الشاشة مع زر تحريك يمين/يسار لمشاركة الشاشة، ومعاينة نقاط التنبيه والتلقين بالأسفل، ولوحة تقييم مخفية بالزاوية.'
                  : 'Quran full-screen with Left/Right shift for screen-sharing, bottom Tanbeeh/Talqeen dots preview, and toggleable upper marking panel.'}
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#C69C4B]/25 pt-4 text-xs font-extrabold text-[#4A2E1B]">
              <span>{isAr ? 'فتح الوضع عن بُعد' : 'Open Online Mode'}</span>
              <ArrowRight className="h-4 w-4 text-[#C69C4B] transition group-hover:translate-x-1" />
            </div>
          </button>

          {/* 3. Settings */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="group flex flex-col justify-between rounded-[28px] border-2 border-[#C69C4B]/45 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-[#C69C4B] hover:shadow-xl cursor-pointer"
          >
            <div>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF6EE] border border-[#C69C4B]/40 text-[#8C6422] group-hover:bg-[#4A2E1B] group-hover:text-[#E5C271] transition">
                <Settings className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-extrabold text-[#3D2716]">
                {isAr ? 'الإعدادات' : 'Settings'}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#6E4D36]">
                {isAr
                  ? 'تبديل الوضع الداكن وتغيير اللغة بين العربية (بخط الكنز) والإنجليزية.'
                  : 'Switch Dark Mode on/off and change interface language between English and Arabic (Al Kanz font).'}
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#C69C4B]/20 pt-4 text-xs font-extrabold text-[#4A2E1B]">
              <span>{isAr ? 'فتح الإعدادات' : 'Open Settings'}</span>
              <ArrowRight className="h-4 w-4 text-[#C69C4B] transition group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </div>

      <div className="text-center text-[11px] font-semibold text-[#8D6E63]">
        {isAr ? 'ترتيل ديسك — أدوات المراجعة ولوحة التقارير' : 'Tarteel Desk — Revision Tools & Reporting Dashboard'}
      </div>
    </div>
  );
}
