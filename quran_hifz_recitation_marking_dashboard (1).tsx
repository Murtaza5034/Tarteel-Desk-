import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Trash2,
  User,
  UserPlus,
  Calendar,
  Layers,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  X,
  FileText,
  Highlighter,
  RotateCcw,
  History,
  Save,
  Download,
  Printer,
  Keyboard,
  Search,
  LogOut,
  Database,
  RefreshCw,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
  BellRing,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Settings,
  PanelLeft,
  PanelRight,
  AlignCenter,
  MonitorPlay,
  SlidersHorizontal,
  Clock,
  Play,
  Pause,
  MapPin,
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Link,
  FlipHorizontal2,
  Move,
  PictureInPicture2,
  Volume2,
  VolumeX
} from 'lucide-react';
import { api, TeacherUser, WorkspaceData } from './src/api';
import TarteelDeskLogo from './src/components/TarteelDeskLogo';
import TajweedPdfMushaf from './src/components/TajweedPdfMushaf';
import MarkedArabicWord from './src/components/MarkedArabicWord';
import { splitArabicAerabClusters } from './src/utils/arabicAerab';
import { formatCityClock, formatDurationHMS, getEffectiveTimezone, resolveCityById } from './src/utils/clockCities';

// Convert Quran.com Tajweed <rule class=...> markup into safe <span class="tj-...">
const formatTajweedHtml = (raw?: string): string | null => {
  if (!raw) return null;
  return raw
    .replace(/<rule\s+class=["']?([a-zA-Z0-9_-]+)["']?\s*>/g, '<span class="tj-$1">')
    .replace(/<\/rule>/g, '</span>');
};

// Standard 15-Line Misri Mushaf Juz Start & End Pages (1–30)
const JUZ_DATA = [
  { juz: 1, name: 'Alif Lam Meem (الم)', startPage: 1, endPage: 21 },
  { juz: 2, name: 'Sayaqool (سيقول)', startPage: 22, endPage: 41 },
  { juz: 3, name: 'Tilkal Rusul (تلك الرسل)', startPage: 42, endPage: 61 },
  { juz: 4, name: 'Lan Tanaloo (لن تنالوا)', startPage: 62, endPage: 81 },
  { juz: 5, name: 'Wal Muhsanat (والمحصنات)', startPage: 82, endPage: 101 },
  { juz: 6, name: 'La Yuhibbullah (لا يحب الله)', startPage: 102, endPage: 121 },
  { juz: 7, name: 'Wa Iza Samiu (وإذا سمعوا)', startPage: 122, endPage: 141 },
  { juz: 8, name: 'Wa Lau Annana (ولو أننا)', startPage: 142, endPage: 161 },
  { juz: 9, name: 'Qalal Mala (قال الملأ)', startPage: 162, endPage: 181 },
  { juz: 10, name: 'Wa Alamu (واعلموا)', startPage: 182, endPage: 201 },
  { juz: 11, name: 'Yataziroon (يعتذرون)', startPage: 202, endPage: 221 },
  { juz: 12, name: 'Wa Ma Min Dabbah (وما من دابة)', startPage: 222, endPage: 241 },
  { juz: 13, name: 'Wa Ma Ubarriu (وما أبرئ)', startPage: 242, endPage: 261 },
  { juz: 14, name: 'Rubama (ربما)', startPage: 262, endPage: 281 },
  { juz: 15, name: 'Subhanallazi (سبحان الذي)', startPage: 282, endPage: 301 },
  { juz: 16, name: 'Qala Alam (قال ألم)', startPage: 302, endPage: 321 },
  { juz: 17, name: 'Iqtaraba (اقترب)', startPage: 322, endPage: 341 },
  { juz: 18, name: 'Qad Aflaha (قد أفلح)', startPage: 342, endPage: 361 },
  { juz: 19, name: 'Wa Qalallazina (وقال الذين)', startPage: 362, endPage: 381 },
  { juz: 20, name: 'Amman Khalaqa (أمن خلق)', startPage: 382, endPage: 401 },
  { juz: 21, name: 'Utlu Ma Uhiya (اتل ما أوحي)', startPage: 402, endPage: 421 },
  { juz: 22, name: 'Wa Man Yaqnut (ومن يقنت)', startPage: 422, endPage: 441 },
  { juz: 23, name: 'Wa Mali (وما لي)', startPage: 442, endPage: 461 },
  { juz: 24, name: 'Faman Azlamu (فمن أظلم)', startPage: 462, endPage: 481 },
  { juz: 25, name: 'Ilayhi Yuraddu (إليه يرد)', startPage: 482, endPage: 501 },
  { juz: 26, name: 'Ha Meem (حم)', startPage: 502, endPage: 521 },
  { juz: 27, name: 'Qala Fama Khatbukum (قال فما خطبكم)', startPage: 522, endPage: 541 },
  { juz: 28, name: 'Qad Samiallah (قد سمع الله)', startPage: 542, endPage: 561 },
  { juz: 29, name: 'Tabarakallazi (تبارك الذي)', startPage: 562, endPage: 581 },
  { juz: 30, name: 'Amma Yatasaaloon (عم يتساءلون)', startPage: 582, endPage: 604 }
];

// All 114 Surahs with Authentic Misri Mushaf Starting Page Numbers
const SURAH_LIST = [
  { number: 1, name: 'Al-Fatiha', arabic: 'الفاتحة', page: 1 },
  { number: 2, name: 'Al-Baqarah', arabic: 'البقرة', page: 2 },
  { number: 3, name: 'Aal-E-Imran', arabic: 'آل عمران', page: 50 },
  { number: 4, name: 'An-Nisa', arabic: 'النساء', page: 77 },
  { number: 5, name: 'Al-Maidah', arabic: 'المائدة', page: 106 },
  { number: 6, name: 'Al-Anam', arabic: 'الأنعام', page: 128 },
  { number: 7, name: 'Al-Araf', arabic: 'الأعراف', page: 151 },
  { number: 8, name: 'Al-Anfal', arabic: 'الأنفال', page: 177 },
  { number: 9, name: 'At-Tawbah', arabic: 'التوبة', page: 187 },
  { number: 10, name: 'Yunus', arabic: 'يونس', page: 208 },
  { number: 11, name: 'Hud', arabic: 'هود', page: 221 },
  { number: 12, name: 'Yusuf', arabic: 'يوسف', page: 235 },
  { number: 13, name: 'Ar-Rad', arabic: 'الرعد', page: 249 },
  { number: 14, name: 'Ibrahim', arabic: 'إبراهيم', page: 255 },
  { number: 15, name: 'Al-Hijr', arabic: 'الحجر', page: 262 },
  { number: 16, name: 'An-Nahl', arabic: 'النحل', page: 267 },
  { number: 17, name: 'Al-Isra', arabic: 'الإسراء', page: 282 },
  { number: 18, name: 'Al-Kahf', arabic: 'الكهف', page: 293 },
  { number: 19, name: 'Maryam', arabic: 'مريم', page: 305 },
  { number: 20, name: 'Ta-Ha', arabic: 'طه', page: 312 },
  { number: 21, name: 'Al-Anbiya', arabic: 'الأنبياء', page: 322 },
  { number: 22, name: 'Al-Hajj', arabic: 'الحج', page: 332 },
  { number: 23, name: 'Al-Muminun', arabic: 'المؤمنون', page: 342 },
  { number: 24, name: 'An-Nur', arabic: 'النور', page: 350 },
  { number: 25, name: 'Al-Furqan', arabic: 'الفرقان', page: 359 },
  { number: 26, name: 'Ash-Shuara', arabic: 'الشعراء', page: 367 },
  { number: 27, name: 'An-Naml', arabic: 'النمل', page: 377 },
  { number: 28, name: 'Al-Qasas', arabic: 'القصص', page: 385 },
  { number: 29, name: 'Al-Ankabut', arabic: 'العنكبوت', page: 396 },
  { number: 30, name: 'Ar-Rum', arabic: 'الروم', page: 404 },
  { number: 31, name: 'Luqman', arabic: 'لقمان', page: 411 },
  { number: 32, name: 'As-Sajdah', arabic: 'السجدة', page: 415 },
  { number: 33, name: 'Al-Ahzab', arabic: 'الأحزاب', page: 418 },
  { number: 34, name: 'Saba', arabic: 'سبأ', page: 428 },
  { number: 35, name: 'Fatir', arabic: 'فاطر', page: 434 },
  { number: 36, name: 'Ya-Sin', arabic: 'يس', page: 440 },
  { number: 37, name: 'As-Saffat', arabic: 'الصافات', page: 446 },
  { number: 38, name: 'Sad', arabic: 'ص', page: 453 },
  { number: 39, name: 'Az-Zumar', arabic: 'الزمر', page: 458 },
  { number: 40, name: 'Ghafir', arabic: 'غافر', page: 467 },
  { number: 41, name: 'Fussilat', arabic: 'فصلت', page: 477 },
  { number: 42, name: 'Ash-Shura', arabic: 'الشورى', page: 483 },
  { number: 43, name: 'Az-Zukhruf', arabic: 'الزخرف', page: 489 },
  { number: 44, name: 'Ad-Dukhan', arabic: 'الدخان', page: 496 },
  { number: 45, name: 'Al-Jathiyah', arabic: 'الجاثية', page: 499 },
  { number: 46, name: 'Al-Ahqaf', arabic: 'الأحقاف', page: 502 },
  { number: 47, name: 'Muhammad', arabic: 'محمد', page: 507 },
  { number: 48, name: 'Al-Fath', arabic: 'الفتح', page: 511 },
  { number: 49, name: 'Al-Hujurat', arabic: 'الحجرات', page: 515 },
  { number: 50, name: 'Qaf', arabic: 'ق', page: 518 },
  { number: 51, name: 'Adh-Dhariyat', arabic: 'الذاريات', page: 520 },
  { number: 52, name: 'At-Tur', arabic: 'الطور', page: 523 },
  { number: 53, name: 'An-Najm', arabic: 'النجم', page: 526 },
  { number: 54, name: 'Al-Qamar', arabic: 'القمر', page: 528 },
  { number: 55, name: 'Ar-Rahman', arabic: 'الرحمن', page: 531 },
  { number: 56, name: 'Al-Waqiah', arabic: 'الواقعة', page: 534 },
  { number: 57, name: 'Al-Hadid', arabic: 'الحديد', page: 537 },
  { number: 58, name: 'Al-Mujadila', arabic: 'المجادلة', page: 542 },
  { number: 59, name: 'Al-Hashr', arabic: 'الحشر', page: 545 },
  { number: 60, name: 'Al-Mumtahanah', arabic: 'الممتحنة', page: 549 },
  { number: 61, name: 'As-Saff', arabic: 'الصف', page: 551 },
  { number: 62, name: 'Al-Jumuah', arabic: 'الجمعة', page: 553 },
  { number: 63, name: 'Al-Munafiqun', arabic: 'المنافقون', page: 554 },
  { number: 64, name: 'At-Taghabun', arabic: 'التغابن', page: 556 },
  { number: 65, name: 'At-Talaq', arabic: 'الطلاق', page: 558 },
  { number: 66, name: 'At-Tahrim', arabic: 'التحريم', page: 560 },
  { number: 67, name: 'Al-Mulk', arabic: 'الملك', page: 562 },
  { number: 68, name: 'Al-Qalam', arabic: 'القلم', page: 564 },
  { number: 69, name: 'Al-Haqqah', arabic: 'الحاقة', page: 566 },
  { number: 70, name: 'Al-Maarij', arabic: 'المعارج', page: 568 },
  { number: 71, name: 'Nuh', arabic: 'نوح', page: 570 },
  { number: 72, name: 'Al-Jinn', arabic: 'الجن', page: 572 },
  { number: 73, name: 'Al-Muzzammil', arabic: 'المزمل', page: 574 },
  { number: 74, name: 'Al-Muddaththir', arabic: 'المدثر', page: 575 },
  { number: 75, name: 'Al-Qiyamah', arabic: 'القيامة', page: 577 },
  { number: 76, name: 'Al-Insan', arabic: 'الإنسان', page: 578 },
  { number: 77, name: 'Al-Mursalat', arabic: 'المرسلات', page: 580 },
  { number: 78, name: 'An-Naba', arabic: 'النبأ', page: 582 },
  { number: 79, name: 'An-Naziat', arabic: 'النازعات', page: 583 },
  { number: 80, name: 'Abasa', arabic: 'عبس', page: 585 },
  { number: 81, name: 'At-Takwir', arabic: 'التكوير', page: 586 },
  { number: 82, name: 'Al-Infitar', arabic: 'الانفطار', page: 587 },
  { number: 83, name: 'Al-Mutaffifin', arabic: 'المطففين', page: 587 },
  { number: 84, name: 'Al-Inshiqaq', arabic: 'الانشقاق', page: 589 },
  { number: 85, name: 'Al-Buruj', arabic: 'البروج', page: 590 },
  { number: 86, name: 'At-Tariq', arabic: 'الطارق', page: 591 },
  { number: 87, name: 'Al-Ala', arabic: 'الأعلى', page: 591 },
  { number: 88, name: 'Al-Ghashiyah', arabic: 'الغاشية', page: 592 },
  { number: 89, name: 'Al-Fajr', arabic: 'الفجر', page: 593 },
  { number: 90, name: 'Al-Balad', arabic: 'البلد', page: 594 },
  { number: 91, name: 'Ash-Shams', arabic: 'الشمس', page: 595 },
  { number: 92, name: 'Al-Layl', arabic: 'الليل', page: 595 },
  { number: 93, name: 'Ad-Duhaa', arabic: 'الضحى', page: 596 },
  { number: 94, name: 'Ash-Sharh', arabic: 'الشرح', page: 596 },
  { number: 95, name: 'At-Tin', arabic: 'التين', page: 597 },
  { number: 96, name: 'Al-Alaq', arabic: 'العلق', page: 597 },
  { number: 97, name: 'Al-Qadr', arabic: 'القدر', page: 598 },
  { number: 98, name: 'Al-Bayyinah', arabic: 'البينة', page: 598 },
  { number: 99, name: 'Az-Zalzalah', arabic: 'الزلزلة', page: 599 },
  { number: 100, name: 'Al-Adiyat', arabic: 'العاديات', page: 599 },
  { number: 101, name: 'Al-Qariah', arabic: 'القارعة', page: 600 },
  { number: 102, name: 'At-Takathur', arabic: 'التكاثر', page: 600 },
  { number: 103, name: 'Al-Asr', arabic: 'العصر', page: 601 },
  { number: 104, name: 'Al-Humazah', arabic: 'الهمزة', page: 601 },
  { number: 105, name: 'Al-Fil', arabic: 'الفيل', page: 601 },
  { number: 106, name: 'Quraysh', arabic: 'قريش', page: 602 },
  { number: 107, name: 'Al-Maun', arabic: 'الماعون', page: 602 },
  { number: 108, name: 'Al-Kawthar', arabic: 'الكوثر', page: 602 },
  { number: 109, name: 'Al-Kafirun', arabic: 'الكافرون', page: 603 },
  { number: 110, name: 'An-Nasr', arabic: 'النصر', page: 603 },
  { number: 111, name: 'Al-Masad', arabic: 'المسد', page: 603 },
  { number: 112, name: 'Al-Ikhlas', arabic: 'الإخلاص', page: 604 },
  { number: 113, name: 'Al-Falaq', arabic: 'الفلق', page: 604 },
  { number: 114, name: 'An-Nas', arabic: 'الناس', page: 604 }
];

// Fallback authentic Misri Mushaf pages for offline resilience
const FALLBACK_PAGES = {
  1: {
    number: 1,
    surahs: {
      1: {
        number: 1,
        name: 'سُورَةُ ٱلْفَاتِحَةِ',
        englishName: 'Al-Fatiha',
        revelationType: 'Meccan',
        numberOfAyahs: 7
      }
    },
    ayahs: [
      { number: 1, numberInSurah: 1, juz: 1, surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha' }, text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' },
      { number: 2, numberInSurah: 2, juz: 1, surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha' }, text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ' },
      { number: 3, numberInSurah: 3, juz: 1, surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha' }, text: 'ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' },
      { number: 4, numberInSurah: 4, juz: 1, surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha' }, text: 'مَٰلِكِ يَوْمِ ٱلدِّينِ' },
      { number: 5, numberInSurah: 5, juz: 1, surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha' }, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
      { number: 6, numberInSurah: 6, juz: 1, surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha' }, text: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ' },
      { number: 7, numberInSurah: 7, juz: 1, surah: { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha' }, text: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ' }
    ]
  },
  2: {
    number: 2,
    surahs: {
      2: {
        number: 2,
        name: 'سُورَةُ البَقَرَةِ',
        englishName: 'Al-Baqarah',
        revelationType: 'Medinan',
        numberOfAyahs: 286
      }
    },
    ayahs: [
      { number: 8, numberInSurah: 1, juz: 1, surah: { number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqarah' }, text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ الٓمٓ' },
      { number: 9, numberInSurah: 2, juz: 1, surah: { number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqarah' }, text: 'ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ' },
      { number: 10, numberInSurah: 3, juz: 1, surah: { number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqarah' }, text: 'ٱلَّذِينَ يُؤْمِنُونَ بِٱلْغَيْبِ وَيُقِيمُونَ ٱلصَّلَوٰةَ وَمِمَّا رَزَقْنَٰهُمْ يُنفِقُونَ' },
      { number: 11, numberInSurah: 4, juz: 1, surah: { number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqarah' }, text: 'وَٱلَّذِينَ يُؤْمِنُونَ بِمَآ أُنزِلَ إِلَيْكَ وَمَآ أُنزِلَ مِن قَبْلِكَ وَبِٱلْءَاخِرَةِ هُمْ يُوقِنُونَ' },
      { number: 12, numberInSurah: 5, juz: 1, surah: { number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqarah' }, text: 'أُو۟لَٰٓئِكَ عَلَىٰ هُدًى مِّن رَّبِّهِمْ ۖ وَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ' }
    ]
  }
};

// Comprehensive Tajweed Ahkaam & Makharij al-Huruf Options (Arabic Text)
const AHKAAM_AND_MAKHARIJ_OPTIONS = [
  // Tajweed Ahkaam
  { id: 'harakat', label: 'حركات', category: 'أحكام التجويد', keywords: 'harakat' },
  { id: 'ghunnah', label: 'غنة', category: 'أحكام التجويد', keywords: 'ghunnah' },
  { id: 'ikhfa', label: 'إخفاء', category: 'أحكام التجويد', keywords: 'ikhfa' },
  { id: 'idgham_ghunnah', label: 'إدغام بغنة', category: 'أحكام التجويد', keywords: 'idgham with ghunnah' },
  { id: 'idgham_no_ghunnah', label: 'إدغام بلا غنة', category: 'أحكام التجويد', keywords: 'idgham without ghunnah' },
  { id: 'iqlab', label: 'إقلاب', category: 'أحكام التجويد', keywords: 'iqlab' },
  { id: 'izhar', label: 'إظهار حلقي', category: 'أحكام التجويد', keywords: 'izhar halqi' },
  { id: 'qalqalah', label: 'قلقلة', category: 'أحكام التجويد', keywords: 'qalqalah' },
  { id: 'madd_asli', label: 'مد أصلي', category: 'أحكام التجويد', keywords: 'madd asli' },
  { id: 'madd_muttasil', label: 'مد متصل', category: 'أحكام التجويد', keywords: 'madd muttasil' },
  { id: 'madd_munfasil', label: 'مد منفصل', category: 'أحكام التجويد', keywords: 'madd munfasil' },
  { id: 'madd_lazim', label: 'مد لازم', category: 'أحكام التجويد', keywords: 'madd lazim' },
  { id: 'tafkheem', label: 'تفخيم وترقيق', category: 'أحكام التجويد', keywords: 'tafkheem tarqeeq' },
  { id: 'shaddah', label: 'تشديد', category: 'أحكام التجويد', keywords: 'shaddah tashdeed' },
  { id: 'waqf', label: 'وقف وابتداء', category: 'أحكام التجويد', keywords: 'waqf ibtida' },
  { id: 'hamzat_wasl', label: 'همزة الوصل', category: 'أحكام التجويد', keywords: 'hamzat al-wasl' },
  // Makharij al-Huruf
  { id: 'makhraj_jawf', label: 'الجوف (مد)', category: 'مخارج الحروف', keywords: 'makhraj al-jawf' },
  { id: 'makhraj_halq_aqsa', label: 'أقصى الحلق (ء هـ)', category: 'مخارج الحروف', keywords: 'makhraj aqsa al-halq' },
  { id: 'makhraj_halq_wasat', label: 'وسط الحلق (ع ح)', category: 'مخارج الحروف', keywords: 'makhraj wasat al-halq' },
  { id: 'makhraj_halq_adna', label: 'أدنى الحلق (غ خ)', category: 'مخارج الحروف', keywords: 'makhraj adna al-halq' },
  { id: 'makhraj_lisan_qaf_kaf', label: 'أقصى اللسان (ق ك)', category: 'مخارج الحروف', keywords: 'makhraj aqsa al-lisan' },
  { id: 'makhraj_lisan_shajariyah', label: 'وسط اللسان (ج ش ي)', category: 'مخارج الحروف', keywords: 'makhraj wasat al-lisan' },
  { id: 'makhraj_lisan_dhad', label: 'حافة اللسان (ض)', category: 'مخارج الحروف', keywords: 'makhraj hafat al-lisan' },
  { id: 'makhraj_lisan_lam_nun_ra', label: 'طرف اللسان (ل ن ر)', category: 'مخارج الحروف', keywords: 'makhraj taraf al-lisan' },
  { id: 'makhraj_lisan_nitiyyah', label: 'النطعية (ط د ت)', category: 'مخارج الحروف', keywords: 'makhraj nitiyyah' },
  { id: 'makhraj_lisan_safir', label: 'الصفير (ص ز س)', category: 'مخارج الحروف', keywords: 'makhraj safiriyah' },
  { id: 'makhraj_lisan_lithawiyah', label: 'اللثوية (ظ ذ ث)', category: 'مخارج الحروف', keywords: 'makhraj lithawiyah' },
  { id: 'makhraj_shafatayn', label: 'الشفتان (ف و ب م)', category: 'مخارج الحروف', keywords: 'makhraj ash-shafatayn' },
  { id: 'makhraj_khayshum', label: 'الخيشوم (غنة)', category: 'مخارج الحروف', keywords: 'makhraj al-khayshum' }
];

const MARKING_MODES = ['Tasmee', 'Murajah', 'Juz Hali', 'Jadeed'];

const DEFAULT_STUDENTS: string[] = [];

// Convert Western digits to Arabic-Indic numerals
const toArabicDigits = (num) => {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((d) => arabicDigits[parseInt(d, 10)] ?? d)
    .join('');
};

// Format ISO YYYY-MM-DD to DD/MM/YYYY as shown in reference sheet (07/12/2026)
const formatDisplayDate = (isoDate) => {
  if (!isoDate) return '07/12/2026';
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
};

// Find Juz info for a given Mushaf page (1–604)
const getJuzForPage = (pageNum) => {
  const found = JUZ_DATA.find((j) => pageNum >= j.startPage && pageNum <= j.endPage);
  return found || JUZ_DATA[0];
};

// Helper for dot color rule:
// 1–3 dots = Blue (#2563EB), Above 3 dots (4+) = Red (#DC2626)
const getDotColorHex = (count) => {
  if (count > 3) return '#DC2626'; // Red above 3 dots
  return '#2563EB'; // Blue for 1-3 dots
};

interface HifzDashboardProps {
  teacher?: TeacherUser;
  initialWorkspace?: WorkspaceData;
  studioMode?: 'normal' | 'online';
  language?: 'en' | 'ar';
  clockCityId?: string;
  clockTimezone?: string;
  onOpenSettings?: () => void;
  onSwitchMode?: () => void;
  onLogout?: () => void;
}

export default function App({
  teacher,
  initialWorkspace,
  studioMode = 'normal',
  language = 'en',
  clockCityId,
  clockTimezone,
  onOpenSettings,
  onSwitchMode,
  onLogout,
}: HifzDashboardProps) {
  const isAr = language === 'ar';
  const draft = initialWorkspace?.draftState || {};

  // 1. Student Roster State (Persisted in local SQLite vault per teacher)
  const [studentList, setStudentList] = useState<string[]>(() => {
    if (Array.isArray(initialWorkspace?.studentList)) {
      return initialWorkspace.studentList;
    }
    try {
      const saved = localStorage.getItem('hifz_student_roster_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newStudentInput, setNewStudentInput] = useState('');
  const [showAddStudentBox, setShowAddStudentBox] = useState(false);

const getTodayLocalDateStr = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

  // Active Student & Session Header State
  const [studentName, setStudentName] = useState<string>(
    draft.studentName ||
      (Array.isArray(initialWorkspace?.studentList) && initialWorkspace.studentList[0]) ||
      ''
  );
  const [sessionDate, setSessionDate] = useState<string>(() => getTodayLocalDateStr());
  const [markingMode, setMarkingMode] = useState<string>(draft.markingMode || 'Tasmee'); // Murajah | Tasmee | Juz Hali | Jadeed
  const [selectedJuz, setSelectedJuz] = useState<number>(draft.selectedJuz || 1);
  const [selectedSurah, setSelectedSurah] = useState<number>(draft.selectedSurah || 1);
  const [juzHaliBlockSize, setJuzHaliBlockSize] = useState<number>(draft.juzHaliBlockSize || 10);
  const [juzHaliStartPage, setJuzHaliStartPage] = useState<number>(draft.juzHaliStartPage || 1);
  const [juzHaliUseCustom, setJuzHaliUseCustom] = useState<boolean>(Boolean(draft.juzHaliUseCustom));
  const [juzHaliEndPage, setJuzHaliEndPage] = useState<number>(draft.juzHaliEndPage || 10);
  const [jadeedFromAyat, setJadeedFromAyat] = useState<number>(draft.jadeedFromAyat || 1);
  const [jadeedToAyat, setJadeedToAyat] = useState<number>(draft.jadeedToAyat || 7);

  // 2. Mushaf Page & Navigation State
  const [currentPage, setCurrentPage] = useState<number>(draft.currentPage || 1);
  const [pageInput, setPageInput] = useState<string>(String(draft.currentPage || 1));
  const [pageData, setPageData] = useState(null);
  const [mushafLines, setMushafLines] = useState<any[] | null>(null);
  const [mushafZoom, setMushafZoom] = useState<number>(100);
  const [mushafEdition, setMushafEdition] = useState<'misri' | 'tajweed-pdf'>(() => {
    try {
      const saved = localStorage.getItem('hifz_mushaf_edition_v1');
      if (saved === 'misri' || saved === 'tajweed-pdf') return saved;
    } catch {}
    return 'tajweed-pdf';
  });
  useEffect(() => {
    try {
      localStorage.setItem('hifz_mushaf_edition_v1', mushafEdition);
    } catch {}
  }, [mushafEdition]);
  const [mushafHidden, setMushafHidden] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [quranFullscreen, setQuranFullscreen] = useState<boolean>(
    () => studioMode === 'online' || (draft.markingMode || 'Tasmee') === 'Tasmee'
  );
  const [onlineQuranAlign, setOnlineQuranAlign] = useState<'left' | 'center' | 'right'>('center');
  const [onlineMarkingOpen, setOnlineMarkingOpen] = useState<boolean>(false);
  const [onlineAhkaamOpen, setOnlineAhkaamOpen] = useState<boolean>(false);
  const [fullscreenJuzMenuOpen, setFullscreenJuzMenuOpen] = useState<boolean>(false);
  const fullscreenJuzMenuRef = useRef<HTMLDivElement | null>(null);
  const [clockNow, setClockNow] = useState<Date>(() => new Date());
  const [classTimerSeconds, setClassTimerSeconds] = useState<number>(0);
  const [classTimerRunning, setClassTimerRunning] = useState<boolean>(false);
  const mushafStageRef = useRef<HTMLDivElement | null>(null);
  const mushafCardRef = useRef<HTMLDivElement | null>(null);
  const fullscreenStageRowRef = useRef<HTMLDivElement | null>(null);
  const pipFrameRef = useRef<HTMLDivElement | null>(null);
  const [pipStream, setPipStream] = useState<MediaStream | null>(null);
  const [pipFitMode, setPipFitMode] = useState<'contain' | 'cover'>('contain');
  const [pipFloating, setPipFloating] = useState<boolean>(false);
  const [pipMicMuted, setPipMicMuted] = useState<boolean>(false);
  const [pipVideoPaused, setPipVideoPaused] = useState<boolean>(false);
  const [pipCallEnded, setPipCallEnded] = useState<boolean>(false);
  const [pipZoom, setPipZoom] = useState<number>(1);
  const [pipMirrored, setPipMirrored] = useState<boolean>(false);
  const [pipEmbedUrl, setPipEmbedUrl] = useState<string>('');
  const [pipEmbedInput, setPipEmbedInput] = useState<string>('');
  const [pipEmbedActive, setPipEmbedActive] = useState<boolean>(false);
  const [pipUrlMode, setPipUrlMode] = useState<boolean>(false);
  const [pipFloatPos, setPipFloatPos] = useState<{ x: number; y: number }>({ x: 24, y: 84 });
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipFloatVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const misriHoverTimerRef = useRef<number | null>(null);
  const [hoveredMisriWord, setHoveredMisriWord] = useState<{
    wordKey: string;
    ayah: any;
    wordIdx: number;
    text: string;
    surah: string;
    ayahNum: number;
    x: number;
    y: number;
    bottomY: number;
  } | null>(null);
  const [mushafStageSize, setMushafStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [mushafNaturalSize, setMushafNaturalSize] = useState<{ w: number; h: number }>({ w: 545, h: 700 });
  const [pageTurnDir, setPageTurnDir] = useState<'next' | 'prev'>('next');
  const prevPageRef = useRef<number>(draft.currentPage || 1);
  const [murajahQuestion, setMurajahQuestion] = useState<{
    juz: number;
    page: number;
    surahNumber: number;
    surahName: string;
    surahArabic: string;
    ayahNumber: number;
    verseKey: string;
    openingWords: string;
  } | null>(null);
  const [loadingMurajahQ, setLoadingMurajahQ] = useState(false);
  const [murajahAskedCount, setMurajahAskedCount] = useState(0);
  const [highlightedQuestionVerseKey, setHighlightedQuestionVerseKey] = useState<string | null>(null);
  const askedMurajahByJuzRef = useRef<Record<number, Set<string>>>({});
  const [loadingPage, setLoadingPage] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  // 3. Marking State Per Page: { [pageNumber]: { tanbeeh: number, tanbeehVerified: boolean, talqeen: number, talqeenVerified: boolean } }
  // Page-level Tanbeeh & Talqeen tally (start clean with no sample markings)
  const [pageEvaluations, setPageEvaluations] = useState(
    draft.pageEvaluations || {}
  );

  // Active row focused for keyboard +/- and Mushaf word clicks ('tanbeeh' | 'talqeen')
  const [activeRowFocus, setActiveRowFocus] = useState('tanbeeh');

  // Word highlights on Mushaf: { [`${page}-${ayahNum}-${wordIdx}`]: { type: 'tanbeeh' | 'talqeen', word: string, mistakeId: string } }
  const [markedWords, setMarkedWords] = useState(draft.markedWords || {});

  // 4. Mistake Words, Aerab & Multi-Select Tajweed Ahkaam / Makharij
  const [mistakeWordInput, setMistakeWordInput] = useState('');
  const [selectedAhkaam, setSelectedAhkaam] = useState<string[]>([]);
  const [ahkaamDropdownOpen, setAhkaamDropdownOpen] = useState(false);
  const [ahkaamSearch, setAhkaamSearch] = useState('');

  // Recorded Mistake Logs (start clean with no sample words)
  const [mistakeLogs, setMistakeLogs] = useState(
    draft.mistakeLogs || []
  );

  // 5. Saved Session History (Persisted in local SQLite vault per teacher)
  const [savedSessions, setSavedSessions] = useState<any[]>(() => {
    if (Array.isArray(initialWorkspace?.savedSessions)) {
      return initialWorkspace.savedSessions;
    }
    try {
      const saved = localStorage.getItem('hifz_marking_sessions_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [studentWorkspaces, setStudentWorkspaces] = useState<Record<string, any>>(
    () => draft.studentWorkspaces || {}
  );
  const [historyFilterMode, setHistoryFilterMode] = useState<'student' | 'all'>('student');
  const [syncStatus, setSyncStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
  const [whatsappFormat, setWhatsappFormat] = useState<'png' | 'pdf'>('png');
  const [whatsappPngReady, setWhatsappPngReady] = useState(false);
  const [whatsappBusy, setWhatsappBusy] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const dropdownRef = useRef(null);
  const reportSheetRef = useRef(null);
  const clearedSessionBackupRef = useRef<{
    pageEvaluations: any;
    markedWords: any;
    mistakeLogs: any[];
    highlightedQuestionVerseKey: string | null;
    mistakeWordInput: string;
  } | null>(null);

  const isFirstStudentsSync = useRef(true);
  const isFirstDraftSync = useRef(true);

  // Sync student roster to local SQLite vault
  useEffect(() => {
    if (isFirstStudentsSync.current) {
      isFirstStudentsSync.current = false;
      return;
    }
    if (!teacher) return;
    setSyncStatus('saving');
    api
      .saveStudents(studentList)
      .then(() => setSyncStatus('saved'))
      .catch(() => setSyncStatus('error'));
  }, [studentList, teacher]);

  // Debounced auto-save of live marking state to local SQLite vault
  useEffect(() => {
    if (isFirstDraftSync.current) {
      isFirstDraftSync.current = false;
      return;
    }
    if (!teacher) return;
    setSyncStatus('saving');
    const timer = setTimeout(() => {
      api
        .saveDraft({
          studentName,
          sessionDate,
          markingMode,
          selectedJuz,
          selectedSurah,
          juzHaliBlockSize,
          juzHaliStartPage,
          juzHaliUseCustom,
          juzHaliEndPage,
          jadeedFromAyat,
          jadeedToAyat,
          currentPage,
          pageEvaluations,
          markedWords,
          mistakeLogs,
          studentWorkspaces,
        })
        .then(() => setSyncStatus('saved'))
        .catch(() => setSyncStatus('error'));
    }, 500);
    return () => clearTimeout(timer);
  }, [
    teacher,
    studentName,
    sessionDate,
    markingMode,
    selectedJuz,
    selectedSurah,
    juzHaliBlockSize,
    juzHaliStartPage,
    juzHaliUseCustom,
    juzHaliEndPage,
    jadeedFromAyat,
    jadeedToAyat,
    currentPage,
    pageEvaluations,
    markedWords,
    mistakeLogs,
    studentWorkspaces,
  ]);

  // Load Google Fonts for Misri Mushaf Uthmani calligraphy
  useEffect(() => {
    const linkId = 'misri-mushaf-calligraphy-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Scheherazade+New:wght@400;600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Close Ahkaam multi-select dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAhkaamDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  // Sync browser Fullscreen state & provide toggle helper
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-start class timer when Quran Full Screen opens; pause when it closes
  useEffect(() => {
    if (quranFullscreen) {
      setClockNow(new Date());
      setClassTimerRunning(true);
    } else {
      setClassTimerRunning(false);
    }
  }, [quranFullscreen]);

  // Tick live city clock every second while Quran Full Screen is open
  useEffect(() => {
    if (!quranFullscreen) return;
    const id = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [quranFullscreen]);

  // Tick class duration timer every second while running in Quran Full Screen
  useEffect(() => {
    if (!quranFullscreen || !classTimerRunning) return;
    const id = window.setInterval(() => {
      setClassTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [quranFullscreen, classTimerRunning]);

  // Close full-screen Juz dropdown when exiting full screen or clicking outside
  useEffect(() => {
    if (!quranFullscreen) {
      setFullscreenJuzMenuOpen(false);
    }
  }, [quranFullscreen]);

  useEffect(() => {
    if (!fullscreenJuzMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        fullscreenJuzMenuRef.current &&
        !fullscreenJuzMenuRef.current.contains(e.target as Node)
      ) {
        setFullscreenJuzMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [fullscreenJuzMenuOpen]);

  // Dynamically measure full-screen Mushaf stage & natural card size for zero-scroll fit
  useEffect(() => {
    if (!quranFullscreen) return;
    const measure = () => {
      const stage = mushafStageRef.current;
      const card = mushafCardRef.current;
      const row = fullscreenStageRowRef.current;
      if (stage) {
        let availW = stage.clientWidth;
        if (
          window.innerWidth >= 768 &&
          studioMode === 'online' &&
          onlineQuranAlign !== 'center' &&
          row
        ) {
          const gapPx = window.innerWidth >= 1024 ? 24 : 16;
          availW = Math.max(280, Math.floor((row.clientWidth - gapPx) / 2));
        }
        setMushafStageSize({ w: availW, h: stage.clientHeight });
      }
      if (card) {
        const w = card.offsetWidth || 545;
        const h = card.offsetHeight || 700;
        setMushafNaturalSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) {
      if (mushafStageRef.current) ro.observe(mushafStageRef.current);
      if (mushafCardRef.current) ro.observe(mushafCardRef.current);
      if (fullscreenStageRowRef.current) ro.observe(fullscreenStageRowRef.current);
    }
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [quranFullscreen, studioMode, onlineQuranAlign, currentPage, mushafLines, mushafEdition]);

  const mushafFullScale = useMemo(() => {
    if (!quranFullscreen) return 1;
    const { w: availW, h: availH } = mushafStageSize;
    const { w: natW, h: natH } = mushafNaturalSize;
    if (!availW || !availH || !natW || !natH) return 1;
    const fitScale = Math.min(availW / natW, availH / natH);
    const ratio =
      mushafZoom <= 100
        ? 0.75 + ((mushafZoom - 70) / 30) * 0.235
        : 0.985 + ((mushafZoom - 100) / 40) * 0.015;
    return Math.max(0.35, fitScale * ratio);
  }, [quranFullscreen, mushafStageSize, mushafNaturalSize, mushafZoom]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen mode is not supported by this browser');
    }
  };

  const startPipCapture = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      showToast(
        language === 'ar'
          ? 'متصفحك لا يدعم التقاط نافذة الفيديو'
          : 'Screen/window capture is not supported in this browser'
      );
      return;
    }
    try {
      // Close any existing OS Picture-in-Picture window so there is never a duplicate 2nd PiP video
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture().catch(() => {});
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
      } catch {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: false,
        });
      }
      if (pipStream) {
        pipStream.getTracks().forEach((t) => t.stop());
      }
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          setPipStream(null);
          setPipFloating(false);
          setPipCallEnded(true);
        };
      }
      setPipEmbedActive(false);
      setPipCallEnded(false);
      setPipVideoPaused(false);
      setPipFloating(false);
      setPipStream(stream);
    } catch (err: any) {
      if (err?.name !== 'AbortError' && err?.name !== 'NotAllowedError') {
        showToast(
          language === 'ar'
            ? 'تعذر التقاط نافذة المكالمة'
            : 'Could not capture video call window'
        );
      }
    }
  };

  const stopPipCapture = (markEnded = false) => {
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    }
    if (pipStream) {
      pipStream.getTracks().forEach((t) => t.stop());
    }
    setPipStream(null);
    setPipFloating(false);
    setPipVideoPaused(false);
    if (pipEmbedActive) {
      setPipEmbedActive(false);
    }
    setPipCallEnded(markEnded);
  };

  const handleTogglePipMic = () => {
    setPipMicMuted((prev) => {
      const next = !prev;
      if (pipStream) {
        pipStream.getAudioTracks().forEach((t) => {
          t.enabled = !next;
        });
      }
      const vid = pipFloating ? pipFloatVideoRef.current : pipVideoRef.current;
      if (vid) {
        vid.muted = next;
      }
      if (next) {
        showToast(
          language === 'ar'
            ? 'تم كتم صوت المكالمة الوارد فقط — اكتم الميكروفون من تطبيق المكالمة لمنع سماع صوتك'
            : 'Incoming call audio muted — mute your own mic inside the call app so others cannot hear you.'
        );
      } else {
        showToast(
          language === 'ar'
            ? 'تم تشغيل صوت المكالمة الوارد'
            : 'Incoming call audio unmuted.'
        );
      }
      return next;
    });
  };

  const handleTogglePipVideo = () => {
    setPipVideoPaused((prev) => {
      const next = !prev;
      if (pipStream) {
        pipStream.getVideoTracks().forEach((t) => {
          t.enabled = !next;
        });
      }
      return next;
    });
  };

  const handleConnectEmbedCall = (rawUrl?: string) => {
    const trimmed = (rawUrl ?? pipEmbedInput).trim();
    if (!trimmed) return;
    if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
      showToast(language === 'ar' ? 'رابط غير آمن' : 'Blocked unsafe call URL');
      return;
    }
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    let safeUrl = '';
    try {
      const parsed = new URL(candidate);
      const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
        showToast(language === 'ar' ? 'يُسمح فقط بروابط HTTPS الآمنة' : 'Only secure HTTPS call links are allowed');
        return;
      }
      safeUrl = parsed.toString();
    } catch {
      showToast(language === 'ar' ? 'الرجاء إدخال رابط مكالمة صحيح' : 'Please enter a valid call URL');
      return;
    }
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    }
    if (pipStream) {
      pipStream.getTracks().forEach((t) => t.stop());
      setPipStream(null);
    }
    setPipEmbedUrl(safeUrl);
    setPipEmbedInput(safeUrl);
    setPipEmbedActive(true);
    setPipCallEnded(false);
    setPipFloating(false);
    setPipUrlMode(false);
  };

  const toggleNativePip = async () => {
    const vid = pipFloating ? pipFloatVideoRef.current : pipVideoRef.current;
    if (!vid || !document.pictureInPictureEnabled) {
      setPipFloating((prev) => !prev);
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await vid.requestPictureInPicture();
      }
    } catch {
      setPipFloating((prev) => !prev);
    }
  };

  useEffect(() => {
    const target = pipFloating ? pipFloatVideoRef.current : pipVideoRef.current;
    if (target) {
      if (target.srcObject !== pipStream) {
        target.srcObject = pipStream;
      }
      if (pipStream) {
        target.play().catch(() => {});
      }
    }
  }, [pipStream, quranFullscreen, onlineQuranAlign, pipFloating]);

  useEffect(() => {
    return () => {
      if (pipStream) {
        pipStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [pipStream]);

  useEffect(() => {
    if (!pipFloating) return;
    const onMove = (e: PointerEvent) => {
      if (!pipDragRef.current) return;
      const dx = e.clientX - pipDragRef.current.startX;
      const dy = e.clientY - pipDragRef.current.startY;
      const maxX = Math.max(12, window.innerWidth - 340);
      const maxY = Math.max(12, window.innerHeight - 220);
      setPipFloatPos({
        x: Math.min(maxX, Math.max(12, pipDragRef.current.origX + dx)),
        y: Math.min(maxY, Math.max(12, pipDragRef.current.origY + dy)),
      });
    };
    const onUp = () => {
      pipDragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [pipFloating]);

  // Fetch Authentic 15-Line Misri Mushaf Page (1–604)
  useEffect(() => {
    if (currentPage !== prevPageRef.current) {
      setPageTurnDir(currentPage > prevPageRef.current ? 'next' : 'prev');
      prevPageRef.current = currentPage;
    }
    let active = true;
    const loadPage = async () => {
      setLoadingPage(true);
      setFetchError(null);
      setMushafLines(null);
      try {
        // 1. Primary: Same-origin backend proxy (works on V-Cloud / restricted firewall PCs)
        let qData: any = null;
        let fallbackCloudData: any = null;

        try {
          const proxyRes = await fetch(`/api/quran/page/${currentPage}`);
          if (proxyRes.ok) {
            const proxyJson = await proxyRes.json();
            if (proxyJson?.source === 'qurancom' && Array.isArray(proxyJson.verses)) {
              qData = { verses: proxyJson.verses };
            } else if (proxyJson?.source === 'alqurancloud' && proxyJson.data) {
              fallbackCloudData = proxyJson.data;
            }
          }
        } catch {}

        // 2. Direct Quran.com API fallback if proxy wasn't available
        if (!qData && !fallbackCloudData) {
          const qRes = await fetch(
            `https://api.quran.com/api/v4/verses/by_page/${currentPage}?words=true&word_fields=text_uthmani,text_uthmani_tajweed,line_number&per_page=50`
          );
          if (qRes.ok) {
            qData = await qRes.json();
          }
        }

        if (qData && active && Array.isArray(qData.verses) && qData.verses.length > 0) {
            const juzNum = getJuzForPage(currentPage).juz;
            const ayahs = qData.verses.map((v: any) => {
              const [sNumStr, aNumStr] = String(v.verse_key || '1:1').split(':');
              const sNum = Number(sNumStr) || 1;
              const aNum = Number(aNumStr) || 1;
              const sMeta = SURAH_LIST.find((s) => s.number === sNum) || SURAH_LIST[0];
              const wordTokens = (v.words || []).filter((w: any) => w.char_type_name === 'word');
              return {
                number: v.id || Number(`${sNum}${String(aNum).padStart(3, '0')}`),
                numberInSurah: aNum,
                juz: v.juz_number || juzNum,
                text: wordTokens.map((w: any) => w.text_uthmani).join(' '),
                surah: {
                  number: sNum,
                  name: `سُورَةُ ${sMeta.arabic}`,
                  englishName: sMeta.name,
                },
                _words: v.words || [],
              };
            });

            // Build exact 15-line Misri Mushaf map (lines 1..15)
            const linesMap = new Map<number, any[]>();
            for (const ayah of ayahs) {
              let wordIdx = 0;
              for (const w of ayah._words) {
                const ln = Number(w.line_number) || 1;
                if (!linesMap.has(ln)) linesMap.set(ln, []);
                if (w.char_type_name === 'word') {
                  linesMap.get(ln)!.push({
                    kind: 'word',
                    ayah,
                    wordIdx,
                    text: w.text_uthmani,
                    tajweedHtml: formatTajweedHtml(w.text_uthmani_tajweed),
                  });
                  wordIdx += 1;
                } else if (w.char_type_name === 'end') {
                  linesMap.get(ln)!.push({
                    kind: 'end',
                    ayah,
                  });
                }
              }
            }

            // Detect Surah headers & Bismillah lines
            const builtLines: any[] = [];
            const sortedLineNums = Array.from(linesMap.keys()).sort((a, b) => a - b);
            const seenSurahsStarting = new Set<number>();

            for (const ln of sortedLineNums) {
              const items = linesMap.get(ln) || [];
              const firstWord = items.find((it) => it.kind === 'word');
              if (
                firstWord &&
                firstWord.ayah.numberInSurah === 1 &&
                firstWord.wordIdx === 0 &&
                !seenSurahsStarting.has(firstWord.ayah.surah.number)
              ) {
                seenSurahsStarting.add(firstWord.ayah.surah.number);
                builtLines.push({
                  kind: 'surah_header',
                  surah: firstWord.ayah.surah,
                });
                if (firstWord.ayah.surah.number !== 1 && firstWord.ayah.surah.number !== 9) {
                  builtLines.push({
                    kind: 'bismillah',
                    surahNumber: firstWord.ayah.surah.number,
                  });
                }
              }
              builtLines.push({
                kind: 'mushaf_line',
                lineNumber: ln,
                items,
              });
            }

            setPageData({ number: currentPage, ayahs });
            setMushafLines(builtLines);
            return;
        }

        if (active && fallbackCloudData) {
          setPageData(fallbackCloudData);
          return;
        }

        // 3. Secondary fallback: alquran.cloud Uthmani page API
        const res = await fetch(`https://api.alquran.cloud/v1/page/${currentPage}/quran-uthmani`);
        if (!res.ok) throw new Error('Network error');
        const data = await res.json();
        if (active && data.code === 200 && data.data) {
          setPageData(data.data);
        } else {
          throw new Error('Invalid response');
        }
      } catch {
        if (active) {
          if (FALLBACK_PAGES[currentPage]) {
            setPageData(FALLBACK_PAGES[currentPage]);
            setFetchError('Offline fallback active (Pages 1–2 available offline)');
          } else {
            setFetchError('Could not fetch page from Quran API. Check internet connection.');
          }
        }
      } finally {
        if (active) setLoadingPage(false);
      }
    };

    loadPage();
    setPageInput(String(currentPage));

    // Automatically sync Juz dropdown when page changes
    const juzObj = getJuzForPage(currentPage);
    setSelectedJuz(juzObj.juz);

    return () => {
      active = false;
    };
  }, [currentPage]);

  // Generate a non-repeating Live Murajah Question from the selected Juz
  const generateMurajahQuestion = useCallback(async (targetJuz: number) => {
    const juzObj = JUZ_DATA.find((j) => j.juz === Number(targetJuz)) || JUZ_DATA[0];
    if (!askedMurajahByJuzRef.current[juzObj.juz]) {
      askedMurajahByJuzRef.current[juzObj.juz] = new Set<string>();
    }
    const askedSet = askedMurajahByJuzRef.current[juzObj.juz];

    setLoadingMurajahQ(true);
    try {
      const pages: number[] = [];
      for (let p = juzObj.startPage; p <= juzObj.endPage; p++) {
        pages.push(p);
      }
      // Shuffle pages randomly
      for (let i = pages.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pages[i], pages[j]] = [pages[j], pages[i]];
      }

      const tryPickFromPages = async (): Promise<boolean> => {
        for (const p of pages) {
          let verses: { verseKey: string; surahNumber: number; ayahNumber: number; text: string }[] = [];
          try {
            const pr = await fetch(`/api/quran/page/${p}`);
            if (pr.ok) {
              const pd = await pr.json();
              if (pd?.source === 'qurancom' && Array.isArray(pd.verses)) {
                verses = pd.verses.map((v: any) => {
                  const [sStr, aStr] = String(v.verse_key || '1:1').split(':');
                  const words = (v.words || [])
                    .filter((w: any) => w.char_type_name === 'word')
                    .map((w: any) => w.text_uthmani);
                  return {
                    verseKey: v.verse_key,
                    surahNumber: Number(sStr) || 1,
                    ayahNumber: Number(aStr) || 1,
                    text: words.join(' '),
                  };
                });
              } else if (pd?.source === 'alqurancloud' && Array.isArray(pd.data?.ayahs)) {
                verses = pd.data.ayahs.map((a: any) => ({
                  verseKey: `${a.surah.number}:${a.numberInSurah}`,
                  surahNumber: a.surah.number,
                  ayahNumber: a.numberInSurah,
                  text: a.text,
                }));
              }
            }
          } catch {}

          if (verses.length === 0) {
            try {
              const r = await fetch(
                `https://api.quran.com/api/v4/verses/by_page/${p}?words=true&word_fields=text_uthmani&per_page=50`
              );
              if (r.ok) {
                const d = await r.json();
                if (Array.isArray(d.verses)) {
                  verses = d.verses.map((v: any) => {
                    const [sStr, aStr] = String(v.verse_key || '1:1').split(':');
                    const words = (v.words || [])
                      .filter((w: any) => w.char_type_name === 'word')
                      .map((w: any) => w.text_uthmani);
                    return {
                      verseKey: v.verse_key,
                      surahNumber: Number(sStr) || 1,
                      ayahNumber: Number(aStr) || 1,
                      text: words.join(' '),
                    };
                  });
                }
              }
            } catch {}
          }

          if (verses.length === 0) {
            try {
              const r2 = await fetch(`https://api.alquran.cloud/v1/page/${p}/quran-uthmani`);
              if (r2.ok) {
                const d2 = await r2.json();
                if (d2.code === 200 && Array.isArray(d2.data?.ayahs)) {
                  verses = d2.data.ayahs.map((a: any) => ({
                    verseKey: `${a.surah.number}:${a.numberInSurah}`,
                    surahNumber: a.surah.number,
                    ayahNumber: a.numberInSurah,
                    text: a.text,
                  }));
                }
              }
            } catch {}
          }

          const unasked = verses.filter((v) => v.text && !askedSet.has(v.verseKey));
          if (unasked.length > 0) {
            const pick = unasked[Math.floor(Math.random() * unasked.length)];
            askedSet.add(pick.verseKey);
            const sMeta = SURAH_LIST.find((s) => s.number === pick.surahNumber) || SURAH_LIST[0];
            const wordArr = pick.text.split(/\s+/).filter(Boolean);
            const opening = wordArr.slice(0, 6).join(' ') + (wordArr.length > 6 ? ' ...' : '');
            setMurajahQuestion({
              juz: juzObj.juz,
              page: p,
              surahNumber: pick.surahNumber,
              surahName: sMeta.name,
              surahArabic: sMeta.arabic,
              ayahNumber: pick.ayahNumber,
              verseKey: pick.verseKey,
              openingWords: opening,
            });
            setMurajahAskedCount(askedSet.size);
            return true;
          }
        }
        return false;
      };

      const found = await tryPickFromPages();
      if (!found) {
        // All verses in this Juz were asked — reset round cleanly
        askedSet.clear();
        setMurajahAskedCount(0);
        await tryPickFromPages();
        showToast(`All questions in Juz ${juzObj.juz} completed — starting fresh round`);
      }
    } finally {
      setLoadingMurajahQ(false);
    }
  }, [showToast]);

  // Auto-generate a Murajah question when switching to Murajah or changing Juz in Murajah mode
  useEffect(() => {
    if (markingMode === 'Murajah') {
      generateMurajahQuestion(selectedJuz);
    }
  }, [markingMode, selectedJuz, generateMurajahQuestion]);

  // Current Page Evaluation Getter & Updater (Untouched pages stay blank; marking one row auto-ticks the other 0-mistake row)
  const currentEval = useMemo(() => {
    return (
      pageEvaluations[currentPage] || {
        tanbeeh: 0,
        tanbeehVerified: false,
        talqeen: 0,
        talqeenVerified: false
      }
    );
  }, [pageEvaluations, currentPage]);

  const updatePageEval = useCallback(
    (pageNum, updater) => {
      setPageEvaluations((prev) => {
        const existing = prev[pageNum] || {
          tanbeeh: 0,
          tanbeehVerified: false,
          talqeen: 0,
          talqeenVerified: false
        };
        const updated = typeof updater === 'function' ? updater(existing) : { ...existing, ...updater };
        // If Tanbeeh > 0: Tanbeeh tick is unavailable; if Talqeen is 0, auto-tick Talqeen
        if (updated.tanbeeh > 0) {
          updated.tanbeehVerified = false;
          if (updated.talqeen === 0) updated.talqeenVerified = true;
        } else if (existing.tanbeeh > 0 && updated.tanbeeh === 0) {
          updated.tanbeehVerified = updated.talqeen > 0;
          if (updated.talqeen === 0) updated.talqeenVerified = false;
        }
        // If Talqeen > 0: Talqeen tick is unavailable; if Tanbeeh is 0, auto-tick Tanbeeh
        if (updated.talqeen > 0) {
          updated.talqeenVerified = false;
          if (updated.tanbeeh === 0) updated.tanbeehVerified = true;
        } else if (existing.talqeen > 0 && updated.talqeen === 0) {
          updated.talqeenVerified = updated.tanbeeh > 0;
          if (updated.tanbeeh === 0) updated.tanbeehVerified = false;
        }
        return { ...prev, [pageNum]: updated };
      });
    },
    []
  );

  // Jump to Page (1–604)
  const jumpToPage = useCallback(
    (target) => {
      const p = parseInt(target, 10);
      if (!isNaN(p) && p >= 1 && p <= 604) {
        setCurrentPage(p);
        setPageInput(String(p));
      } else {
        showToast('Enter a valid Mushaf page number (1 – 604)');
      }
    },
    [showToast]
  );

  // Jump by Juz (1–30)
  const handleSelectJuz = useCallback(
    (juzNum) => {
      const j = Number(juzNum);
      const found = JUZ_DATA.find((item) => item.juz === j);
      if (found) {
        setSelectedJuz(found.juz);
        jumpToPage(found.startPage);
        showToast(`Jumped to Juz ${found.juz} (Page ${found.startPage})`);
      }
    },
    [jumpToPage, showToast]
  );

  // Jump by Surah (1–114)
  const handleSelectSurah = useCallback(
    (surahNum) => {
      const s = Number(surahNum);
      const found = SURAH_LIST.find((item) => item.number === s);
      if (found) {
        setSelectedSurah(found.number);
        jumpToPage(found.page);
        showToast(`Jumped to Surah ${found.name} (Page ${found.page})`);
      }
    },
    [jumpToPage, showToast]
  );

  const clearSessionWithUndo = useCallback(
    (msg = 'Session cleared — press Ctrl+Z to restore') => {
      const hasData =
        Object.keys(pageEvaluations || {}).length > 0 ||
        Object.keys(markedWords || {}).length > 0 ||
        (mistakeLogs || []).length > 0 ||
        Boolean(highlightedQuestionVerseKey) ||
        Boolean(mistakeWordInput);

      if (hasData) {
        clearedSessionBackupRef.current = {
          pageEvaluations: JSON.parse(JSON.stringify(pageEvaluations || {})),
          markedWords: JSON.parse(JSON.stringify(markedWords || {})),
          mistakeLogs: JSON.parse(JSON.stringify(mistakeLogs || [])),
          highlightedQuestionVerseKey,
          mistakeWordInput,
        };
      }

      setPageEvaluations({});
      setMarkedWords({});
      setMistakeLogs([]);
      setHighlightedQuestionVerseKey(null);
      setMistakeWordInput('');
      showToast(msg);
    },
    [pageEvaluations, markedWords, mistakeLogs, highlightedQuestionVerseKey, mistakeWordInput, showToast]
  );

  const restoreClearedSession = useCallback(() => {
    const backup = clearedSessionBackupRef.current;
    if (!backup) {
      showToast('Nothing to restore');
      return;
    }
    setPageEvaluations(backup.pageEvaluations);
    setMarkedWords(backup.markedWords);
    setMistakeLogs(backup.mistakeLogs);
    setHighlightedQuestionVerseKey(backup.highlightedQuestionVerseKey);
    setMistakeWordInput(backup.mistakeWordInput);
    clearedSessionBackupRef.current = null;
    showToast('Session restored ✓');
  }, [showToast]);

  // =========================================================================
  // FULL KEYBOARD SHORTCUT CONTROLLER
  // =========================================================================
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target.tagName.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (e.key === 'Escape' && whatsappModalOpen) {
        e.preventDefault();
        setWhatsappModalOpen(false);
        return;
      }

      if (isTyping || exportModalOpen || whatsappModalOpen) return;

      if (e.key === 'Escape' && historyDrawerOpen) {
        e.preventDefault();
        setHistoryDrawerOpen(false);
        return;
      }

      if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setHistoryDrawerOpen((o) => !o);
        return;
      }

      if (historyDrawerOpen) return;

      if (e.key === 'Escape' && quranFullscreen) {
        e.preventDefault();
        setQuranFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        const next = !quranFullscreen;
        setMushafHidden(false);
        setQuranFullscreen(next);
        if (next) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        handleExportPng();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        restoreClearedSession();
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentPage((p) => Math.min(604, p + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (e.shiftKey) {
          // Shift + Up/Down changes Juz
          const nextJuz = e.key === 'ArrowUp' ? Math.min(30, selectedJuz + 1) : Math.max(1, selectedJuz - 1);
          handleSelectJuz(nextJuz);
        } else {
          // Up/Down switches focus between Tanbeeh and Talqeen
          setActiveRowFocus((prev) => (prev === 'tanbeeh' ? 'talqeen' : 'tanbeeh'));
        }
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        updatePageEval(currentPage, (prev) => ({
          ...prev,
          [activeRowFocus]: prev[activeRowFocus] + 1
        }));
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        updatePageEval(currentPage, (prev) => ({
          ...prev,
          [activeRowFocus]: Math.max(0, prev[activeRowFocus] - 1)
        }));
      } else if (e.key === ' ' && markingMode === 'Murajah') {
        e.preventDefault();
        generateMurajahQuestion(selectedJuz);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const verifyField = activeRowFocus === 'tanbeeh' ? 'tanbeehVerified' : 'talqeenVerified';
        updatePageEval(currentPage, (prev) => ({
          ...prev,
          [verifyField]: !prev[verifyField]
        }));
        showToast(
          `Toggled ${activeRowFocus === 'tanbeeh' ? 'Tanbeeh' : 'Talqeen'} tick on Page ${currentPage}`
        );
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        const bothPassed = currentEval.tanbeehVerified && currentEval.talqeenVerified;
        updatePageEval(currentPage, {
          tanbeehVerified: !bothPassed,
          talqeenVerified: !bothPassed
        });
        showToast(!bothPassed ? `Page ${currentPage} Full Passed ✓` : `Page ${currentPage} unmarked`);
      } else if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        clearSessionWithUndo('Session cleared — press Ctrl+Z to restore');
      } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleSaveSession();
      } else if (e.key.toLowerCase() === 'd' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        clearSessionWithUndo('Current session deleted — press Ctrl+Z to restore');
      } else if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setShowAddStudentBox(true);
        showToast('Add New Student');
      } else if (e.key.toLowerCase() === 'w' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleOpenWhatsAppShare(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeRowFocus,
    clearSessionWithUndo,
    currentEval,
    currentPage,
    exportModalOpen,
    generateMurajahQuestion,
    handleSelectJuz,
    historyDrawerOpen,
    markingMode,
    quranFullscreen,
    restoreClearedSession,
    selectedJuz,
    showToast,
    updatePageEval,
    whatsappModalOpen
  ]);

  // =========================================================================
  // DIRECT CLICK ON QURAN WORD -> HIGHLIGHT + INCREMENT + AUTO-LOG TO MISTAKES
  // =========================================================================
  const handleQuranWordClick = (ayah, wordIdx, cleanWord) => {
    const wordKey = `${currentPage}-${ayah.number}-${wordIdx}`;
    const existingMark = markedWords[wordKey];
    const surahInfo = SURAH_LIST.find((s) => s.number === ayah.surah.number);
    const surahEnglish = ayah.surah.englishName || surahInfo?.name || `Surah ${ayah.surah.number}`;
    const formattedDate = formatDisplayDate(sessionDate);

    // Copy word into input box & system clipboard
    setMistakeWordInput(cleanWord);
    navigator.clipboard?.writeText(cleanWord).catch(() => {});

    if (existingMark) {
      // Remove highlight & decrement corresponding counter + remove auto-logged mistake
      setMarkedWords((prev) => {
        const copy = { ...prev };
        delete copy[wordKey];
        return copy;
      });
      updatePageEval(currentPage, (prev) => ({
        ...prev,
        [existingMark.type]: Math.max(0, prev[existingMark.type] - 1)
      }));
      setMistakeLogs((prev) => prev.filter((item) => item.id !== existingMark.mistakeId));
      showToast(`Removed mark on "${cleanWord}"`);
    } else {
      // Highlight word, increment active row counter, and automatically add to Mistake Logs
      const mistakeId = `word-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setMarkedWords((prev) => ({
        ...prev,
        [wordKey]: {
          type: activeRowFocus,
          word: cleanWord,
          mistakeId
        }
      }));

      updatePageEval(currentPage, (prev) => ({
        ...prev,
        [activeRowFocus]: prev[activeRowFocus] + 1
      }));

      const newLog = {
        id: mistakeId,
        date: formattedDate,
        modeJuz: `${markingMode} (Juz ${selectedJuz})`,
        surahAyat: `Surah: ${surahEnglish}, Ayat: ${ayah.numberInSurah}`,
        page: currentPage,
        word: cleanWord,
        type: activeRowFocus.toUpperCase(),
        ahkaam: [...selectedAhkaam]
      };

      setMistakeLogs((prev) => [newLog, ...prev]);
      showToast(
        `Added "${cleanWord}" to ${activeRowFocus.toUpperCase()} & Mistakes list`
      );
    }
  };

  const scheduleMisriHoverClose = () => {
    if (misriHoverTimerRef.current) window.clearTimeout(misriHoverTimerRef.current);
    misriHoverTimerRef.current = window.setTimeout(() => {
      setHoveredMisriWord(null);
    }, 160);
  };

  const cancelMisriHoverClose = () => {
    if (misriHoverTimerRef.current) {
      window.clearTimeout(misriHoverTimerRef.current);
      misriHoverTimerRef.current = null;
    }
  };

  const handleAerabSelect = (
    ayah: any,
    wordIdx: number,
    cleanWord: string,
    aerabIdx: number,
    aerabText: string
  ) => {
    const wordKey = `${currentPage}-${ayah.number}-${wordIdx}`;
    const existingMark = markedWords[wordKey];
    const surahInfo = SURAH_LIST.find((s) => s.number === ayah.surah.number);
    const surahEnglish = ayah.surah.englishName || surahInfo?.name || `Surah ${ayah.surah.number}`;
    const formattedDate = formatDisplayDate(sessionDate);

    setMistakeWordInput(`${cleanWord} (${aerabText})`);
    navigator.clipboard?.writeText(cleanWord).catch(() => {});

    if (existingMark) {
      const prevIndices: number[] = Array.isArray(existingMark.aerabIndices)
        ? existingMark.aerabIndices
        : [];
      const prevTexts: string[] = Array.isArray(existingMark.aerabTexts)
        ? existingMark.aerabTexts
        : [];

      if (prevIndices.includes(aerabIdx)) {
        const nextPairs = prevIndices
          .map((idx, i) => ({ idx, txt: prevTexts[i] || '' }))
          .filter((p) => p.idx !== aerabIdx);

        if (nextPairs.length === 0) {
          setMarkedWords((prev) => {
            const copy = { ...prev };
            delete copy[wordKey];
            return copy;
          });
          updatePageEval(currentPage, (prev) => ({
            ...prev,
            [existingMark.type]: Math.max(0, prev[existingMark.type] - 1),
          }));
          setMistakeLogs((prev) => prev.filter((item) => item.id !== existingMark.mistakeId));
          showToast(`Removed mark on "${cleanWord}"`);
          return;
        }

        const nextIndices = nextPairs.map((p) => p.idx);
        const nextTexts = nextPairs.map((p) => p.txt);
        setMarkedWords((prev) => ({
          ...prev,
          [wordKey]: {
            ...existingMark,
            aerabIndices: nextIndices,
            aerabTexts: nextTexts,
          },
        }));
        setMistakeLogs((prev) =>
          prev.map((item) =>
            item.id === existingMark.mistakeId
              ? { ...item, word: `${cleanWord} (${nextTexts.join('، ')})` }
              : item
          )
        );
        return;
      }

      const nextIndices = [...prevIndices, aerabIdx];
      const nextTexts = [...prevTexts, aerabText];
      setMarkedWords((prev) => ({
        ...prev,
        [wordKey]: {
          ...existingMark,
          aerabIndices: nextIndices,
          aerabTexts: nextTexts,
        },
      }));
      setMistakeLogs((prev) =>
        prev.map((item) =>
          item.id === existingMark.mistakeId
            ? { ...item, word: `${cleanWord} (${nextTexts.join('، ')})` }
            : item
        )
      );
      showToast(`Circled "${aerabText}" in "${cleanWord}"`);
      return;
    }

    const mistakeId = `word-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setMarkedWords((prev) => ({
      ...prev,
      [wordKey]: {
        type: activeRowFocus,
        word: cleanWord,
        mistakeId,
        aerabIndices: [aerabIdx],
        aerabTexts: [aerabText],
      },
    }));

    updatePageEval(currentPage, (prev) => ({
      ...prev,
      [activeRowFocus]: prev[activeRowFocus] + 1,
    }));

    const newLog = {
      id: mistakeId,
      date: formattedDate,
      modeJuz: `${markingMode} (Juz ${selectedJuz})`,
      surahAyat: `Surah: ${surahEnglish}, Ayat: ${ayah.numberInSurah}`,
      page: currentPage,
      word: `${cleanWord} (${aerabText})`,
      type: activeRowFocus.toUpperCase(),
      ahkaam: [...selectedAhkaam],
    };

    setMistakeLogs((prev) => [newLog, ...prev]);
    showToast(`Marked "${aerabText}" in "${cleanWord}"`);
  };

  // Manual Add Mistake Entry from Text Box
  const handleManualAddMistake = (e) => {
    e.preventDefault();
    const trimmed = mistakeWordInput.trim();
    if (!trimmed) {
      showToast('Click a Quran word or paste an Arabic word / Aerab first');
      return;
    }

    const firstAyah = pageData?.ayahs?.[0];
    const surahName = firstAyah?.surah?.englishName || `Page ${currentPage}`;
    const newLog = {
      id: `manual-${Date.now()}`,
      date: formatDisplayDate(sessionDate),
      modeJuz: `${markingMode} (Juz ${selectedJuz})`,
      surahAyat: firstAyah ? `Surah: ${surahName}, Ayat: ${firstAyah.numberInSurah}` : `Page ${currentPage}`,
      page: currentPage,
      word: trimmed,
      type: activeRowFocus.toUpperCase(),
      ahkaam: [...selectedAhkaam]
    };

    setMistakeLogs((prev) => [newLog, ...prev]);
    setMistakeWordInput('');
    showToast(`Added "${trimmed}" to Mistakes & Ahkaam`);
  };

  // Switch between students while preserving each student's own markings, mistakes & Mushaf state
  const switchStudentWorkspace = useCallback(
    (nextStudent: string, overrideWorkspaces?: Record<string, any>) => {
      if (nextStudent === studentName && !overrideWorkspaces) return;

      const baseMap = overrideWorkspaces ? { ...overrideWorkspaces } : { ...studentWorkspaces };
      if (studentName && studentName !== nextStudent) {
        baseMap[studentName] = {
          sessionDate,
          markingMode,
          selectedJuz,
          selectedSurah,
          juzHaliBlockSize,
          juzHaliStartPage,
          juzHaliUseCustom,
          juzHaliEndPage,
          jadeedFromAyat,
          jadeedToAyat,
          currentPage,
          pageEvaluations,
          markedWords,
          mistakeLogs,
        };
      }
      setStudentWorkspaces(baseMap);

      const nextWs = nextStudent ? baseMap[nextStudent] : null;
      if (nextWs) {
        if (nextWs.markingMode) setMarkingMode(nextWs.markingMode);
        if (nextWs.selectedJuz) setSelectedJuz(nextWs.selectedJuz);
        if (nextWs.selectedSurah) setSelectedSurah(nextWs.selectedSurah);
        if (nextWs.juzHaliBlockSize) setJuzHaliBlockSize(nextWs.juzHaliBlockSize);
        if (nextWs.juzHaliStartPage) setJuzHaliStartPage(nextWs.juzHaliStartPage);
        if (typeof nextWs.juzHaliUseCustom === 'boolean') setJuzHaliUseCustom(nextWs.juzHaliUseCustom);
        if (nextWs.juzHaliEndPage) setJuzHaliEndPage(nextWs.juzHaliEndPage);
        if (nextWs.jadeedFromAyat) setJadeedFromAyat(nextWs.jadeedFromAyat);
        if (nextWs.jadeedToAyat) setJadeedToAyat(nextWs.jadeedToAyat);
        if (nextWs.currentPage) setCurrentPage(nextWs.currentPage);
        setPageEvaluations(nextWs.pageEvaluations || {});
        setMarkedWords(nextWs.markedWords || {});
        setMistakeLogs(nextWs.mistakeLogs || []);
      } else {
        setPageEvaluations({});
        setMarkedWords({});
        setMistakeLogs([]);
      }
      setHighlightedQuestionVerseKey(null);
      setMistakeWordInput('');
      clearedSessionBackupRef.current = null;
      setStudentName(nextStudent);
    },
    [
      studentName,
      studentWorkspaces,
      sessionDate,
      markingMode,
      selectedJuz,
      selectedSurah,
      juzHaliBlockSize,
      juzHaliStartPage,
      juzHaliUseCustom,
      juzHaliEndPage,
      jadeedFromAyat,
      jadeedToAyat,
      currentPage,
      pageEvaluations,
      markedWords,
      mistakeLogs,
    ]
  );

  // Add / Delete Student in Roster
  const handleAddNewStudent = (e) => {
    e.preventDefault();
    const cleaned = newStudentInput.trim().toUpperCase();
    if (!cleaned) return;
    if (!studentList.includes(cleaned)) {
      setStudentList((prev) => [cleaned, ...prev]);
    }
    switchStudentWorkspace(cleaned);
    setNewStudentInput('');
    setShowAddStudentBox(false);
    showToast(`Added student: ${cleaned}`);
  };

  const handleDeleteCurrentStudent = () => {
    if (!studentName) return;
    const updated = studentList.filter((s) => s !== studentName);
    const nextMap = { ...studentWorkspaces };
    delete nextMap[studentName];
    setStudentList(updated);
    switchStudentWorkspace(updated[0] || '', nextMap);
    showToast('Student removed from roster');
  };

  // Save Current Marking Session to History & SQLite Vault
  const handleSaveSession = async () => {
    const newSession = {
      id: `session-${Date.now()}`,
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      studentName,
      sessionDate,
      markingMode,
      selectedJuz,
      currentPage,
      pageEvaluations,
      mistakeLogs,
      markedWords
    };
    setSavedSessions((prev) => [newSession, ...prev]);
    if (teacher) {
      setSyncStatus('saving');
      try {
        await api.saveSession(newSession);
        setSyncStatus('saved');
      } catch {
        setSyncStatus('error');
      }
    }
    showToast(`Saved session for ${studentName}`);
  };

  const handleLoadSession = (session) => {
    const targetName = session.studentName || studentName;
    if (targetName && !studentList.includes(targetName)) {
      setStudentList((prev) => [targetName, ...prev]);
    }
    const nextMap = { ...studentWorkspaces };
    if (studentName && studentName !== targetName) {
      nextMap[studentName] = {
        sessionDate,
        markingMode,
        selectedJuz,
        selectedSurah,
        juzHaliBlockSize,
        juzHaliStartPage,
        juzHaliUseCustom,
        juzHaliEndPage,
        jadeedFromAyat,
        jadeedToAyat,
        currentPage,
        pageEvaluations,
        markedWords,
        mistakeLogs,
      };
    }
    nextMap[targetName] = {
      sessionDate: session.sessionDate,
      markingMode: session.markingMode,
      selectedJuz: session.selectedJuz,
      currentPage: session.currentPage,
      pageEvaluations: session.pageEvaluations || {},
      mistakeLogs: session.mistakeLogs || [],
      markedWords: session.markedWords || {},
    };
    setStudentWorkspaces(nextMap);
    setStudentName(targetName);
    setSessionDate(session.sessionDate);
    setMarkingMode(session.markingMode);
    setSelectedJuz(session.selectedJuz);
    setCurrentPage(session.currentPage);
    setPageEvaluations(session.pageEvaluations || {});
    setMistakeLogs(session.mistakeLogs || []);
    setMarkedWords(session.markedWords || {});
    setHistoryDrawerOpen(false);
    showToast(`Loaded session for ${targetName} (${formatDisplayDate(session.sessionDate)})`);
  };

  const handleDeleteSession = async (id) => {
    setSavedSessions((prev) => prev.filter((s) => s.id !== id));
    if (teacher) {
      try {
        await api.deleteSession(id);
      } catch {}
    }
    showToast('Saved session deleted');
  };

  // Set Juz Hali Start Page and jump immediately to start marking
  const handleSetJuzHaliStartPage = (val) => {
    const parsed = Math.max(1, Math.min(604, Number(val) || 1));
    setJuzHaliStartPage(parsed);
    jumpToPage(parsed);
  };

  // Compute the Page Grid Range:
  // - In 'Juz Hali' mode: preset 5/10/15/20 OR custom From..Till page block
  // - In other modes: standard 20-page Juz range (23 for Juz 30)
  const gridPagesRange = useMemo(() => {
    const juzObj = getJuzForPage(currentPage);
    const isJuzHali = markingMode === 'Juz Hali';
    const start = isJuzHali ? Math.max(1, Math.min(604, juzHaliStartPage)) : juzObj.startPage;
    const customCount = Math.max(1, Math.min(30, Math.max(start, Math.min(604, juzHaliEndPage)) - start + 1));
    const count = isJuzHali
      ? juzHaliUseCustom
        ? customCount
        : juzHaliBlockSize
      : juzObj.juz === 30
      ? 23
      : 20;
    const pages = [];
    for (let i = 0; i < count; i++) {
      if (start + i <= 604) {
        pages.push(start + i);
      }
    }
    return {
      isJuzHali,
      blockSize: pages.length || count,
      juz: juzObj.juz,
      startPage: pages[0] || 1,
      endPage: pages[pages.length - 1] || start,
      // Reversed array so higher page is on the left and start page is on the right
      columnsRtl: [...pages].reverse()
    };
  }, [currentPage, markingMode, juzHaliStartPage, juzHaliBlockSize, juzHaliUseCustom, juzHaliEndPage]);

  // Dynamic Multi-Juz Grids for Export (includes all Juz with markings or mistakes in this session + active Juz)
  const exportJuzGrids = useMemo(() => {
    if (markingMode === 'Juz Hali' || markingMode === 'Jadeed') {
      return [gridPagesRange];
    }

    const juzSet = new Set<number>([gridPagesRange.juz]);
    Object.entries(pageEvaluations || {}).forEach(([pKey, ev]: [string, any]) => {
      if (
        ev &&
        (ev.tanbeeh > 0 || ev.talqeen > 0 || ev.tanbeehVerified || ev.talqeenVerified)
      ) {
        const pNum = Number(pKey);
        if (pNum >= 1 && pNum <= 604) {
          juzSet.add(getJuzForPage(pNum).juz);
        }
      }
    });
    for (const m of mistakeLogs || []) {
      const pNum = Number(m.page);
      if (pNum >= 1 && pNum <= 604) {
        juzSet.add(getJuzForPage(pNum).juz);
      }
    }

    return Array.from(juzSet)
      .sort((a, b) => a - b)
      .map((juzNum) => {
        const jObj = JUZ_DATA.find((j) => j.juz === juzNum) || JUZ_DATA[0];
        const pages: number[] = [];
        for (let p = jObj.startPage; p <= jObj.endPage; p++) {
          pages.push(p);
        }
        return {
          isJuzHali: false,
          blockSize: pages.length,
          juz: jObj.juz,
          startPage: pages[0] || jObj.startPage,
          endPage: pages[pages.length - 1] || jObj.endPage,
          columnsRtl: [...pages].reverse(),
        };
      });
  }, [markingMode, gridPagesRange, pageEvaluations, mistakeLogs]);

  // Group mistakes from the same Ayat into a single row with comma-separated words/types/ahkaam for Export
  const groupedMistakeLogsForExport = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        date: string;
        modeJuz: string;
        surahAyat: string;
        page: number;
        words: string[];
        types: string[];
        ahkaam: string[];
      }
    >();

    const exportDisplayDate = formatDisplayDate(sessionDate);

    for (const m of mistakeLogs) {
      const normalizedAyat = String(m.surahAyat || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
      const key = `${normalizedAyat}__${m.page}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          id: m.id,
          date: exportDisplayDate,
          modeJuz: m.modeJuz,
          surahAyat: m.surahAyat,
          page: m.page,
          words: m.word ? [m.word] : [],
          types: m.type ? [m.type] : [],
          ahkaam: Array.isArray(m.ahkaam) ? [...m.ahkaam] : [],
        });
      } else {
        if (m.word) existing.words.push(m.word);
        if (m.type && !existing.types.includes(m.type)) existing.types.push(m.type);
        if (Array.isArray(m.ahkaam)) {
          for (const a of m.ahkaam) {
            if (!existing.ahkaam.includes(a)) existing.ahkaam.push(a);
          }
        }
      }
    }

    return Array.from(map.values()).map((g) => ({
      id: g.id,
      date: g.date,
      modeJuz: g.modeJuz,
      surahAyat: g.surahAyat,
      page: g.page,
      word: g.words.join(', '),
      type: g.types.join(', '),
      ahkaam: g.ahkaam,
    }));
  }, [mistakeLogs, sessionDate]);

  // Build High-Resolution PNG Canvas & Blob/File (Shared by Download PNG & WhatsApp Share)
  const generateReportPngData = async (): Promise<{
    blob: Blob;
    file: File;
    dataUrl: string;
    filename: string;
  } | null> => {
    const scale = 2; // Retina crispness
    const maxCols = Math.max(...exportJuzGrids.map((g) => g.columnsRtl.length), 1);
    const labelColWidth = 115;
    const cellWidth = 48;
    const gridTotalWidth = maxCols * cellWidth + labelColWidth;
    const padding = 44;
    const canvasWidth = Math.max(1160, gridTotalWidth + padding * 2);

    const isJadeedExport = markingMode === 'Jadeed';
    const mistakesCount = groupedMistakeLogsForExport.length;
    const rowHeight = 46;
    const tableHeaderHeight = 42;
    const headerH = 34;
    const dataRowH = 36;
    const gridBlockH = headerH + dataRowH * 2 + 14;
    const totalGridsHeight = isJadeedExport ? 140 : exportJuzGrids.length * gridBlockH;
    const canvasHeight = 290 + totalGridsHeight + Math.max(1, mistakesCount) * rowHeight + tableHeaderHeight;

    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth * scale;
    canvas.height = canvasHeight * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(scale, scale);

      // Background White Card with Rounded Gold Border
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      ctx.strokeStyle = '#D4B475';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, canvasWidth - 28, canvasHeight - 28);

      // Top Centered Header: DD/MM/YYYY | STUDENT NAME
      ctx.fillStyle = '#3D2716';
      ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'center';
      const titleText = `${formatDisplayDate(sessionDate)}  |  ${studentName.toUpperCase()}`;
      ctx.fillText(titleText, canvasWidth / 2, 58);

      // Gold Horizontal Rule
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padding, 78);
      ctx.lineTo(canvasWidth - padding, 78);
      ctx.stroke();

      const jadeedSurah = SURAH_LIST.find((s) => s.number === Number(selectedSurah)) || SURAH_LIST[0];
      const jadeedAyatText =
        jadeedFromAyat === jadeedToAyat
          ? `Ayat ${jadeedFromAyat}`
          : `Ayat ${jadeedFromAyat} – ${jadeedToAyat}`;

      // Metadata Row above Grid / Jadeed Card
      const multiJuzLabels = exportJuzGrids.map((g) => g.juz);
      ctx.fillStyle = '#4B647D';
      ctx.font = '700 13px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        isJadeedExport
          ? `S.${String(jadeedSurah.number).padStart(2, '0')}`
          : gridPagesRange.isJuzHali
          ? `${gridPagesRange.blockSize}P`
          : multiJuzLabels.length > 1
          ? `Juz ${multiJuzLabels.join(', ')}`
          : String(gridPagesRange.juz).padStart(2, '0'),
        padding,
        108
      );

      ctx.fillStyle = '#5A3A22';
      ctx.font = '600 13px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = 'right';
      const metaRight = isJadeedExport
        ? `JADEED  -  SURAH & AYAT`
        : gridPagesRange.isJuzHali
        ? `(P${toArabicDigits(gridPagesRange.endPage)} - P${toArabicDigits(
            gridPagesRange.startPage
          )}) ${gridPagesRange.blockSize} PAGES  -  JUZ HALI`
        : multiJuzLabels.length > 1
        ? `الجزء ${multiJuzLabels.map((j) => toArabicDigits(j)).join('، ')}  -  ${markingMode.toUpperCase()}`
        : `(P${toArabicDigits(gridPagesRange.endPage)} - P${toArabicDigits(
            gridPagesRange.startPage
          )}) الجزء ${toArabicDigits(gridPagesRange.juz)}  -  ${markingMode.toUpperCase()}`;
      ctx.fillText(metaRight, canvasWidth - padding, 108);

      let legendY = 0;

      if (isJadeedExport) {
        // Big Centered Premium Jadeed Surah & Ayat Table
        const boxW = Math.min(820, canvasWidth - padding * 2);
        const boxX = (canvasWidth - boxW) / 2;
        const boxY = 132;
        const hdrH = 44;
        const valH = 74;

        const colW1 = boxW * 0.48; // SURAH
        const colW2 = boxW * 0.32; // AYAT
        const colW3 = boxW * 0.20; // PAGE / JUZ

        // Header Row
        const jHeaders = [
          { label: 'SURAH (سُورَة)', w: colW1, x: boxX },
          { label: 'AYAT (الآيَات)', w: colW2, x: boxX + colW1 },
          { label: 'PAGE / JUZ', w: colW3, x: boxX + colW1 + colW2 }
        ];
        jHeaders.forEach((jh) => {
          ctx.fillStyle = '#4A2E1B';
          ctx.fillRect(jh.x, boxY, jh.w, hdrH);
          ctx.strokeStyle = '#6B462C';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(jh.x, boxY, jh.w, hdrH);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 13px "Plus Jakarta Sans", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(jh.label, jh.x + jh.w / 2, boxY + 27);
        });

        // Value Row
        jHeaders.forEach((jh) => {
          ctx.fillStyle = '#FBF6EA';
          ctx.fillRect(jh.x, boxY + hdrH, jh.w, valH);
          ctx.strokeStyle = '#C69C4B';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(jh.x, boxY + hdrH, jh.w, valH);
        });

        // Surah Arabic + English
        ctx.fillStyle = '#3D2716';
        ctx.font = '700 22px "Amiri", "Scheherazade New", serif';
        ctx.textAlign = 'center';
        ctx.fillText(jadeedSurah.arabic, boxX + colW1 / 2, boxY + hdrH + 34);
        ctx.fillStyle = '#5A3A22';
        ctx.font = '700 13px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(`${jadeedSurah.number}. ${jadeedSurah.name}`, boxX + colW1 / 2, boxY + hdrH + 58);

        // Ayat Range
        ctx.fillStyle = '#3D2716';
        ctx.font = '800 22px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(jadeedAyatText, boxX + colW1 + colW2 / 2, boxY + hdrH + 45);

        // Page / Juz
        ctx.fillStyle = '#3D2716';
        ctx.font = '800 16px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(`P.${currentPage}  •  Juz ${selectedJuz}`, boxX + colW1 + colW2 + colW3 / 2, boxY + hdrH + 44);

        legendY = boxY + hdrH + valH + 14;
      } else {
        // Draw 1 or more Juz Grids (Header + TANBIH row + TALQEEN row per Juz)
        let currentGridY = 122;

        exportJuzGrids.forEach((grid) => {
          const gCols = grid.columnsRtl;
          const gColCount = gCols.length;
          const gTotalWidth = gColCount * cellWidth + labelColWidth;
          const gridStartX = (canvasWidth - gTotalWidth) / 2;

          // Page Number Header Cells
          gCols.forEach((pNum, idx) => {
            const x = gridStartX + idx * cellWidth;
            ctx.fillStyle = '#FBF6EA';
            ctx.fillRect(x, currentGridY, cellWidth, headerH);
            ctx.strokeStyle = '#DFC79A';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, currentGridY, cellWidth, headerH);

            ctx.fillStyle = '#3D2716';
            ctx.font = '700 13px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(pNum), x + cellWidth / 2, currentGridY + 22);
          });

          // Top-Right Dark Brown Corner Cell (shows JUZ number when multiple Juz are exported)
          const labelX = gridStartX + gColCount * cellWidth;
          ctx.fillStyle = '#4A2E1B';
          ctx.fillRect(labelX, currentGridY, labelColWidth, headerH);
          ctx.strokeStyle = '#4A2E1B';
          ctx.strokeRect(labelX, currentGridY, labelColWidth, headerH);
          if (exportJuzGrids.length > 1) {
            ctx.fillStyle = '#E5C271';
            ctx.font = '800 11px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`JUZ ${grid.juz}`, labelX + labelColWidth / 2, currentGridY + 21);
          }

          // Helper to draw TANBIH & TALQEEN rows
          const drawEvalRow = (rowIndex, labelText, countKey, verifyKey) => {
            const y = currentGridY + headerH + rowIndex * dataRowH;

            gCols.forEach((pNum, idx) => {
              const x = gridStartX + idx * cellWidth;
              const ev = pageEvaluations[pNum] || {
                tanbeeh: 0,
                tanbeehVerified: false,
                talqeen: 0,
                talqeenVerified: false
              };
              const count = ev[countKey] || 0;
              const verified = ev[verifyKey] || false;

              ctx.fillStyle = count > 0 ? '#F4F7FC' : '#FFFFFF';
              ctx.fillRect(x, y, cellWidth, dataRowH);
              ctx.strokeStyle = '#DFC79A';
              ctx.lineWidth = 1;
              ctx.strokeRect(x, y, cellWidth, dataRowH);

              if (verified) {
                ctx.strokeStyle = '#16A34A';
                ctx.lineWidth = 2.6;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(x + cellWidth / 2 - 7, y + dataRowH / 2 + 1);
                ctx.lineTo(x + cellWidth / 2 - 2, y + dataRowH / 2 + 6);
                ctx.lineTo(x + cellWidth / 2 + 8, y + dataRowH / 2 - 6);
                ctx.stroke();
              } else if (count > 0) {
                const dotColor = getDotColorHex(count);
                ctx.fillStyle = dotColor;
                const visibleDots = Math.min(count, 6);
                const spacing = visibleDots > 4 ? 6.5 : 8;
                const totalDotsWidth = (visibleDots - 1) * spacing;
                const startDotX = x + cellWidth / 2 - totalDotsWidth / 2;

                for (let d = 0; d < visibleDots; d++) {
                  ctx.beginPath();
                  ctx.arc(startDotX + d * spacing, y + dataRowH / 2, 3, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            });

            // Right Row Label Cell (TANBIH / TALQEEN)
            ctx.fillStyle = '#4A2E1B';
            ctx.fillRect(labelX, y, labelColWidth, dataRowH);
            ctx.strokeStyle = '#6B462C';
            ctx.strokeRect(labelX, y, labelColWidth, dataRowH);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 12px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(labelText, labelX + labelColWidth / 2, y + 22);
          };

          drawEvalRow(0, 'TANBIH', 'tanbeeh', 'tanbeehVerified');
          drawEvalRow(1, 'TALQEEN', 'talqeen', 'talqeenVerified');

          currentGridY += gridBlockH;
        });

        // Legend Row below Grid(s)
        legendY = currentGridY + 10;
        ctx.font = '600 12px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#5A3A22';
        ctx.fillText(
          '● 1–3 Blue   ● 4+ Red   |   ✓ = Verified / Full Page Passed',
          canvasWidth / 2,
          legendY
        );
      }

      // Section Heading: PAGE-WISE MISTAKES & TAJWEED AHKAAM
      const tableTitleY = legendY + 38;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#3D2716';
      ctx.font = '800 14px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(
        `PAGE-WISE MISTAKES & TAJWEED AHKAAM (${groupedMistakeLogsForExport.length})`,
        padding,
        tableTitleY
      );

      // Mistakes Table
      const tableY = tableTitleY + 14;
      const tableW = canvasWidth - padding * 2;
      const colWidths = [
        tableW * 0.11, // DATE
        tableW * 0.15, // MODE / JUZ
        tableW * 0.21, // SURAH & AYAT
        tableW * 0.07, // PAGE
        tableW * 0.19, // MISTAKE WORD (wider for comma-separated same-Ayat words)
        tableW * 0.11, // TYPE
        tableW * 0.16  // SELECTED TAJWEED AHKAAM
      ];
      const headers = [
        'DATE',
        'MODE / JUZ',
        'SURAH & AYAT',
        'PAGE',
        'MISTAKE WORD',
        'TYPE',
        'SELECTED TAJWEED AHKAAM'
      ];

      // Draw Table Header
      let curX = padding;
      headers.forEach((h, i) => {
        ctx.fillStyle = '#4A2E1B';
        ctx.fillRect(curX, tableY, colWidths[i], tableHeaderHeight);
        ctx.strokeStyle = '#6E4930';
        ctx.strokeRect(curX, tableY, colWidths[i], tableHeaderHeight);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(h, curX + 10, tableY + 25);
        curX += colWidths[i];
      });

      // Draw Table Rows
      if (groupedMistakeLogsForExport.length === 0) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(padding, tableY + tableHeaderHeight, tableW, rowHeight);
        ctx.strokeStyle = '#DFC79A';
        ctx.strokeRect(padding, tableY + tableHeaderHeight, tableW, rowHeight);
        ctx.fillStyle = '#795548';
        ctx.font = 'italic 12px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText('No mistakes recorded for this session.', padding + 14, tableY + tableHeaderHeight + 27);
      } else {
        groupedMistakeLogsForExport.forEach((m, rIdx) => {
          const ry = tableY + tableHeaderHeight + rIdx * rowHeight;
          let rx = padding;
          const rowValues = [
            m.date,
            m.modeJuz,
            m.surahAyat,
            `P.${m.page}`,
            m.word,
            m.type,
            m.ahkaam.join('، ')
          ];

          rowValues.forEach((val, cIdx) => {
            ctx.fillStyle = rIdx % 2 === 0 ? '#FFFFFF' : '#FCF9F2';
            ctx.fillRect(rx, ry, colWidths[cIdx], rowHeight);
            ctx.strokeStyle = '#DFC79A';
            ctx.strokeRect(rx, ry, colWidths[cIdx], rowHeight);

            if (cIdx === 4) {
              // Arabic Mistake Word(s) - scale font slightly if multiple comma-separated words
              ctx.fillStyle = '#231712';
              const fontSize = val.length > 26 ? 14 : val.length > 16 ? 16 : 20;
              ctx.font = `700 ${fontSize}px "Amiri", "Scheherazade New", serif`;
              ctx.textAlign = 'right';
              ctx.fillText(val, rx + colWidths[cIdx] - 12, ry + 29, colWidths[cIdx] - 20);
            } else if (cIdx === 6) {
              // Arabic Tajweed Ahkaam in Al Kanz font
              ctx.fillStyle = '#5A3A22';
              const fontSize = val.length > 26 ? 12 : 14;
              ctx.font = `700 ${fontSize}px "Al Kanz", "Amiri", "Scheherazade New", serif`;
              ctx.textAlign = 'right';
              ctx.fillText(val, rx + colWidths[cIdx] - 10, ry + 28, colWidths[cIdx] - 20);
            } else {
              ctx.fillStyle = cIdx === 3 || cIdx === 5 ? '#3D2716' : '#5A3A22';
              ctx.font = cIdx === 3 || cIdx === 5 ? '700 12px "Plus Jakarta Sans", sans-serif' : '500 12px "Plus Jakarta Sans", sans-serif';
              ctx.textAlign = 'left';
              const truncated = val.length > 34 ? val.slice(0, 32) + '…' : val;
              ctx.fillText(truncated, rx + 10, ry + 27);
            }
            rx += colWidths[cIdx];
          });
        });
      }

    const safeName = studentName.replace(/[^a-zA-Z0-9]+/g, '_');
    const filename = `TarteelDesk_Report_${safeName}_${sessionDate}.png`;
    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return null;
    const file = new File([blob], filename, { type: 'image/png' });
    return { blob, file, dataUrl, filename };
  };

  // High-Resolution PNG Export
  const handleExportPng = async () => {
    setExportingPng(true);
    try {
      const png = await generateReportPngData();
      if (!png) throw new Error('PNG generation failed');
      const link = document.createElement('a');
      link.download = png.filename;
      link.href = png.dataUrl;
      link.click();
      showToast('Exported high-resolution PNG report!');
    } catch {
      showToast('Failed to generate PNG');
    } finally {
      setExportingPng(false);
    }
  };

  // Trigger Clean 1-Page Landscape A4 PDF / Print Export
  const handleExportPdfPrint = () => {
    if (!exportModalOpen) {
      setExportModalOpen(true);
      setTimeout(() => window.print(), 180);
      return;
    }
    window.print();
  };

  // WhatsApp Share Summary Text
  const buildWhatsAppSummaryText = () => {
    const modeLabel = `${markingMode} (Juz ${selectedJuz})`;
    return [
      `*Tarteel Desk — Hifz Evaluation Report*`,
      `Student: *${studentName}*`,
      `Date: ${formatDisplayDate(sessionDate)}`,
      `Mode: ${modeLabel}`,
      `Logged Mistakes: ${groupedMistakeLogsForExport.length}`,
      ``,
      `_(Report ${whatsappFormat.toUpperCase()} attached)_`,
    ].join('\n');
  };

  // Open WhatsApp Share Modal (and optionally auto-save PNG immediately, e.g. on 'W' shortcut)
  const handleOpenWhatsAppShare = async (autoSavePng = false) => {
    setWhatsappFormat('png');
    setWhatsappPngReady(false);
    setWhatsappModalOpen(true);

    if (autoSavePng) {
      setWhatsappBusy(true);
      try {
        const png = await generateReportPngData();
        if (png) {
          const link = document.createElement('a');
          link.download = png.filename;
          link.href = png.dataUrl;
          link.click();
          try {
            if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
              await navigator.clipboard.write([new ClipboardItem({ 'image/png': png.blob })]);
            }
          } catch {}
          setWhatsappPngReady(true);
          showToast('PNG saved & copied! Choose WhatsApp or WhatsApp Business to share.');
        }
      } catch {
        showToast('Ready to share on WhatsApp');
      } finally {
        setWhatsappBusy(false);
      }
    }
  };

  // Execute Share to WhatsApp / WhatsApp Business / Native Share Sheet
  const handleShareViaWhatsApp = async (target: 'native' | 'normal' | 'business') => {
    setWhatsappBusy(true);
    try {
      const summary = buildWhatsAppSummaryText();
      const encodedText = encodeURIComponent(summary);

      if (whatsappFormat === 'png') {
        const png = await generateReportPngData();
        if (!png) throw new Error('PNG generation failed');

        // Native Web Share API (Mobile Android/iOS lets user pick WhatsApp or WhatsApp Business with file attached)
        if (
          target === 'native' &&
          typeof navigator !== 'undefined' &&
          typeof navigator.share === 'function' &&
          (!navigator.canShare || navigator.canShare({ files: [png.file] }))
        ) {
          await navigator.share({
            files: [png.file],
            title: `Tarteel Desk Report — ${studentName}`,
            text: summary,
          });
          setWhatsappModalOpen(false);
          showToast('Shared PNG report!');
          return;
        }

        // Save PNG & copy to clipboard if not already saved
        if (!whatsappPngReady) {
          const link = document.createElement('a');
          link.download = png.filename;
          link.href = png.dataUrl;
          link.click();
          try {
            if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
              await navigator.clipboard.write([new ClipboardItem({ 'image/png': png.blob })]);
            }
          } catch {}
          setWhatsappPngReady(true);
        }
      } else {
        // PDF format: open Print / Save as PDF dialog (ensures report modal is mounted)
        handleExportPdfPrint();
      }

      const isAndroid = /Android/i.test(navigator.userAgent || '');
      if (target === 'business' && isAndroid) {
        window.location.href = `intent://send?text=${encodedText}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;end`;
      } else if (target === 'normal' && isAndroid) {
        window.location.href = `intent://send?text=${encodedText}#Intent;scheme=whatsapp;package=com.whatsapp;end`;
      } else {
        // Desktop / iOS / Web fallback: open WhatsApp Web or desktop app
        const url =
          target === 'business'
            ? `https://api.whatsapp.com/send?text=${encodedText}`
            : `https://wa.me/?text=${encodedText}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      }

      showToast(
        whatsappFormat === 'png'
          ? 'PNG saved & copied! Paste (Ctrl+V) or attach it in your WhatsApp chat.'
          : 'Save PDF from print dialog, then attach it in your WhatsApp chat.'
      );
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        showToast('Could not open WhatsApp share');
      }
    } finally {
      setWhatsappBusy(false);
    }
  };

  // Group Ayahs by Surah on the current Mushaf page
  const groupedSurahSections = useMemo(() => {
    if (!pageData || !pageData.ayahs) return [];
    const sections = [];
    let current = null;
    pageData.ayahs.forEach((ayah) => {
      if (!current || current.surah.number !== ayah.surah.number) {
        current = {
          surah: ayah.surah,
          startsOnThisPage: ayah.numberInSurah === 1,
          ayahs: []
        };
        sections.push(current);
      }
      current.ayahs.push(ayah);
    });
    return sections;
  }, [pageData]);

  const pageHeaderMeta = useMemo(() => {
    if (!pageData || !pageData.ayahs || pageData.ayahs.length === 0) {
      return { juz: selectedJuz, surahNames: 'سُورَةُ ٱلْفَاتِحَةِ' };
    }
    const uniqueSurahs = Array.from(new Set(pageData.ayahs.map((a) => a.surah.name)));
    return {
      juz: pageData.ayahs[0].juz,
      surahNames: uniqueSurahs.join(' • ')
    };
  }, [pageData, selectedJuz]);

  const filteredAhkaam = AHKAAM_AND_MAKHARIJ_OPTIONS.filter(
    (opt) =>
      opt.label.toLowerCase().includes(ahkaamSearch.toLowerCase()) ||
      opt.category.toLowerCase().includes(ahkaamSearch.toLowerCase()) ||
      (opt.keywords && opt.keywords.toLowerCase().includes(ahkaamSearch.toLowerCase()))
  );

  const toggleAhkaamOption = (label) => {
    setSelectedAhkaam((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  /**
   * Shared responsive Arabic Ahkaam & Makharij grid table used in both
   * the main marking panel and the full-screen Quran mode popover.
   */
  const renderAhkaamGridTable = (compact = false) => (
    <div
      dir="rtl"
      className={`${
        compact ? 'max-h-60' : 'max-h-64 sm:max-h-72'
      } overflow-y-auto rounded-2xl border border-[#C69C4B]/45 bg-white shadow-xs`}
    >
      {filteredAhkaam.length === 0 ? (
        <div dir="ltr" className="py-6 text-center text-xs font-medium text-[#8D6E63]">
          No matching Ahkaam or Makharij found.
        </div>
      ) : (
        ['أحكام التجويد', 'مخارج الحروف'].map((cat) => {
          const items = filteredAhkaam.filter((opt) => opt.category === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat} className="border-b border-[#DFC79A]/60 last:border-b-0">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#DFC79A]/70 bg-gradient-to-l from-[#F7EFE0] to-[#FDF9F0] px-3 py-1.5 backdrop-blur-xs">
                <span className="font-al-kanz text-xs sm:text-sm font-bold text-[#4A2E1B]">
                  {cat}
                </span>
                <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-extrabold text-[#8C6422] border border-[#C69C4B]/30">
                  {items.filter((i) => selectedAhkaam.includes(i.label)).length}/{items.length}
                </span>
              </div>

              <div
                className={`grid grid-cols-2 ${
                  compact ? '' : 'sm:grid-cols-3 xl:grid-cols-4'
                } gap-px bg-[#DFC79A]/45`}
              >
                {items.map((opt) => {
                  const isSelected = selectedAhkaam.includes(opt.label);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleAhkaamOption(opt.label)}
                      className={`font-al-kanz group flex min-h-[44px] w-full items-center justify-between gap-1.5 px-2.5 py-2 text-right text-[13px] sm:text-sm font-bold transition-all active:scale-[0.98] cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-l from-emerald-600 to-emerald-700 text-white shadow-inner'
                          : 'bg-white text-[#3D2716] hover:bg-[#FAF6EE]'
                      }`}
                    >
                      <span className="leading-snug">{opt.label}</span>
                      <span
                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full transition ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'border border-rose-300/80 bg-rose-50 group-hover:border-[#C69C4B]'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3 w-3 stroke-[3]" />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const fullPagePassed = currentEval.tanbeehVerified && currentEval.talqeenVerified;

  return (
    <div
      className="min-h-screen bg-[#FAF6EE] text-[#3D2716] selection:bg-[#C69C4B]/30"
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Dedicated A4 Landscape 1-Page Print CSS (Zero duplicate pages) */}
      <style>{`
        @page {
          size: A4 landscape;
          margin: 6mm;
        }
        @media print {
          html, body {
            background: #FFFFFF !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
          #export-modal-backdrop {
            position: static !important;
            inset: auto !important;
            display: block !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
          }
          #export-modal-card,
          #export-scroll-wrap {
            position: static !important;
            max-width: none !important;
            max-height: none !important;
            width: 100% !important;
            overflow: visible !important;
            border: none !important;
            background: transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
          }
          #printable-report-area {
            position: static !important;
            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;
            background: #FFFFFF !important;
            padding: 10px 14px !important;
            margin: 0 !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Floating Toast with Animated Alert Icon */}
      {toastMessage && (
        <div
          key={toastMessage}
          className="no-print animate-toast-in fixed bottom-32 right-4 lg:bottom-5 lg:right-5 z-50 flex items-center gap-3 rounded-2xl border border-[#C69C4B]/60 bg-[#3D2716] px-4 py-3 text-sm font-medium text-[#FAF6EE] shadow-2xl"
        >
          <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#C69C4B]/20 text-[#E5C271]">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#C69C4B]/35" />
            <BellRing className="relative h-4 w-4 animate-bounce" />
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TOP DYNAMIC CURVED CONTAINER RECTANGLE (STUDENT, MODE, SAVE & EXPORT) */}
      {/* ===================================================================== */}
      <header className="no-print mx-auto max-w-[1600px] px-3 pt-3 sm:px-6 sm:pt-5">
        <div className="relative overflow-hidden rounded-[28px] sm:rounded-[36px] border-2 border-[#C69C4B]/45 bg-gradient-to-br from-[#FFFFFF] via-[#FDF9F0] to-[#F5ECDC] p-4 sm:p-6 shadow-[0_14px_40px_-14px_rgba(61,39,22,0.14)]">
          {/* Top Bar: Institutional Brand + Save / History / Export Actions */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#C69C4B]/25 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C69C4B] to-[#8C6422] text-white shadow-md">
                <TarteelDeskLogo className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-[#3D2716] sm:text-xl">
                  Tarteel Desk — Revision Tools &amp; Reporting Dashboard
                </h1>
                <p className="text-xs text-[#6E4D36]">
                  Click any Quranic word to auto-log mistakes • Color Rules: 1–3 Blue, 4+ Red, Verified Green ✓
                </p>
              </div>
            </div>

            {/* Session Save, History, Export & Teacher Vault Bar */}
            <div className="flex flex-wrap items-center gap-2">
              {teacher && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-50/90 px-3 py-1.5 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                  <div className="leading-tight">
                    <span className="font-bold text-emerald-950">{teacher.fullName}</span>
                    {teacher.academyName && (
                      <span className="ml-1.5 text-[10px] text-emerald-700/80">
                        · {teacher.academyName}
                      </span>
                    )}
                  </div>
                  <span
                    className={`ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      syncStatus === 'saving'
                        ? 'bg-amber-100 text-amber-800'
                        : syncStatus === 'error'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {syncStatus === 'saving' ? (
                      <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                    ) : (
                      <Database className="h-2.5 w-2.5" />
                    )}
                    {syncStatus === 'saving'
                      ? 'Syncing...'
                      : syncStatus === 'error'
                      ? 'Sync Retry'
                      : 'Vault Saved'}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setMushafHidden((h) => !h)}
                title={mushafHidden ? 'Show Misri Mushaf' : 'Hide Misri Mushaf for Full Marking View'}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer ${
                  mushafHidden
                    ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border-[#C69C4B]/50 bg-white text-[#3D2716] hover:bg-[#FAF6EE]'
                }`}
              >
                {mushafHidden ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-[#8C6422]" />
                )}
                <span>{mushafHidden ? 'Show Mushaf' : 'Hide Mushaf'}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen Mode'}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer ${
                  isFullscreen
                    ? 'border-[#4A2E1B] bg-[#4A2E1B] text-[#E5C271]'
                    : 'border-[#C69C4B]/50 bg-white text-[#3D2716] hover:bg-[#FAF6EE]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 text-[#8C6422]" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Exit Full' : 'Full Screen'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSaveSession}
                className="flex items-center gap-1.5 rounded-xl border border-[#C69C4B]/50 bg-white px-3.5 py-2 text-xs font-bold text-[#3D2716] shadow-xs transition hover:bg-[#FAF6EE] active:scale-95 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5 text-[#C69C4B]" />
                <span>{isAr ? 'حفظ الجلسة' : 'Save Session'}</span>
              </button>

              {onSwitchMode && (
                <button
                  type="button"
                  onClick={onSwitchMode}
                  title="Switch between Normal Mode and Online Mode"
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer ${
                    studioMode === 'online'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-[#C69C4B]/50 bg-white text-[#3D2716] hover:bg-[#FAF6EE]'
                  }`}
                >
                  <MonitorPlay className="h-3.5 w-3.5 text-[#8C6422]" />
                  <span>
                    {studioMode === 'online'
                      ? isAr
                        ? 'وضع عن بُعد'
                        : 'Online Mode'
                      : isAr
                      ? 'الوضع العادي'
                      : 'Normal Mode'}
                  </span>
                </button>
              )}

              {onOpenSettings && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  title={isAr ? 'الإعدادات' : 'Settings'}
                  className="flex items-center gap-1.5 rounded-xl border border-[#C69C4B]/50 bg-white px-3 py-2 text-xs font-bold text-[#3D2716] shadow-xs transition hover:bg-[#FAF6EE] active:scale-95 cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5 text-[#8C6422]" />
                  <span className="hidden sm:inline">{isAr ? 'الإعدادات' : 'Settings'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => clearSessionWithUndo('Current session deleted — press Ctrl+Z to restore')}
                title="Delete current session markings and start a new session (Ctrl+Z to restore)"
                className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 shadow-xs transition hover:bg-rose-100 active:scale-95 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Session</span>
              </button>

              <button
                type="button"
                onClick={() => setHistoryDrawerOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-[#C69C4B]/50 bg-white px-3.5 py-2 text-xs font-bold text-[#3D2716] shadow-xs transition hover:bg-[#FAF6EE] active:scale-95 cursor-pointer"
              >
                <History className="h-3.5 w-3.5 text-[#5A3A22]" />
                <span>History ({savedSessions.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl bg-[#4A2E1B] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:bg-[#3D2716] active:scale-95 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-[#E5C271]" />
                <span>Export Sheet (PNG / PDF)</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenWhatsAppShare(false)}
                title="Share PNG or PDF to WhatsApp / WhatsApp Business (Shortcut: W)"
                className="flex items-center gap-1.5 rounded-xl bg-[#128C7E] px-3.5 py-2 text-xs font-bold text-white shadow-md transition hover:bg-[#075E54] active:scale-95 cursor-pointer"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.16 1.41Z" />
                </svg>
                <span className="hidden sm:inline">WhatsApp</span>
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Lock & Sign Out"
                  className="flex items-center gap-1.5 rounded-xl border border-rose-300/70 bg-white px-3 py-2 text-xs font-bold text-rose-700 shadow-xs transition hover:bg-rose-50 active:scale-95 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>

          {/* Student Name Management + Date + Marking Mode (Murajah / Tasmee / Juz Hali / Jadeed) */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            {/* Student Selector + Add/Delete Student Controls */}
            <div className="md:col-span-6">
              <div className="mb-1 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6E4D36]">
                  <User className="h-3.5 w-3.5 text-[#C69C4B]" />
                  Student Full Name
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddStudentBox((s) => !s)}
                    className="flex items-center gap-1 text-[11px] font-bold text-[#8C6422] hover:underline"
                  >
                    <UserPlus className="h-3 w-3" />
                    {showAddStudentBox ? 'Cancel' : '+ Add Student'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteCurrentStudent}
                    title="Delete selected student from roster"
                    className="flex items-center gap-0.5 text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>

              {showAddStudentBox ? (
                <form onSubmit={handleAddNewStudent} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newStudentInput}
                    onChange={(e) => setNewStudentInput(e.target.value)}
                    placeholder="Enter new student full name..."
                    autoFocus
                    className="w-full rounded-2xl border border-[#C69C4B] bg-white px-3.5 py-2.5 text-sm font-bold text-[#3D2716] outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-2xl bg-[#4A2E1B] px-4 py-2.5 text-xs font-bold text-white"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <select
                    value={studentName}
                    onChange={(e) => switchStudentWorkspace(e.target.value)}
                    className="w-full rounded-2xl border border-[#C69C4B]/40 bg-white px-3.5 py-2.5 text-sm font-bold text-[#3D2716] shadow-inner outline-none focus:border-[#C69C4B]"
                  >
                    {studentList.length === 0 ? (
                      <option value="">-- Click + Add Student to add a name --</option>
                    ) : (
                      studentList.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}
            </div>

            {/* Marking Mode Selector (Murajah, Tasmee, Juz Hali, Jadeed) */}
            <div className="md:col-span-4">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6E4D36]">
                <Layers className="h-3.5 w-3.5 text-[#C69C4B]" />
                Marking Type / Mode
              </label>
              <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[#C69C4B]/35 bg-white p-1 shadow-inner">
                {MARKING_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setMarkingMode(mode);
                      if (mode === 'Tasmee') {
                        setQuranFullscreen(true);
                        document.documentElement.requestFullscreen?.().catch(() => {});
                      }
                      showToast(`Marking Mode: ${mode}`);
                    }}
                    className={`rounded-xl py-2 text-xs font-bold transition ${
                      markingMode === mode
                        ? 'bg-[#4A2E1B] text-white shadow-xs'
                        : 'text-[#5A3A22] hover:bg-[#FAF6EE]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Session Date */}
            <div className="md:col-span-2">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6E4D36]">
                <Calendar className="h-3.5 w-3.5 text-[#C69C4B]" />
                Date ({formatDisplayDate(sessionDate)})
              </label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full rounded-2xl border border-[#C69C4B]/40 bg-white px-3 py-2.5 text-sm font-semibold text-[#3D2716] shadow-inner outline-none focus:border-[#C69C4B]"
              />
            </div>
          </div>

          {/* Keyboard Shortcut Legend Strip (Desktop Only) */}
          <div className="mt-4 hidden lg:flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C69C4B]/25 bg-white/80 px-3.5 py-2 text-[11px] text-[#5A3A22]">
            <div className="flex items-center gap-1.5 font-bold text-[#3D2716]">
              <Keyboard className="h-3.5 w-3.5 text-[#C69C4B]" />
              <span>Keyboard Controls:</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  ← / →
                </kbd>{' '}
                Prev/Next Page
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  ↑ / ↓
                </kbd>{' '}
                Switch Tanbeeh/Talqeen
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  Shift+↑/↓
                </kbd>{' '}
                Change Juz
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  + / -
                </kbd>{' '}
                Add/Remove Dot
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  Enter / Space
                </kbd>{' '}
                Green Tick ✓
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  F
                </kbd>{' '}
                Full Page ✓
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  Ctrl+F
                </kbd>{' '}
                Quran Full Screen
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  S
                </kbd>{' '}
                Save Session
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  C
                </kbd>{' '}
                Clear Session
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  Ctrl+Z
                </kbd>{' '}
                Restore Session
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  D
                </kbd>{' '}
                Delete Session
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  H
                </kbd>{' '}
                History
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  N
                </kbd>{' '}
                New Student
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  Ctrl+X
                </kbd>{' '}
                Export PNG
              </span>
              <span>
                <kbd className="rounded bg-[#FAF6EE] px-1.5 py-0.5 font-mono font-bold border border-[#C69C4B]/40">
                  W
                </kbd>{' '}
                WhatsApp Share
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* MAIN SPLIT WORKSPACE: LEFT MISRI MUSHAF | RIGHT MARKING & AHKAAM      */}
      {/* ===================================================================== */}
      <main className="no-print mx-auto max-w-[1600px] px-2.5 pt-3 pb-44 sm:px-6 lg:py-5">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* ================================================================= */}
          {/* LEFT COLUMN (7 COLS) OR CENTERED FULL-SCREEN QURAN ONLY MODE      */}
          {/* ================================================================= */}
          {!mushafHidden && (
          <section
            className={
              quranFullscreen
                ? 'fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden bg-[#FAF6EE] px-2.5 py-1.5 sm:px-4 sm:py-2'
                : 'lg:col-span-7'
            }
          >
            {/* Full-Screen Quran Top HUD: Corner Class Timer + Center City Clock + Tanbeeh/Ahkaam */}
            {quranFullscreen && (() => {
              const activeCity = resolveCityById(clockCityId);
              const activeTz = getEffectiveTimezone(clockCityId, clockTimezone);
              const cityClock = formatCityClock(clockNow, activeTz, language);
              const isRightAligned = studioMode === 'online' && onlineQuranAlign === 'right';

              return (
                <div className="mx-auto mb-1.5 grid w-full max-w-[1520px] shrink-0 grid-cols-1 items-center gap-1.5 md:grid-cols-[1fr_auto_1fr] z-50">
                  {/* Corner 1: Auto-Start Class Duration Timer (Compact) */}
                  <div
                    className={`justify-self-center ${
                      isRightAligned
                        ? 'md:order-3 md:justify-self-end'
                        : 'md:order-1 md:justify-self-start'
                    }`}
                  >
                    <div className="flex items-center gap-2 rounded-xl border border-[#C69C4B]/70 bg-white/95 px-2.5 py-1 shadow-sm backdrop-blur-sm">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              classTimerRunning
                                ? 'bg-emerald-500 animate-pulse shadow-[0_0_6px_rgba(16,185,129,0.7)]'
                                : 'bg-amber-500'
                            }`}
                          />
                          <span
                            className={`text-[9px] font-extrabold uppercase tracking-wider ${
                              classTimerRunning ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {classTimerRunning
                              ? isAr
                                ? 'وقت الحصة'
                                : 'Class Time'
                              : isAr
                              ? 'متوقف'
                              : 'Paused'}
                          </span>
                        </div>
                        <span className="font-mono text-sm sm:text-base font-black tabular-nums tracking-tight text-[#3D2716] leading-none">
                          {formatDurationHMS(classTimerSeconds)}
                        </span>
                      </div>

                      <div className="h-6 w-[1px] bg-[#C69C4B]/30" />

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setClassTimerRunning((r) => !r)}
                          title={
                            classTimerRunning
                              ? isAr
                                ? 'إيقاف مؤقت'
                                : 'Pause Class Timer'
                              : isAr
                              ? 'استئناف'
                              : 'Resume Class Timer'
                          }
                          className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-extrabold transition cursor-pointer ${
                            classTimerRunning
                              ? 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'bg-[#4A2E1B] text-[#E5C271] hover:bg-[#3D2716] shadow-xs'
                          }`}
                        >
                          {classTimerRunning ? (
                            <>
                              <Pause className="h-3 w-3" />
                              <span className="hidden sm:inline">{isAr ? 'إيقاف' : 'Pause'}</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 fill-current" />
                              <span className="hidden sm:inline">{isAr ? 'متابعة' : 'Resume'}</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setClassTimerSeconds(0);
                            setClassTimerRunning(true);
                          }}
                          title={isAr ? 'إعادة ضبط المؤقت' : 'Reset Class Timer'}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#6E4D36] transition hover:bg-[#F3E9D2] hover:text-[#3D2716] cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Center: Compact Stylish City Clock */}
                  <div className="md:order-2 justify-self-center">
                    <div className="relative overflow-hidden rounded-xl border border-[#C69C4B] bg-gradient-to-b from-[#3D2716] via-[#4A2E1B] to-[#321E10] px-3.5 py-1 text-[#FAF6EE] shadow-md">
                      <div className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E5C271]/80 to-transparent" />

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenSettings?.()}
                          title={isAr ? 'تغيير المدينة من الإعدادات' : 'Change clock city in Settings'}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E5C271]/30 bg-[#FAF6EE]/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#E5C271] transition hover:bg-[#FAF6EE]/20 cursor-pointer"
                        >
                          <MapPin className="h-2.5 w-2.5 text-[#E5C271]" />
                          <span>{isAr ? activeCity.nameAr : activeCity.name}</span>
                          <span className="text-[#E5C271]/60">•</span>
                          <span className="font-mono text-[9px] uppercase text-[#E5C271]/90">
                            {cityClock.tzShort}
                          </span>
                        </button>

                        <div className="flex items-baseline gap-1">
                          <span className="font-mono text-lg sm:text-xl font-black tabular-nums tracking-tight text-white">
                            {cityClock.hours}
                            <span className="mx-0.5 text-[#E5C271]">:</span>
                            {cityClock.minutes}
                          </span>
                          <span className="font-mono text-xs font-extrabold tabular-nums text-[#E5C271]">
                            :{cityClock.seconds}
                          </span>
                          {cityClock.dayPeriod && (
                            <span className="ml-0.5 rounded border border-[#E5C271]/35 bg-[#E5C271]/15 px-1 py-0.2 text-[9px] font-extrabold tracking-wider text-[#E5C271]">
                              {cityClock.dayPeriod}
                            </span>
                          )}
                        </div>

                        <div className="hidden lg:flex items-center gap-1 text-[10px] font-semibold tracking-wide text-[#E5C271]/80">
                          <Clock className="h-2.5 w-2.5 text-[#E5C271]/70" />
                          <span>{cityClock.dateLabel}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Corner 2: Compact Upper Tanbeeh / Talqeen & Ahkaam */}
                  <div
                    className={`relative flex flex-col justify-self-center ${
                      isRightAligned
                        ? 'md:order-1 md:justify-self-start items-start'
                        : 'md:order-3 md:justify-self-end items-end'
                    }`}
                  >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOnlineMarkingOpen((o) => !o);
                      setOnlineAhkaamOpen(false);
                    }}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold shadow-sm transition cursor-pointer ${
                      onlineMarkingOpen
                        ? 'border-[#4A2E1B] bg-[#4A2E1B] text-[#E5C271]'
                        : 'border-[#C69C4B] bg-white text-[#3D2716] hover:bg-[#FAF6EE]'
                    }`}
                  >
                    {onlineMarkingOpen ? (
                      <>
                        <X className="h-3 w-3" />
                        <span>{isAr ? 'إغلاق التقييم' : 'Close Marking'}</span>
                      </>
                    ) : (
                      <>
                        <SlidersHorizontal className="h-3 w-3 text-[#C69C4B]" />
                        <span>{isAr ? 'تقييم التنبيه والتلقين' : 'Tanbeeh / Talqeen'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOnlineAhkaamOpen((o) => !o);
                      setOnlineMarkingOpen(false);
                    }}
                    title={isAr ? 'اختيار الأحكام والمخارج' : 'Select Ahkaam & Makharij'}
                    className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold shadow-sm transition cursor-pointer ${
                      onlineAhkaamOpen
                        ? 'border-[#4A2E1B] bg-[#4A2E1B] text-[#E5C271]'
                        : 'border-[#C69C4B] bg-white text-[#3D2716] hover:bg-[#FAF6EE]'
                    }`}
                  >
                    {onlineAhkaamOpen ? (
                      <X className="h-3 w-3" />
                    ) : (
                      <Sparkles className="h-3 w-3 text-[#C69C4B]" />
                    )}
                    <span className={isAr ? 'font-al-kanz text-xs' : ''}>
                      {isAr ? 'الأحكام' : 'Ahkaam'}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[9px] font-extrabold ${
                        onlineAhkaamOpen
                          ? 'bg-[#E5C271]/20 text-[#E5C271]'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {selectedAhkaam.length}
                    </span>
                  </button>
                </div>

                {onlineMarkingOpen && (
                  <div
                    className={`absolute top-full mt-2 z-50 w-72 rounded-2xl border-2 border-[#C69C4B] bg-white p-3.5 shadow-2xl space-y-2.5 ${
                      isRightAligned ? 'left-0' : 'right-0'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[#C69C4B]/25 pb-1.5">
                      <span className="text-xs font-extrabold text-[#3D2716]">
                        {isAr ? `صفحة ${currentPage}` : `Page ${currentPage} Marking`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const bothPassed = currentEval.tanbeehVerified && currentEval.talqeenVerified;
                          updatePageEval(currentPage, {
                            tanbeehVerified: !bothPassed,
                            talqeenVerified: !bothPassed,
                          });
                        }}
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                          fullPagePassed
                            ? 'bg-emerald-600 text-white'
                            : 'border border-emerald-600/40 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {isAr ? 'صفحة كاملة ✓' : 'Full Page ✓'}
                      </button>
                    </div>

                    {/* Tanbeeh Quick Row */}
                    <div className="flex items-center justify-between rounded-xl border border-[#C69C4B]/35 bg-[#FAF6EE] px-2.5 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#3D2716]">
                          {isAr ? 'التنبيه' : 'Tanbeeh'}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-extrabold ${
                            currentEval.tanbeeh > 3
                              ? 'bg-red-100 text-red-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {currentEval.tanbeeh}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updatePageEval(currentPage, (prev) => ({
                              ...prev,
                              tanbeeh: Math.max(0, prev.tanbeeh - 1),
                            }))
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white text-[#3D2716] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePageEval(currentPage, (prev) => ({
                              ...prev,
                              tanbeeh: prev.tanbeeh + 1,
                            }))
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#4A2E1B] text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={currentEval.tanbeeh > 0}
                          onClick={() =>
                            updatePageEval(currentPage, (prev) => ({
                              ...prev,
                              tanbeehVerified: !prev.tanbeehVerified,
                            }))
                          }
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer ${
                            currentEval.tanbeeh > 0
                              ? 'border-stone-200 bg-stone-100 text-stone-300 opacity-60 cursor-not-allowed'
                              : currentEval.tanbeehVerified
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-[#C69C4B]/45 bg-white text-emerald-600'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                        </button>
                      </div>
                    </div>

                    {/* Talqeen Quick Row */}
                    <div className="flex items-center justify-between rounded-xl border border-[#C69C4B]/35 bg-[#FAF6EE] px-2.5 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#3D2716]">
                          {isAr ? 'التلقين' : 'Talqeen'}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-extrabold ${
                            currentEval.talqeen > 3
                              ? 'bg-red-100 text-red-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {currentEval.talqeen}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updatePageEval(currentPage, (prev) => ({
                              ...prev,
                              talqeen: Math.max(0, prev.talqeen - 1),
                            }))
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white text-[#3D2716] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePageEval(currentPage, (prev) => ({
                              ...prev,
                              talqeen: prev.talqeen + 1,
                            }))
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#4A2E1B] text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={currentEval.talqeen > 0}
                          onClick={() =>
                            updatePageEval(currentPage, (prev) => ({
                              ...prev,
                              talqeenVerified: !prev.talqeenVerified,
                            }))
                          }
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer ${
                            currentEval.talqeen > 0
                              ? 'border-stone-200 bg-stone-100 text-stone-300 opacity-60 cursor-not-allowed'
                              : currentEval.talqeenVerified
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-[#C69C4B]/45 bg-white text-emerald-600'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {onlineAhkaamOpen && (
                  <div
                    className={`absolute top-full mt-2 z-50 w-[calc(100vw-2rem)] max-w-sm sm:w-96 rounded-2xl border-2 border-[#C69C4B] bg-white p-3.5 shadow-2xl space-y-2.5 ${
                      isRightAligned ? 'left-0' : 'right-0'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[#C69C4B]/25 pb-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-extrabold text-[#3D2716] ${isAr ? 'font-al-kanz text-sm' : ''}`}>
                          {isAr ? 'الأحكام والمخارج' : 'Ahkaam & Makharij'}
                        </span>
                        <span className="rounded-full border border-emerald-600/25 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                          {selectedAhkaam.length}
                        </span>
                      </div>
                      {selectedAhkaam.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAhkaam([]);
                            showToast('Cleared all selected Ahkaam');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <RotateCcw className="h-2.5 w-2.5" />
                          <span>{isAr ? 'مسح' : 'Clear'}</span>
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C69C4B]" />
                      <input
                        type="text"
                        value={ahkaamSearch}
                        onChange={(e) => setAhkaamSearch(e.target.value)}
                        placeholder={isAr ? 'ابحث في الأحكام...' : 'Filter Ahkaam / Makharij...'}
                        className="w-full rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] py-1.5 pl-8 pr-7 text-xs font-semibold text-[#3D2716] placeholder:text-[#8D6E63]/70 focus:border-[#C69C4B] focus:bg-white focus:outline-none"
                      />
                      {ahkaamSearch && (
                        <button
                          type="button"
                          onClick={() => setAhkaamSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8D6E63] hover:text-[#3D2716] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {renderAhkaamGridTable(true)}
                  </div>
                )}
                  </div>
                </div>
              );
            })()}

            {/* Active Click-to-Mark Mode, Zoom & Quran Full-Screen Control Bar */}
            <div
              className={`flex items-center justify-between border border-[#C69C4B]/35 bg-white shadow-xs shrink-0 ${
                quranFullscreen
                  ? 'relative z-40 mx-auto mb-1 w-fit max-w-full flex-wrap justify-center gap-1.5 overflow-visible rounded-xl px-2.5 py-1'
                  : 'mb-2 flex-wrap gap-2 rounded-2xl px-3.5 py-2'
              }`}
            >
              <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <Highlighter className={quranFullscreen ? 'h-3.5 w-3.5 text-[#C69C4B]' : 'h-4 w-4 text-[#C69C4B]'} />
                <span className={quranFullscreen ? 'text-[11px] font-extrabold text-[#3D2716]' : 'text-xs font-bold text-[#3D2716]'}>
                  {quranFullscreen ? `P.${currentPage}` : 'Click Word to Mark:'}
                </span>

                {/* Premium Juz Select Tab (Hover or Click — Juz 1–30) */}
                <div
                  ref={fullscreenJuzMenuRef}
                  onMouseEnter={() => setFullscreenJuzMenuOpen(true)}
                  onMouseLeave={() => setFullscreenJuzMenuOpen(false)}
                  className="relative shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setFullscreenJuzMenuOpen((o) => !o)}
                    title={isAr ? 'مرر أو اضغط لاختيار الجزء' : 'Hover or click to select Juz (1–30)'}
                    className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                      fullscreenJuzMenuOpen
                        ? 'border-[#4A2E1B] bg-[#4A2E1B] text-[#E5C271] shadow-xs'
                        : 'border-[#C69C4B]/60 bg-gradient-to-b from-[#FFFDF7] to-[#FAF6EE] text-[#3D2716] hover:border-[#C69C4B] hover:shadow-2xs'
                    }`}
                  >
                    <Layers
                      className={`h-3 w-3 ${
                        fullscreenJuzMenuOpen ? 'text-[#E5C271]' : 'text-[#C69C4B]'
                      }`}
                    />
                    <span>{isAr ? `الجزء ${selectedJuz}` : `Juz ${selectedJuz}`}</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform duration-150 ${
                        fullscreenJuzMenuOpen ? 'rotate-180 text-[#E5C271]' : 'text-[#8C6422]'
                      }`}
                    />
                  </button>

                  {fullscreenJuzMenuOpen && (
                    <div className="absolute left-0 top-full z-50 pt-1.5">
                      <div className="w-[290px] sm:w-[324px] rounded-2xl border-2 border-[#C69C4B] bg-[#FFFDF8] p-2.5 shadow-2xl">
                        <div className="mb-2 flex items-center justify-between border-b border-[#C69C4B]/25 pb-1.5">
                          <div className="flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-[#C69C4B]" />
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#3D2716]">
                              {isAr ? 'اختر الجزء' : 'Select Juz'}
                            </span>
                          </div>
                          <span className="rounded-full border border-[#C69C4B]/40 bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-extrabold text-[#8C6422]">
                            {isAr ? `الجزء ${selectedJuz}` : `Juz ${selectedJuz}`}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {JUZ_DATA.map((j) => {
                            const isActive = j.juz === selectedJuz;
                            return (
                              <button
                                key={j.juz}
                                type="button"
                                onClick={() => {
                                  handleSelectJuz(j.juz);
                                  setFullscreenJuzMenuOpen(false);
                                }}
                                className={`rounded-lg px-1.5 py-1.5 text-[11px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                                  isActive
                                    ? 'bg-[#4A2E1B] text-[#E5C271] shadow-xs ring-1 ring-[#C69C4B]'
                                    : 'border border-[#C69C4B]/30 bg-[#FAF6EE] text-[#3D2716] hover:border-[#C69C4B] hover:bg-[#F3E9D2]'
                                }`}
                              >
                                {isAr ? `الجزء ${j.juz}` : `Juz ${j.juz}`}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Murajah Refresh Question Icon in Full Screen */}
                {quranFullscreen && markingMode === 'Murajah' && (
                  <button
                    type="button"
                    disabled={loadingMurajahQ}
                    onClick={() => generateMurajahQuestion(selectedJuz)}
                    title={
                      isAr
                        ? `سؤال جديد من الجزء ${selectedJuz}`
                        : `Refresh Question from Juz ${selectedJuz}`
                    }
                    className="flex items-center gap-1 rounded-lg border border-[#C69C4B]/70 bg-[#4A2E1B] px-2 py-1 text-[10px] font-extrabold text-[#E5C271] shadow-xs transition hover:bg-[#3D2716] active:scale-95 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingMurajahQ ? 'animate-spin' : ''}`} />
                    <span>{isAr ? 'سؤال جديد' : 'Question'}</span>
                  </button>
                )}
              </div>
              <div className={`flex items-center ${quranFullscreen ? 'flex-nowrap gap-1 shrink-0' : 'flex-wrap gap-2'}`}>
                {/* Premium Zoom In / Out Control */}
                <div className="flex items-center gap-0.5 rounded-lg border border-[#C69C4B]/40 bg-[#FAF6EE] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMushafZoom((z) => Math.max(70, z - 10))}
                    disabled={mushafZoom <= 70}
                    title="Zoom Out Quran"
                    className={`flex items-center justify-center rounded-md text-[#3D2716] transition hover:bg-white disabled:opacity-40 cursor-pointer ${
                      quranFullscreen ? 'h-6 w-6' : 'h-7 w-7'
                    }`}
                  >
                    <ZoomOut className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMushafZoom(100)}
                    title="Reset Zoom to 100%"
                    className={`px-1 text-center font-extrabold text-[#5A3A22] hover:text-[#3D2716] cursor-pointer whitespace-nowrap ${
                      quranFullscreen ? 'min-w-[34px] text-[10px]' : 'min-w-[42px] text-[11px]'
                    }`}
                  >
                    {mushafZoom}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setMushafZoom((z) => Math.min(140, z + 10))}
                    disabled={mushafZoom >= 140}
                    title="Zoom In Quran"
                    className={`flex items-center justify-center rounded-md text-[#3D2716] transition hover:bg-white disabled:opacity-40 cursor-pointer ${
                      quranFullscreen ? 'h-6 w-6' : 'h-7 w-7'
                    }`}
                  >
                    <ZoomIn className="h-3 w-3" />
                  </button>
                </div>

                {/* Mushaf Edition Switcher (Misri Text vs Tajweed PDF) */}
                <div className="flex items-center gap-0.5 rounded-lg border border-[#C69C4B]/40 bg-[#FAF6EE] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMushafEdition('misri')}
                    title="Standard 15-Line Misri Mushaf"
                    className={`rounded-md font-bold transition cursor-pointer whitespace-nowrap ${
                      quranFullscreen ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
                    } ${
                      mushafEdition === 'misri'
                        ? 'bg-[#4A2E1B] text-[#E5C271] shadow-2xs'
                        : 'text-[#5A3A22] hover:bg-white'
                    }`}
                  >
                    Misri
                  </button>
                  <button
                    type="button"
                    onClick={() => setMushafEdition('tajweed-pdf')}
                    title="Tajweed Mushaf (Exact Color & Border)"
                    className={`rounded-md font-bold transition cursor-pointer whitespace-nowrap ${
                      quranFullscreen ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
                    } ${
                      mushafEdition === 'tajweed-pdf'
                        ? 'bg-[#4A2E1B] text-[#E5C271] shadow-2xs'
                        : 'text-[#5A3A22] hover:bg-white'
                    }`}
                  >
                    Tajweed
                  </button>
                </div>

                {!quranFullscreen && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveRowFocus('tanbeeh')}
                      className={`rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 px-3 py-1.5 text-xs ${
                        activeRowFocus === 'tanbeeh'
                          ? 'bg-[#4A2E1B] text-white shadow-xs'
                          : 'bg-[#FAF6EE] text-[#5A3A22] hover:bg-[#F3E9D2]'
                      }`}
                    >
                      Tanbeeh ({currentEval.tanbeeh}{currentEval.tanbeehVerified ? ' ✓' : ''})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveRowFocus('talqeen')}
                      className={`rounded-lg font-bold transition cursor-pointer whitespace-nowrap shrink-0 px-3 py-1.5 text-xs ${
                        activeRowFocus === 'talqeen'
                          ? 'bg-[#4A2E1B] text-white shadow-xs'
                          : 'bg-[#FAF6EE] text-[#5A3A22] hover:bg-[#F3E9D2]'
                      }`}
                    >
                      Talqeen ({currentEval.talqeen}{currentEval.talqeenVerified ? ' ✓' : ''})
                    </button>
                  </>
                )}

                {/* Online Mode Shift Left / Center / Right Controls inside Quran Full Screen */}
                {quranFullscreen && studioMode === 'online' && (
                  <div className="flex items-center gap-0.5 rounded-lg border border-[#C69C4B]/40 bg-[#FAF6EE] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setOnlineQuranAlign('left')}
                      title="Shift Quran Left (Empty Right)"
                      className={`flex h-6 w-6 items-center justify-center rounded-md transition cursor-pointer ${
                        onlineQuranAlign === 'left'
                          ? 'bg-[#4A2E1B] text-[#E5C271]'
                          : 'text-[#3D2716] hover:bg-white'
                      }`}
                    >
                      <PanelLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlineQuranAlign('center')}
                      title="Center Quran"
                      className={`flex h-6 w-6 items-center justify-center rounded-md transition cursor-pointer ${
                        onlineQuranAlign === 'center'
                          ? 'bg-[#4A2E1B] text-[#E5C271]'
                          : 'text-[#3D2716] hover:bg-white'
                      }`}
                    >
                      <AlignCenter className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlineQuranAlign('right')}
                      title="Shift Quran Right (Empty Left)"
                      className={`flex h-6 w-6 items-center justify-center rounded-md transition cursor-pointer ${
                        onlineQuranAlign === 'right'
                          ? 'bg-[#4A2E1B] text-[#E5C271]'
                          : 'text-[#3D2716] hover:bg-white'
                      }`}
                    >
                      <PanelRight className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {/* Quran Only Full Screen Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !quranFullscreen;
                    setQuranFullscreen(next);
                    if (next) {
                      document.documentElement.requestFullscreen?.().catch(() => {});
                    } else if (document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    }
                  }}
                  title={quranFullscreen ? 'Exit Quran Full Screen (Esc)' : 'Open Quran Centered in Full Screen'}
                  className={`flex items-center gap-1 rounded-lg border font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    quranFullscreen ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
                  } ${
                    quranFullscreen
                      ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                      : 'border-[#C69C4B]/45 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2]'
                  }`}
                >
                  {quranFullscreen ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Exit</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5 text-[#8C6422]" />
                      <span>Quran Full</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Compact Live Murajah Question Strip inside Full-Screen Quran Mode */}
            {quranFullscreen && markingMode === 'Murajah' && (
              <div className="mx-auto mb-1 flex w-fit max-w-full shrink-0 flex-wrap items-center justify-center gap-2 rounded-xl border border-[#C69C4B]/55 bg-gradient-to-r from-[#FFFDF8] via-[#FAF6EE] to-[#F5ECDC] px-2.5 py-1 shadow-xs">
                <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#8C6422] shrink-0">
                  <Sparkles className="h-3 w-3 text-[#C69C4B]" />
                  <span>{isAr ? `سؤال الجزء ${selectedJuz}` : `Juz ${selectedJuz} Q`}</span>
                </div>

                {loadingMurajahQ && !murajahQuestion ? (
                  <span className="text-[11px] font-semibold text-[#6E4D36]">
                    {isAr ? `جاري اختيار سؤال من الجزء ${selectedJuz}...` : `Picking question from Juz ${selectedJuz}...`}
                  </span>
                ) : murajahQuestion ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setHighlightedQuestionVerseKey(murajahQuestion.verseKey);
                        jumpToPage(murajahQuestion.page);
                      }}
                      title={`Click to open & highlight Page ${murajahQuestion.page}`}
                      className="flex items-center gap-2 rounded-lg border border-[#C69C4B]/40 bg-white px-2.5 py-0.5 transition hover:border-[#C69C4B] hover:bg-[#FAF6EE] cursor-pointer"
                    >
                      <span
                        dir="rtl"
                        lang="ar"
                        className="text-sm font-bold text-[#231712] leading-snug"
                        style={{ fontFamily: "'Amiri Quran', 'Scheherazade New', 'Amiri', serif" }}
                      >
                        {murajahQuestion.openingWords}
                      </span>
                      <span className="text-[10px] font-bold text-[#6E4D36] whitespace-nowrap">
                        • {murajahQuestion.surahName} ({murajahQuestion.ayahNumber}) • P.{murajahQuestion.page}
                      </span>
                    </button>

                    {highlightedQuestionVerseKey && (
                      <button
                        type="button"
                        onClick={() => setHighlightedQuestionVerseKey(null)}
                        title="Clear Ayah Highlight"
                        className="flex h-5 w-5 items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={loadingMurajahQ}
                      onClick={() => generateMurajahQuestion(selectedJuz)}
                      title={`New Question from Juz ${selectedJuz}`}
                      className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#C69C4B]/50 bg-[#4A2E1B] text-[#E5C271] transition hover:bg-[#3D2716] active:scale-95 disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      <RefreshCw className={`h-3 w-3 ${loadingMurajahQ ? 'animate-spin' : ''}`} />
                    </button>
                  </>
                ) : null}
              </div>
            )}

            <div
              ref={fullscreenStageRowRef}
              className={
                quranFullscreen
                  ? `mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 items-center justify-center ${
                      studioMode === 'online' && onlineQuranAlign !== 'center'
                        ? 'flex-col gap-2 md:flex-row md:gap-4 lg:gap-6'
                        : 'gap-4 lg:gap-6'
                    }`
                  : ''
              }
            >
              {/* Fatemi Design PiP Video Call Stage Frame (Split-Screen Bottom on Mobile, Side-by-Side on Desktop) */}
              {quranFullscreen && studioMode === 'online' && onlineQuranAlign !== 'center' && (
                <div
                  ref={pipFrameRef}
                  style={{
                    width: `${Math.round(mushafNaturalSize.w * mushafFullScale)}px`,
                    height: `${Math.round(mushafNaturalSize.h * mushafFullScale)}px`,
                  }}
                  className={`flex shrink-0 items-center justify-center order-2 max-md:!w-full max-md:!h-auto max-md:flex-1 max-md:min-h-0 ${
                    onlineQuranAlign === 'right' ? 'md:order-1' : 'md:order-2'
                  }`}
                >
                  <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[14px] border-2 border-[#C69C4B] bg-gradient-to-b from-[#FFFDF7] via-[#FAF6EE] to-[#F4EBD4]/80 p-2 md:p-3.5 sm:p-4 shadow-[0_14px_38px_-14px_rgba(61,39,22,0.16)]">
                    {/* Inner Fatemi Double Border */}
                    <div className="pointer-events-none absolute inset-1.5 md:inset-2.5 rounded-[14px] md:rounded-[20px] border border-[#C69C4B]/45" />
                    <div className="pointer-events-none absolute hidden md:block inset-3.5 rounded-[16px] border border-[#C69C4B]/20" />

                    {/* Top Fatemi Arch Crest + Smart PiP Controls */}
                    <div className="relative z-10 flex shrink-0 flex-col items-center pt-0.5">
                      <svg viewBox="0 0 220 26" className="hidden md:block h-5 w-48 text-[#C69C4B]" fill="none">
                        <path
                          d="M4 22 C45 22, 78 6, 110 2 C142 6, 175 22, 216 22"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                        <path
                          d="M28 22 C60 22, 85 11, 110 7 C135 11, 160 22, 192 22"
                          stroke="currentColor"
                          strokeWidth="1"
                          opacity="0.6"
                        />
                        <circle cx="110" cy="4" r="2.5" fill="currentColor" />
                      </svg>
                      <div className="mt-1 flex w-full flex-wrap items-center justify-between gap-1.5">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C69C4B]/55 bg-white/95 px-3 py-1 shadow-xs">
                          <Video className="h-3.5 w-3.5 text-[#8C6422]" />
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#3D2716]">
                            {isAr ? 'إطار الاتصال المرئي (PiP)' : 'Live Class • PiP Frame'}
                          </span>
                        </div>
                        {(pipStream || pipEmbedActive) && (
                          <div className="flex items-center gap-1">
                            <span
                              title={
                                isAr
                                  ? 'حماية الخصوصية مفعّلة: بث محلي معزول بدون تتبع'
                                  : 'Privacy Shield Active: Local-only & isolated (no referrer / no server upload)'
                              }
                              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700"
                            >
                              <ShieldCheck className="h-2.5 w-2.5" />
                              <span>{isAr ? 'آمن' : 'Private'}</span>
                            </span>
                            {pipStream && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setPipFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
                                  title={pipFitMode === 'contain' ? 'Fill Frame' : 'Fit Whole Video'}
                                  className="rounded-lg border border-[#C69C4B]/45 bg-white/95 px-2 py-1 text-[10px] font-bold text-[#3D2716] transition hover:bg-[#FAF6EE] cursor-pointer"
                                >
                                  {pipFitMode === 'contain' ? (isAr ? 'ملء' : 'Fill') : isAr ? 'احتواء' : 'Fit'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPipZoom((z) => (z >= 1.5 ? 1 : Number((z + 0.25).toFixed(2))))}
                                  title={isAr ? 'تكبير/قص الفيديو' : 'Zoom / Crop Student View'}
                                  className="rounded-lg border border-[#C69C4B]/45 bg-white/95 px-1.5 py-1 text-[10px] font-bold text-[#3D2716] transition hover:bg-[#FAF6EE] cursor-pointer"
                                >
                                  {pipZoom}x
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPipFloating((f) => !f)}
                                  title={
                                    pipFloating
                                      ? isAr
                                        ? 'إرجاع الفيديو داخل الإطار'
                                        : 'Dock Video Back Inside Frame'
                                      : isAr
                                      ? 'فك الفيديو وتحريكه بحرية على الشاشة'
                                      : 'Float Call Window'
                                  }
                                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white/95 text-[#3D2716] transition hover:bg-[#FAF6EE] cursor-pointer"
                                >
                                  {pipFloating ? <Minimize2 className="h-3 w-3" /> : <Move className="h-3 w-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={startPipCapture}
                                  title={isAr ? 'تغيير نافذة المكالمة' : 'Switch Video Call Window'}
                                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white/95 text-[#3D2716] transition hover:bg-[#FAF6EE] cursor-pointer"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                </button>
                              </>
                            )}
                            {pipEmbedActive && (
                              <button
                                type="button"
                                onClick={() => setPipEmbedUrl((u) => u)}
                                title={isAr ? 'إعادة تحميل المكالمة' : 'Reload Call'}
                                className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white/95 text-[#3D2716] transition hover:bg-[#FAF6EE] cursor-pointer"
                              >
                                <RefreshCw className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => stopPipCapture(false)}
                              title={isAr ? 'إغلاق' : 'Disconnect Video'}
                              className="flex h-6 w-6 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Center Video Call PiP Stage */}
                    <div className="relative z-10 my-1.5 md:my-2.5 flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-xl md:rounded-2xl border border-dashed border-[#C69C4B]/50 bg-white/60 text-center shadow-inner">
                      {pipEmbedActive && pipEmbedUrl ? (
                        <div className="relative flex h-full w-full flex-col bg-[#1C120B]">
                          <iframe
                            src={pipEmbedUrl}
                            title="Interactive Call Frame"
                            referrerPolicy="no-referrer"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-presentation"
                            allow="camera; microphone; display-capture; autoplay; clipboard-write; fullscreen"
                            className="h-full w-full flex-1 border-0"
                          />
                          {/* Quick In-Frame Bar for Embedded Call */}
                          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#C69C4B]/50 bg-[#1C120B]/85 px-2.5 py-1.5 shadow-xl backdrop-blur-md">
                            <button
                              type="button"
                              onClick={() =>
                                showToast(
                                  isAr
                                    ? 'لكتم الميكروفون الخاص بك استخدم زر الكتم داخل المكالمة (Meet: Ctrl+D • Zoom: Alt+A • Teams: Ctrl+Shift+M • Jitsi: M)'
                                    : 'To mute your mic so others cannot hear you, use the call app button (Meet: Ctrl+D • Zoom: Alt+A • Teams: Ctrl+Shift+M • Jitsi: M)'
                                )
                              }
                              title={
                                isAr
                                  ? 'إرشاد كتم الميكروفون الخاص بك'
                                  : 'Mic Mute Tip (browser blocks muting cross-origin calls)'
                              }
                              className="flex h-8 items-center gap-1 rounded-full bg-white/15 px-3 text-[11px] font-bold text-white transition hover:bg-white/25 cursor-pointer"
                            >
                              <MicOff className="h-3.5 w-3.5 text-[#E5C271]" />
                              <span>{isAr ? 'كتم المايك' : 'Mic Tip'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const cur = pipEmbedUrl;
                                setPipEmbedUrl('');
                                setTimeout(() => setPipEmbedUrl(cur), 50);
                              }}
                              title={isAr ? 'إعادة الانضمام' : 'Rejoin Call'}
                              className="flex h-8 items-center gap-1 rounded-full bg-white/15 px-3 text-[11px] font-bold text-white transition hover:bg-white/25 cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5 text-[#E5C271]" />
                              <span>{isAr ? 'إعادة' : 'Rejoin'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => stopPipCapture(true)}
                              title={isAr ? 'إنهاء المكالمة' : 'End / Cut Call'}
                              className="flex h-8 items-center gap-1 rounded-full bg-rose-600 px-3 text-[11px] font-bold text-white transition hover:bg-rose-700 cursor-pointer"
                            >
                              <PhoneOff className="h-3.5 w-3.5" />
                              <span>{isAr ? 'إنهاء' : 'Cut'}</span>
                            </button>
                          </div>
                        </div>
                      ) : pipStream && !pipFloating ? (
                        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#1C120B]">
                          <video
                            ref={pipVideoRef}
                            autoPlay
                            playsInline
                            muted={pipMicMuted}
                            style={{
                              transform: `${pipMirrored ? 'scaleX(-1) ' : ''}scale(${pipZoom})`,
                            }}
                            className={`h-full w-full transition-transform duration-200 ${
                              pipFitMode === 'cover' ? 'object-cover' : 'object-contain'
                            } ${pipVideoPaused ? 'opacity-10 blur-sm' : 'opacity-100'}`}
                          />

                          {pipVideoPaused && (
                            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#1C120B]/70 text-[#FAF6EE]">
                              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-[#C69C4B]/60 bg-[#4A2E1B]/90">
                                <VideoOff className="h-6 w-6 text-[#E5C271]" />
                              </div>
                              <span className="text-xs font-extrabold tracking-wide">
                                {isAr ? 'تم إيقاف عرض الفيديو مؤقتاً' : 'Video Feed Paused'}
                              </span>
                            </div>
                          )}

                          {/* Platform-Style In-Frame Call Controls (Mute, Video, Zoom, Mirror, Rejoin, Cut) */}
                          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#C69C4B]/55 bg-[#1C120B]/85 px-2.5 py-1.5 shadow-2xl backdrop-blur-md">
                            <button
                              type="button"
                              onClick={handleTogglePipMic}
                              title={
                                pipMicMuted
                                  ? isAr
                                    ? 'إلغاء كتم صوت المكالمة الوارد (ملاحظة: اكتم المايك من تطبيق المكالمة)'
                                    : 'Unmute Incoming Call Audio (to mute your mic, use the call app)'
                                  : isAr
                                  ? 'كتم صوت المكالمة الوارد فقط (ملاحظة: اكتم المايك من تطبيق المكالمة)'
                                  : 'Mute Incoming Call Audio only (to mute your mic, use the call app)'
                              }
                              className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer ${
                                pipMicMuted
                                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                                  : 'bg-white/15 text-white hover:bg-white/25'
                              }`}
                            >
                              {pipMicMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                            </button>

                            <button
                              type="button"
                              onClick={handleTogglePipVideo}
                              title={pipVideoPaused ? (isAr ? 'تشغيل الفيديو' : 'Resume Video') : (isAr ? 'إيقاف الفيديو' : 'Pause / Hide Video')}
                              className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer ${
                                pipVideoPaused
                                  ? 'bg-amber-500 text-[#1C120B] hover:bg-amber-400'
                                  : 'bg-white/15 text-white hover:bg-white/25'
                              }`}
                            >
                              {pipVideoPaused ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                            </button>

                            <button
                              type="button"
                              onClick={() => setPipMirrored((m) => !m)}
                              title={isAr ? 'عكس الصورة' : 'Mirror Video'}
                              className={`flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer ${
                                pipMirrored
                                  ? 'bg-[#C69C4B] text-[#1C120B]'
                                  : 'bg-white/15 text-white hover:bg-white/25'
                              }`}
                            >
                              <FlipHorizontal2 className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setPipZoom((z) => (z >= 1.5 ? 1 : Number((z + 0.25).toFixed(2))))}
                              title={isAr ? 'تكبير' : 'Zoom / Crop'}
                              className="flex h-8 items-center justify-center rounded-full bg-white/15 px-2 text-[11px] font-extrabold text-[#E5C271] transition hover:bg-white/25 cursor-pointer"
                            >
                              {pipZoom}x
                            </button>

                            <button
                              type="button"
                              onClick={startPipCapture}
                              title={isAr ? 'إعادة الربط / تغيير النافذة' : 'Rejoin / Switch Call Window'}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#E5C271] transition hover:bg-white/25 cursor-pointer"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => stopPipCapture(true)}
                              title={isAr ? 'إنهاء المكالمة' : 'Cut / End Call'}
                              className="flex h-8 items-center gap-1 rounded-full bg-rose-600 px-3 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-rose-700 cursor-pointer"
                            >
                              <PhoneOff className="h-3.5 w-3.5" />
                              <span>{isAr ? 'إنهاء' : 'Cut'}</span>
                            </button>
                          </div>
                        </div>
                      ) : pipStream && pipFloating ? (
                        <div className="flex flex-col items-center justify-center p-5">
                          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#8C6422] shadow-xs">
                            <Move className="h-6 w-6" />
                          </div>
                          <p className="text-sm font-extrabold text-[#3D2716]">
                            {isAr ? 'الفيديو في نافذة عائمة متحركة' : 'Video Restored as Movable PiP'}
                          </p>
                          <p className="mt-1 max-w-xs text-[11px] font-medium text-[#6E4D36]">
                            {isAr
                              ? 'يمكنك سحب النافذة لأي مكان على الشاشة أو إرجاعها داخل الإطار'
                              : 'Drag the floating call window anywhere on screen, or dock it back here'}
                          </p>
                          <button
                            type="button"
                            onClick={() => setPipFloating(false)}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#4A2E1B] px-3.5 py-1.5 text-xs font-bold text-[#E5C271] shadow-xs transition hover:bg-[#3D2716] cursor-pointer"
                          >
                            <Minimize2 className="h-3.5 w-3.5" />
                            {isAr ? 'إرجاع داخل الإطار' : 'Dock Back Inside Frame'}
                          </button>
                        </div>
                      ) : pipCallEnded ? (
                        <div className="flex flex-col items-center justify-center p-5">
                          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600 shadow-xs">
                            <PhoneOff className="h-7 w-7" />
                          </div>
                          <p className="text-sm sm:text-base font-extrabold text-[#3D2716]">
                            {isAr ? 'تم إنهاء عرض المكالمة' : 'Call Ended'}
                          </p>
                          <p className="mt-1 max-w-xs text-xs font-medium text-[#6E4D36]">
                            {isAr
                              ? 'اضغط إعادة الانضمام للرجوع إلى نافذة المكالمة مباشرة'
                              : 'Click Rejoin to reconnect your call window or link'}
                          </p>
                          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (pipEmbedUrl) {
                                  handleConnectEmbedCall(pipEmbedUrl);
                                } else {
                                  startPipCapture();
                                }
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C69C4B] bg-[#4A2E1B] px-4 py-2 text-xs font-extrabold text-[#E5C271] shadow-sm transition hover:bg-[#3D2716] cursor-pointer"
                            >
                              <RefreshCw className="h-4 w-4" />
                              <span>{isAr ? 'إعادة الانضمام' : 'Rejoin Call'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPipCallEnded(false)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#C69C4B]/45 bg-white px-3 py-2 text-xs font-bold text-[#3D2716] transition hover:bg-[#FAF6EE] cursor-pointer"
                            >
                              <span>{isAr ? 'تغيير المصدر' : 'Change Source'}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="relative flex h-full w-full flex-col items-center justify-center p-2.5 md:p-5 overflow-y-auto">
                          {/* Subtle Video Call Viewfinder Corner Brackets */}
                          <span className="pointer-events-none absolute left-2 top-2 md:left-3 md:top-3 h-3 w-3 md:h-4 md:w-4 rounded-tl-md border-l-2 border-t-2 border-[#C69C4B]/65" />
                          <span className="pointer-events-none absolute right-2 top-2 md:right-3 md:top-3 h-3 w-3 md:h-4 md:w-4 rounded-tr-md border-r-2 border-t-2 border-[#C69C4B]/65" />
                          <span className="pointer-events-none absolute bottom-2 left-2 md:bottom-3 md:left-3 h-3 w-3 md:h-4 md:w-4 rounded-bl-md border-b-2 border-l-2 border-[#C69C4B]/65" />
                          <span className="pointer-events-none absolute bottom-2 right-2 md:bottom-3 md:right-3 h-3 w-3 md:h-4 md:w-4 rounded-br-md border-b-2 border-r-2 border-[#C69C4B]/65" />

                          <div className="mb-1.5 md:mb-3 flex h-9 w-9 md:h-14 md:w-14 shrink-0 items-center justify-center rounded-xl md:rounded-2xl border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#8C6422] shadow-xs">
                            <Video className="h-5 w-5 md:h-7 md:w-7 opacity-85" />
                          </div>
                          <p className="text-xs md:text-base font-extrabold text-[#3D2716]">
                            {isAr ? 'ضع أو اربط نافذة الاتصال المرئي هنا' : 'Connect Call Inside This Frame'}
                          </p>
                          <p className="mt-1 hidden sm:block max-w-sm text-xs font-medium leading-relaxed text-[#6E4D36]">
                            {isAr
                              ? 'اربط نافذة زووم أو ميت أو واتساب داخل الإطار مع أزرار كتم الصوت وإيقاف الفيديو وإنهاء المكالمة وإعادة الانضمام'
                              : 'Dock Zoom, Meet, WhatsApp, or paste an interactive call link here — with Mute, Video, Cut & Rejoin controls inside the frame'}
                          </p>

                          <div className="mt-2 md:mt-4 flex flex-wrap items-center justify-center gap-1.5 md:gap-2">
                            <button
                              type="button"
                              onClick={startPipCapture}
                              className="inline-flex items-center gap-1.5 md:gap-2 rounded-xl border border-[#C69C4B] bg-[#4A2E1B] px-3 py-1.5 md:px-4 md:py-2 text-[11px] md:text-xs font-extrabold text-[#E5C271] shadow-sm transition hover:bg-[#3D2716] cursor-pointer"
                            >
                              <MonitorPlay className="h-3.5 w-3.5 md:h-4 md:w-4" />
                              <span>
                                {isAr ? 'ربط نافذة المكالمة تلقائياً' : 'Connect Call Window (Auto-Fit)'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setPipUrlMode((u) => !u)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C69C4B]/60 bg-white px-3 py-1.5 md:px-3.5 md:py-2 text-[11px] md:text-xs font-extrabold text-[#3D2716] shadow-xs transition hover:bg-[#FAF6EE] cursor-pointer"
                            >
                              <Link className="h-3.5 w-3.5 text-[#8C6422]" />
                              <span>{isAr ? 'رابط مكالمة تفاعلي' : 'Interactive Call Link'}</span>
                            </button>
                          </div>

                          {pipUrlMode && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleConnectEmbedCall();
                              }}
                              className="mt-3 flex w-full max-w-sm items-center gap-1.5 rounded-xl border border-[#C69C4B]/50 bg-white p-1.5 shadow-sm"
                            >
                              <input
                                type="text"
                                value={pipEmbedInput}
                                onChange={(e) => setPipEmbedInput(e.target.value)}
                                placeholder="https://meet.jit.si/your-room"
                                className="min-w-0 flex-1 bg-transparent px-2 py-1 text-xs font-semibold text-[#3D2716] outline-none"
                              />
                              <button
                                type="submit"
                                className="shrink-0 rounded-lg bg-[#4A2E1B] px-3 py-1.5 text-[11px] font-extrabold text-[#E5C271] hover:bg-[#3D2716] cursor-pointer"
                              >
                                {isAr ? 'فتح' : 'Open'}
                              </button>
                            </form>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Bottom Fatemi Studio Footer — Selected Student Name */}
                    <div className="relative z-10 shrink-0 pt-0.5">
                      <div className="flex items-center justify-between gap-2 rounded-xl md:rounded-2xl border border-[#C69C4B]/55 bg-white/95 px-2.5 py-1 md:px-3.5 md:py-2 shadow-xs">
                        <div className="flex min-w-0 items-center gap-2 md:gap-2.5">
                          <div className="flex h-6 w-6 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-lg md:rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#8C6422]">
                            <User className="h-3.5 w-3.5 md:h-4 md:w-4" />
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="text-[8px] md:text-[9px] font-bold uppercase tracking-wider text-[#8C6422]">
                              {isAr ? 'الطالب المختار' : 'Selected Student'}
                            </div>
                            <div className="truncate text-xs md:text-sm font-extrabold text-[#3D2716]">
                              {studentName || (isAr ? 'اختر طالباً' : 'No Student Selected')}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            classTimerRunning
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-[#FAF6EE] text-[#8C6422] border border-[#C69C4B]/40'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              classTimerRunning ? 'bg-emerald-500 animate-pulse' : 'bg-[#C69C4B]'
                            }`}
                          />
                          {classTimerRunning ? (isAr ? 'مباشر' : 'Live') : isAr ? 'جاهز' : 'Ready'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Quran Column (Auto-Fitted Mushaf — Top Split on Mobile, Side-by-Side on Desktop) */}
              <div
                className={
                  quranFullscreen
                    ? `flex min-h-0 flex-col items-center justify-center ${
                        studioMode === 'online' && onlineQuranAlign !== 'center'
                          ? `w-full max-md:flex-[1.35] max-md:order-1 md:h-full md:w-fit md:max-w-full md:shrink-0 ${
                              onlineQuranAlign === 'right' ? 'md:order-2' : 'md:order-1'
                            }`
                          : 'h-full w-full flex-1'
                      }`
                    : ''
                }
              >
            {/* SOLID CREAM MISRI MUSHAF PAGE FRAME (SINGLE NORMAL BORDER) */}
            <div
              ref={mushafStageRef}
              className={
                quranFullscreen
                  ? 'flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden'
                  : ''
              }
            >
              <div
                style={
                  quranFullscreen
                    ? {
                        width: `${Math.round(mushafNaturalSize.w * mushafFullScale)}px`,
                        height: `${Math.round(mushafNaturalSize.h * mushafFullScale)}px`,
                      }
                    : undefined
                }
                className={quranFullscreen ? 'relative shrink-0' : ''}
              >
            <div
              ref={mushafCardRef}
              style={
                quranFullscreen
                  ? ({
                      width: '545px',
                      transform: `scale(${mushafFullScale})`,
                      transformOrigin: 'top left',
                      '--mushaf-zoom': 1,
                    } as React.CSSProperties)
                  : ({
                      '--mushaf-zoom': mushafZoom / 100,
                      ...(mushafEdition === 'tajweed-pdf'
                        ? { maxWidth: `${Math.round(545 * (mushafZoom / 100))}px` }
                        : {}),
                    } as React.CSSProperties)
              }
              className={`overflow-hidden rounded-[14px] border-2 border-[#C69C4B] bg-[#FAF6EE] p-2.5 sm:p-3 lg:p-3.5 shadow-[0_14px_38px_-14px_rgba(61,39,22,0.16)] ${
                quranFullscreen ? 'w-[545px]' : 'w-full lg:max-w-[545px] mx-auto'
              }`}
            >
              <div
                key={`mushaf-turn-${currentPage}`}
                className={pageTurnDir === 'next' ? 'animate-mushaf-next' : 'animate-mushaf-prev'}
              >
                {/* Top Header with Juz (Right) & Surah (Left) */}
                <div
                  dir="rtl"
                  className="mb-2 flex items-center justify-between border-b border-[#C69C4B]/40 pb-1.5 px-1 text-xs sm:text-sm font-bold text-[#3D2716]"
                  style={{ fontFamily: "'Amiri', serif" }}
                >
                  <span className="rounded-sm bg-[#FFFDF7] px-2.5 py-0.5">
                    ٱلْجُزْءُ {toArabicDigits(pageHeaderMeta.juz)}
                  </span>
                  <span className="text-[10px] font-sans font-extrabold tracking-wider text-[#6E4D36]">
                    {markingMode.toUpperCase()} • {currentPage}
                  </span>
                  <span className="rounded-sm bg-[#FFFDF7] px-2.5 py-0.5">
                    {pageHeaderMeta.surahNames}
                  </span>
                </div>

                {/* Inner Solid Cream Mushaf Paper (No Extra Border) */}
                <div className="rounded-lg bg-[#FFFEFA] px-2 py-2 sm:px-4 sm:py-2.5 lg:px-4 lg:py-2">

                {fetchError && (
                  <div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-900">
                    {fetchError}
                  </div>
                )}

                {highlightedQuestionVerseKey && (
                  <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/70 bg-gradient-to-r from-amber-50 via-[#FFF8E7] to-amber-50 px-3 py-1.5 text-xs shadow-2xs">
                    <div className="flex items-center gap-1.5 font-bold text-[#7A5912]">
                      <Highlighter className="h-3.5 w-3.5 text-[#C69C4B]" />
                      <span>Question Ayah Highlighted ({highlightedQuestionVerseKey})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHighlightedQuestionVerseKey(null)}
                      title="Remove Ayah Highlight"
                      className="flex items-center gap-1 rounded-lg border border-[#C69C4B]/50 bg-white px-2 py-0.5 text-[11px] font-bold text-[#3D2716] transition hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                )}

                {mushafEdition === 'tajweed-pdf' ? (
                  <TajweedPdfMushaf
                    currentPage={currentPage}
                    mushafLines={mushafLines}
                    markedWords={markedWords}
                    highlightedQuestionVerseKey={highlightedQuestionVerseKey}
                    onWordClick={handleQuranWordClick}
                    onAerabSelect={handleAerabSelect}
                    quranFullscreen={quranFullscreen}
                  />
                ) : loadingPage ? (
                  <div className="flex min-h-[540px] flex-col items-center justify-center gap-3 text-[#6E4D36]">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#C69C4B]/30 border-t-[#C69C4B]" />
                    <p className="text-sm font-semibold">Loading Misri Mushaf Page {currentPage}...</p>
                  </div>
                ) : mushafLines && mushafLines.length > 0 ? (
                  /* AUTHENTIC 15-LINE ORIGINAL MISRI MUSHAF PAGE */
                  <div
                    dir="rtl"
                    lang="ar"
                    className="min-h-[340px] lg:min-h-0 bg-[#FFFEFA] px-0.5 py-0.5 sm:px-2 lg:px-1 space-y-0.5 antialiased"
                    style={{
                      textRendering: 'geometricPrecision',
                      WebkitFontSmoothing: 'antialiased',
                    }}
                  >
                    {mushafLines.map((row, rIdx) => {
                      if (row.kind === 'surah_header') {
                        return (
                          <div
                            key={`sh-${row.surah.number}-${rIdx}`}
                            className="my-1.5 overflow-hidden rounded-lg border-2 border-[#C69C4B] bg-gradient-to-r from-[#F3E5C0] via-[#FFF8E7] to-[#F3E5C0] py-1 text-center shadow-2xs"
                          >
                            <div className="flex items-center justify-between px-4">
                              <span className="text-[11px] font-sans font-bold text-[#8C6422]">
                                {row.surah.englishName}
                              </span>
                              <h2
                                className="text-lg sm:text-xl font-bold text-[#3D2716]"
                                style={{ fontFamily: "'Amiri', serif" }}
                              >
                                {row.surah.name}
                              </h2>
                              <span className="text-[11px] font-sans font-bold text-[#8C6422]">
                                سورة {toArabicDigits(row.surah.number)}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      if (row.kind === 'bismillah') {
                        return (
                          <p
                            key={`bis-${row.surahNumber}-${rIdx}`}
                            className="py-1 text-center text-xl sm:text-2xl text-[#3D2716]"
                            style={{ fontFamily: "'Amiri Quran', 'Scheherazade New', 'Amiri', serif" }}
                          >
                            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                          </p>
                        );
                      }

                      const isShortLine = currentPage <= 2 || row.items.length <= 4;
                      return (
                        <div
                          key={`line-${row.lineNumber}-${rIdx}`}
                          className={`flex flex-nowrap items-center border-b border-[#EFE8D5] py-[1px] ${
                            quranFullscreen
                              ? 'text-[21px] leading-[1.68]'
                              : 'text-[clamp(11.5px,3.2vw,18px)] sm:text-[clamp(15px,2.5vw,21px)] lg:text-[calc(21px*var(--mushaf-zoom,1))] leading-[1.85] lg:leading-[1.68]'
                          } text-[#1E1610] whitespace-nowrap last:border-b-0 ${
                            isShortLine ? 'justify-center gap-x-2' : 'justify-between gap-x-0.5'
                          }`}
                          style={{
                            fontFamily: "'Amiri Quran', 'Scheherazade New', 'Amiri', serif",
                          }}
                        >
                          {row.items.map((item: any, iIdx: number) => {
                            if (item.kind === 'end') {
                              return (
                                <span
                                  key={`end-${item.ayah.number}-${iIdx}`}
                                  className="mx-0.5 inline-flex h-5 w-5 sm:h-5.5 sm:w-5.5 lg:h-5.5 lg:w-5.5 shrink-0 items-center justify-center rounded-full border border-[#C69C4B] bg-[#FBF4E2] align-middle text-[9px] sm:text-[10px] lg:text-[11px] font-bold text-[#7A5912]"
                                  style={{ fontFamily: "'Amiri', serif" }}
                                  title={`Ayah ${item.ayah.numberInSurah}`}
                                >
                                  ﴿{toArabicDigits(item.ayah.numberInSurah)}﴾
                                </span>
                              );
                            }

                            const wordKey = `${currentPage}-${item.ayah.number}-${item.wordIdx}`;
                            const mark = markedWords[wordKey];
                            const countForRow = mark ? currentEval[mark.type] : 0;
                            const isQuestionAyah =
                              highlightedQuestionVerseKey ===
                              `${item.ayah.surah.number}:${item.ayah.numberInSurah}`;

                            const hasAerabMarks = Boolean(mark?.aerabIndices?.length);
                            let markStyle = isQuestionAyah
                              ? 'bg-amber-100/95 text-[#3D2716] ring-1 ring-[#D4AF37]/80 rounded-md px-0.5 shadow-2xs transition-colors cursor-pointer'
                              : 'hover:bg-[#C69C4B]/20 rounded-md px-0.5 transition-colors cursor-pointer';
                            if (mark) {
                              if (hasAerabMarks) {
                                markStyle =
                                  'bg-stone-300/85 text-stone-900 ring-1 ring-stone-400 rounded-md px-0.5 lg:px-1 cursor-pointer font-bold';
                              } else if (mark.type === 'tanbeeh') {
                                if (countForRow <= 2) {
                                  markStyle =
                                    'bg-emerald-200/90 text-emerald-950 ring-1 ring-emerald-500 rounded-md px-0.5 lg:px-1 cursor-pointer font-bold';
                                } else if (countForRow === 3) {
                                  markStyle =
                                    'bg-yellow-200/90 text-yellow-950 ring-1 ring-yellow-500 rounded-md px-0.5 lg:px-1 cursor-pointer font-bold';
                                } else {
                                  markStyle =
                                    'bg-red-200/90 text-red-950 ring-1 ring-red-500 rounded-md px-0.5 lg:px-1 cursor-pointer font-bold';
                                }
                              } else {
                                markStyle =
                                  'bg-red-200/90 text-red-950 ring-1 ring-red-500 rounded-md px-0.5 lg:px-1 cursor-pointer font-bold';
                              }
                            }

                            return (
                              <span
                                key={wordKey}
                                onClick={() =>
                                  handleQuranWordClick(item.ayah, item.wordIdx, item.text)
                                }
                                onMouseEnter={(e) => {
                                  cancelMisriHoverClose();
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  setHoveredMisriWord({
                                    wordKey,
                                    ayah: item.ayah,
                                    wordIdx: item.wordIdx,
                                    text: item.text,
                                    surah:
                                      item.ayah.surah.englishName ||
                                      `Surah ${item.ayah.surah.number}`,
                                    ayahNum: item.ayah.numberInSurah,
                                    x: Math.min(window.innerWidth - 130, Math.max(130, rect.left + rect.width / 2)),
                                    y: rect.top,
                                    bottomY: rect.bottom,
                                  });
                                }}
                                onMouseLeave={scheduleMisriHoverClose}
                                title="Hover to select Aerab or click to toggle mark"
                                className={`tajweed-word inline-block ${markStyle}`}
                              >
                                {hasAerabMarks ? (
                                  <MarkedArabicWord
                                    text={item.text}
                                    tajweedHtml={item.tajweedHtml}
                                    aerabIndices={mark.aerabIndices}
                                  />
                                ) : item.tajweedHtml ? (
                                  <span dangerouslySetInnerHTML={{ __html: item.tajweedHtml }} />
                                ) : (
                                  item.text
                                )}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    dir="rtl"
                    lang="ar"
                    className="min-h-[540px] rounded-xl border border-[#C69C4B]/25 bg-[#FFFDF9] px-3 py-4 sm:px-6 sm:py-5 shadow-inner"
                  >
                    {groupedSurahSections.map((section, sIdx) => (
                      <div key={`${section.surah.number}-${sIdx}`} className="mb-4 last:mb-0">
                        {section.startsOnThisPage && (
                          <div className="my-3 overflow-hidden rounded-xl border-2 border-[#C69C4B] bg-gradient-to-r from-[#F3E5C0] via-[#FFF8E7] to-[#F3E5C0] py-2 text-center shadow-xs">
                            <div className="flex items-center justify-between px-4">
                              <span className="text-xs font-sans font-semibold text-[#8C6422]">
                                آياتها {toArabicDigits(section.surah.numberOfAyahs || '')}
                              </span>
                              <h2
                                className="text-xl sm:text-2xl font-bold text-[#3D2716]"
                                style={{ fontFamily: "'Amiri', serif" }}
                              >
                                {section.surah.name}
                              </h2>
                              <span className="text-xs font-sans font-semibold text-[#8C6422]">
                                {section.surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
                              </span>
                            </div>
                            {section.surah.number !== 1 && section.surah.number !== 9 && (
                              <p
                                className="mt-1.5 border-t border-[#C69C4B]/30 pt-1.5 text-xl sm:text-2xl text-[#3D2716]"
                                style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                              >
                                بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                              </p>
                            )}
                          </div>
                        )}

                        <div
                          className="text-justify text-[25px] leading-[2.35] sm:text-[30px] sm:leading-[2.45] text-[#231712]"
                          style={{
                            fontFamily: "'Scheherazade New', 'Amiri Quran', 'Amiri', serif",
                            textAlignLast: 'center'
                          }}
                        >
                          {section.ayahs.map((ayah) => {
                            let cleanText = ayah.text;
                            const bismillahPrefix = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ';
                            if (
                              section.surah.number !== 1 &&
                              ayah.numberInSurah === 1 &&
                              cleanText.startsWith(bismillahPrefix)
                            ) {
                              cleanText = cleanText.slice(bismillahPrefix.length);
                            }

                            const words = cleanText.split(/\s+/).filter(Boolean);

                            return (
                              <React.Fragment key={ayah.number}>
                                {words.map((word, wIdx) => {
                                  const wordKey = `${currentPage}-${ayah.number}-${wIdx}`;
                                  const mark = markedWords[wordKey];
                                  const countForRow = mark ? currentEval[mark.type] : 0;

                                  // Grey only when aerab is selected; otherwise Tanbeeh: green (1-2) / yellow (3), above 3 or Talqeen: red
                                  const hasAerabMarks = Boolean(mark?.aerabIndices?.length);
                                  let markStyle =
                                    'hover:bg-[#C69C4B]/20 rounded-md px-1 transition-colors cursor-pointer';
                                  if (mark) {
                                    if (hasAerabMarks) {
                                      markStyle =
                                        'bg-stone-300/85 text-stone-900 ring-1 ring-stone-400 rounded-md px-1.5 cursor-pointer font-bold';
                                    } else if (mark.type === 'tanbeeh') {
                                      if (countForRow <= 2) {
                                        markStyle =
                                          'bg-emerald-200/90 text-emerald-950 ring-1 ring-emerald-500 rounded-md px-1.5 cursor-pointer font-bold';
                                      } else if (countForRow === 3) {
                                        markStyle =
                                          'bg-yellow-200/90 text-yellow-950 ring-1 ring-yellow-500 rounded-md px-1.5 cursor-pointer font-bold';
                                      } else {
                                        markStyle =
                                          'bg-red-200/90 text-red-950 ring-1 ring-red-500 rounded-md px-1.5 cursor-pointer font-bold';
                                      }
                                    } else {
                                      markStyle =
                                        'bg-red-200/90 text-red-950 ring-1 ring-red-500 rounded-md px-1.5 cursor-pointer font-bold';
                                    }
                                  }

                                  return (
                                    <React.Fragment key={wordKey}>
                                      <span
                                        onClick={() => handleQuranWordClick(ayah, wIdx, word)}
                                        onMouseEnter={(e) => {
                                          cancelMisriHoverClose();
                                          const rect = e.currentTarget.getBoundingClientRect();
                                          setHoveredMisriWord({
                                            wordKey,
                                            ayah,
                                            wordIdx: wIdx,
                                            text: word,
                                            surah:
                                              ayah.surah.englishName ||
                                              `Surah ${ayah.surah.number}`,
                                            ayahNum: ayah.numberInSurah,
                                            x: Math.min(window.innerWidth - 130, Math.max(130, rect.left + rect.width / 2)),
                                            y: rect.top,
                                            bottomY: rect.bottom,
                                          });
                                        }}
                                        onMouseLeave={scheduleMisriHoverClose}
                                        title="Hover to select Aerab or click to toggle mark"
                                        className={`inline-block ${markStyle}`}
                                      >
                                        {hasAerabMarks ? (
                                          <MarkedArabicWord
                                            text={word}
                                            aerabIndices={mark.aerabIndices}
                                          />
                                        ) : (
                                          word
                                        )}
                                      </span>{' '}
                                    </React.Fragment>
                                  );
                                })}

                                {/* Ayah End Medallion */}
                                <span
                                  className="mx-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C69C4B] bg-[#FBF4E2] align-middle text-[15px] font-bold text-[#7A5912]"
                                  style={{ fontFamily: "'Amiri', serif" }}
                                  title={`Ayah ${ayah.numberInSurah}`}
                                >
                                  ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                                </span>{' '}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Bottom Mushaf Page Navigation */}

                </div>

                {!quranFullscreen && (
                  <>
                {/* Bottom Tajweed Legend Plaque inside Cream Border (Exact Printed Misri Footer) */}
                <div
                  dir="rtl"
                  className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 rounded-sm border-2 border-[#C69C4B] bg-[#FFFDF7] px-2 py-1 text-[10px] font-bold text-[#3D2716]"
                  style={{ fontFamily: "'Amiri', serif" }}
                >
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-red-700" />
                    مد ٦ حركات لزوماً
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-orange-500" />
                    مد ٤ أو ٥ حركات
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-600" />
                    إخفاء ومواقع الغنة
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-sky-600" />
                    قلقلة / تفخيم
                  </span>
                </div>

                {/* Bottom Centered Arabic Page Number & Prev/Next Controls */}
                <div className="mt-1.5 flex items-center justify-between px-1">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => jumpToPage(currentPage - 1)}
                    className="flex items-center gap-1 rounded-lg border border-[#C69C4B] bg-[#FFFDF7] px-2.5 py-1 text-xs font-bold text-[#3D2716] transition hover:bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>

                  <div className="rounded-sm border border-[#C69C4B] bg-[#FFFDF7] px-4 py-0.5 shadow-2xs">
                    <span
                      className="text-base font-bold text-[#3D2716]"
                      style={{ fontFamily: "'Amiri', serif" }}
                    >
                      {toArabicDigits(currentPage)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={currentPage >= 604}
                    onClick={() => jumpToPage(currentPage + 1)}
                    className="flex items-center gap-1 rounded-lg border border-[#C69C4B] bg-[#FFFDF7] px-2.5 py-1 text-xs font-bold text-[#3D2716] transition hover:bg-white disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                  </>
                )}
              </div>
            </div>
              </div>
            </div>

            {/* Interactive Hovered Misri Word Aerab Selector Popover */}
            {hoveredMisriWord && (() => {
              const clusters = splitArabicAerabClusters(hoveredMisriWord.text);
              const currentMark = markedWords[hoveredMisriWord.wordKey];
              const showBelow = hoveredMisriWord.y < 120;
              return (
                <div
                  onMouseEnter={cancelMisriHoverClose}
                  onMouseLeave={scheduleMisriHoverClose}
                  style={{
                    left: `${hoveredMisriWord.x}px`,
                    top: showBelow ? `${hoveredMisriWord.bottomY + 6}px` : `${hoveredMisriWord.y - 6}px`,
                  }}
                  className={`fixed z-[85] -translate-x-1/2 ${
                    showBelow ? '' : '-translate-y-full'
                  } flex flex-col items-center gap-1 rounded-2xl border-2 border-[#C69C4B] bg-[#FFFDF7]/98 px-2.5 py-2 shadow-2xl backdrop-blur-sm`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#6E4D36]">
                    <span>Select Aerab</span>
                    <span className="text-[#C69C4B]">•</span>
                    <span>
                      {hoveredMisriWord.surah} : {hoveredMisriWord.ayahNum}
                    </span>
                  </div>
                  <div dir="rtl" className="flex flex-wrap items-center justify-center gap-1">
                    {clusters.map((cluster, cIdx) => {
                      const isSelected = Boolean(currentMark?.aerabIndices?.includes(cIdx));
                      return (
                        <button
                          key={`misri-aerab-${cIdx}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAerabSelect(
                              hoveredMisriWord.ayah,
                              hoveredMisriWord.wordIdx,
                              hoveredMisriWord.text,
                              cIdx,
                              cluster
                            );
                          }}
                          style={{ fontFamily: "'Amiri Quran', 'Scheherazade New', 'Amiri', serif" }}
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold leading-none transition cursor-pointer ${
                            isSelected
                              ? 'border-[1.5px] border-red-600 bg-stone-200 text-stone-900 shadow-xs'
                              : 'border border-[#C69C4B]/45 bg-white text-[#3D2716] hover:border-red-500 hover:bg-stone-100'
                          }`}
                        >
                          {cluster}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Restored Movable Floating PiP Video Window */}
            {quranFullscreen && pipStream && pipFloating && (
              <div
                style={{ left: `${pipFloatPos.x}px`, top: `${pipFloatPos.y}px` }}
                className="fixed z-[90] flex w-[340px] sm:w-[420px] flex-col overflow-hidden rounded-2xl border-2 border-[#C69C4B] bg-[#1C120B] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)]"
              >
                <div
                  onPointerDown={(e) => {
                    pipDragRef.current = {
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: pipFloatPos.x,
                      origY: pipFloatPos.y,
                    };
                  }}
                  className="flex cursor-grab active:cursor-grabbing items-center justify-between gap-2 border-b border-[#C69C4B]/40 bg-[#FAF6EE] px-3 py-1.5 select-none"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Move className="h-3.5 w-3.5 shrink-0 text-[#8C6422]" />
                    <span className="truncate text-[11px] font-extrabold text-[#3D2716]">
                      {studentName || (isAr ? 'مكالمة مباشرة' : 'Live Call PiP')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPipFloating(false)}
                      title={isAr ? 'إرجاع داخل الإطار' : 'Dock Back Inside Frame'}
                      className="inline-flex items-center gap-1 rounded-md border border-[#C69C4B]/50 bg-white px-2 py-0.5 text-[10px] font-bold text-[#3D2716] hover:bg-[#F3E9D2] cursor-pointer"
                    >
                      <Minimize2 className="h-3 w-3" />
                      <span>{isAr ? 'تثبيت' : 'Dock'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleNativePip}
                      title={isAr ? 'نافذة عائمة فوق كل التطبيقات' : 'OS Picture-in-Picture'}
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-[#C69C4B]/50 bg-white text-[#3D2716] hover:bg-[#F3E9D2] cursor-pointer"
                    >
                      <PictureInPicture2 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stopPipCapture(false)}
                      title={isAr ? 'إغلاق' : 'Disconnect'}
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="aspect-video w-full bg-black">
                  <video
                    ref={pipFloatVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full ${
                      pipFitMode === 'cover' ? 'object-cover' : 'object-contain'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Premium Bottom Tanbeeh & Talqeen Selector Bar (Green Light Dot on Selected) */}
            {quranFullscreen && (
              <div
                style={{
                  width: `${Math.max(360, Math.round(mushafNaturalSize.w * mushafFullScale))}px`,
                  maxWidth: '100%',
                }}
                className="mt-1.5 shrink-0 mx-auto flex items-center justify-center gap-2.5 rounded-2xl border border-[#C69C4B]/65 bg-gradient-to-r from-[#2D1B0E] via-[#3D2716] to-[#2D1B0E] px-3 py-1.5 shadow-[0_8px_24px_-6px_rgba(45,27,14,0.45)]"
              >
                <button
                  type="button"
                  onClick={() => setActiveRowFocus('tanbeeh')}
                  className={`group flex flex-1 items-center justify-center gap-2.5 rounded-xl border px-4 py-1.5 text-xs font-extrabold tracking-wide transition-all duration-200 cursor-pointer ${
                    activeRowFocus === 'tanbeeh'
                      ? 'border-[#E5C271]/80 bg-gradient-to-b from-[#5A3A22] to-[#3A2313] text-[#FFFDF8] shadow-[0_2px_12px_rgba(229,194,113,0.22)]'
                      : 'border-[#C69C4B]/20 bg-[#23140A]/50 text-[#C9B395] hover:border-[#C69C4B]/50 hover:text-[#FFFDF8]'
                  }`}
                >
                  <span
                    className={`rounded-full transition-all duration-200 ${
                      activeRowFocus === 'tanbeeh'
                        ? 'h-2.5 w-2.5 bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.9)] ring-2 ring-emerald-300/40'
                        : 'h-2 w-2 bg-[#C69C4B]/25 group-hover:bg-[#C69C4B]/50'
                    }`}
                  />
                  <span>{isAr ? 'التنبيه' : 'Tanbeeh'}</span>
                </button>

                <div className="h-5 w-[1px] bg-gradient-to-b from-transparent via-[#C69C4B]/50 to-transparent" />

                <button
                  type="button"
                  onClick={() => setActiveRowFocus('talqeen')}
                  className={`group flex flex-1 items-center justify-center gap-2.5 rounded-xl border px-4 py-1.5 text-xs font-extrabold tracking-wide transition-all duration-200 cursor-pointer ${
                    activeRowFocus === 'talqeen'
                      ? 'border-[#E5C271]/80 bg-gradient-to-b from-[#5A3A22] to-[#3A2313] text-[#FFFDF8] shadow-[0_2px_12px_rgba(229,194,113,0.22)]'
                      : 'border-[#C69C4B]/20 bg-[#23140A]/50 text-[#C9B395] hover:border-[#C69C4B]/50 hover:text-[#FFFDF8]'
                  }`}
                >
                  <span
                    className={`rounded-full transition-all duration-200 ${
                      activeRowFocus === 'talqeen'
                        ? 'h-2.5 w-2.5 bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.9)] ring-2 ring-emerald-300/40'
                        : 'h-2 w-2 bg-[#C69C4B]/25 group-hover:bg-[#C69C4B]/50'
                    }`}
                  />
                  <span>{isAr ? 'التلقين' : 'Talqeen'}</span>
                </button>
              </div>
            )}
              </div>
            </div>
          </section>
          )}

          {/* ================================================================= */}
          {/* RIGHT COLUMN (5 COLS OR FULL 12 COLS WHEN MUSHAF HIDDEN)          */}
          {/* ================================================================= */}
          <section
            className={
              mushafHidden
                ? 'grid grid-cols-1 items-start gap-5 lg:col-span-12 lg:grid-cols-12'
                : 'space-y-5 lg:col-span-5'
            }
          >
            <div className={mushafHidden ? 'space-y-5 lg:col-span-6' : 'space-y-5'}>
            {/* 1. JUZ, SURAH & DIRECT PAGE SELECTOR CARD */}
            <div className="rounded-[24px] border border-[#C69C4B]/40 bg-white p-4 sm:p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#5A3A22]">
                  {markingMode === 'Juz Hali'
                    ? 'Juz Hali (Sub-Type & Direct Page)'
                    : `${markingMode} Navigation (Juz • Surah • Page)`}
                </span>
                <span className="rounded-full border border-[#C69C4B]/40 bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-bold text-[#8C6422]">
                  {markingMode === 'Juz Hali'
                    ? `${gridPagesRange.blockSize} Pages (P.${gridPagesRange.startPage}–${gridPagesRange.endPage})`
                    : `Juz ${selectedJuz} • P.${currentPage}`}
                </span>
              </div>

              {markingMode === 'Juz Hali' ? (
                <div className="mb-3 space-y-3">
                  {/* Juz Hali Sub-Type: 5, 10, 15, 20 Pages + Custom From/Till */}
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold uppercase text-[#6E4D36]">
                      Select Sub-Type (Total Pages)
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[5, 10, 15, 20].map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => {
                            setJuzHaliUseCustom(false);
                            setJuzHaliBlockSize(size);
                          }}
                          className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                            !juzHaliUseCustom && juzHaliBlockSize === size
                              ? 'bg-[#4A2E1B] text-white shadow-sm'
                              : 'border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2]'
                          }`}
                        >
                          {size}P
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setJuzHaliUseCustom(true);
                          if (juzHaliEndPage < juzHaliStartPage) {
                            setJuzHaliEndPage(Math.min(604, juzHaliStartPage + 9));
                          }
                        }}
                        className={`rounded-xl py-2 text-xs font-extrabold transition cursor-pointer ${
                          juzHaliUseCustom
                            ? 'bg-[#4A2E1B] text-white shadow-sm'
                            : 'border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2]'
                        }`}
                      >
                        Custom
                      </button>
                    </div>
                  </div>

                  {juzHaliUseCustom ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                          From Page (1–604)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={604}
                          value={juzHaliStartPage}
                          onChange={(e) => {
                            const val = Math.max(1, Math.min(604, Number(e.target.value) || 1));
                            handleSetJuzHaliStartPage(val);
                            if (val > juzHaliEndPage) setJuzHaliEndPage(val);
                          }}
                          className="w-full rounded-xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-3 py-2 text-center text-sm font-extrabold text-[#3D2716] outline-none focus:border-[#C69C4B] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                          Till Page (1–604)
                        </label>
                        <input
                          type="number"
                          min={juzHaliStartPage}
                          max={604}
                          value={juzHaliEndPage}
                          onChange={(e) => {
                            const val = Math.max(juzHaliStartPage, Math.min(604, Number(e.target.value) || juzHaliStartPage));
                            setJuzHaliEndPage(val);
                          }}
                          className="w-full rounded-xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-3 py-2 text-center text-sm font-extrabold text-[#3D2716] outline-none focus:border-[#C69C4B] focus:bg-white"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Direct Start Page Dropdown */
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                        Select Start Page (1–604)
                      </label>
                      <select
                        value={juzHaliStartPage}
                        onChange={(e) => handleSetJuzHaliStartPage(e.target.value)}
                        className="w-full rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] px-3 py-2 text-xs font-bold text-[#3D2716] outline-none focus:border-[#C69C4B]"
                      >
                        {Array.from({ length: 604 }, (_, idx) => idx + 1).map((p) => (
                          <option key={p} value={p}>
                            Page {p} (Block: P.{p} – P.{Math.min(604, p + juzHaliBlockSize - 1)})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ) : markingMode === 'Jadeed' ? (
                /* Jadeed Mode: Surah Selector Only (No Juz Dropdown) */
                <div className="mb-3">
                  <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                    Select Surah (1–114)
                  </label>
                  <select
                    value={selectedSurah}
                    onChange={(e) => handleSelectSurah(e.target.value)}
                    className="w-full rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] px-3 py-2 text-xs font-bold text-[#3D2716] outline-none focus:border-[#C69C4B]"
                  >
                    {SURAH_LIST.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.name} ({s.arabic}) — P.{s.page}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                /* Juz & Surah Dropdowns */
                <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                      Select Juz (1–30)
                    </label>
                    <select
                      value={selectedJuz}
                      onChange={(e) => handleSelectJuz(e.target.value)}
                      className="w-full rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] px-3 py-2 text-xs font-bold text-[#3D2716] outline-none focus:border-[#C69C4B]"
                    >
                      {JUZ_DATA.map((j) => (
                        <option key={j.juz} value={j.juz}>
                          Juz {j.juz} — {j.name} (P.{j.startPage})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                      Select Surah (1–114)
                    </label>
                    <select
                      value={selectedSurah}
                      onChange={(e) => handleSelectSurah(e.target.value)}
                      className="w-full rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] px-3 py-2 text-xs font-bold text-[#3D2716] outline-none focus:border-[#C69C4B]"
                    >
                      {SURAH_LIST.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.number}. {s.name} ({s.arabic}) — P.{s.page}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Direct Page Jump Input */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => jumpToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2] disabled:opacity-40"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (markingMode === 'Juz Hali') {
                      handleSetJuzHaliStartPage(pageInput);
                    } else {
                      jumpToPage(pageInput);
                    }
                  }}
                  className="flex flex-1 items-center gap-2"
                >
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    placeholder="Page #"
                    className="h-10 w-full rounded-xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-3 text-center text-sm font-extrabold text-[#3D2716] outline-none focus:border-[#C69C4B] focus:bg-white"
                  />
                  <button
                    type="submit"
                    className="h-10 shrink-0 rounded-xl bg-[#4A2E1B] px-4 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#3D2716]"
                  >
                    Open Page
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => jumpToPage(currentPage + 1)}
                  disabled={currentPage >= 604}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2] disabled:opacity-40"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* MURAJAH LIVE QUESTION CARD (NON-REPEATING FROM SELECTED JUZ) */}
            {markingMode === 'Murajah' && (
              <div className="rounded-[24px] border-2 border-[#C69C4B]/60 bg-gradient-to-br from-[#FFFDF8] via-[#FAF6EE] to-[#F5ECDC] p-4 sm:p-5 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#C69C4B]" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#3D2716]">
                      Live Murajah Question (Juz {selectedJuz})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[#C69C4B]/40 bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#8C6422]">
                      Asked: {murajahAskedCount} • No Repeat
                    </span>
                    <button
                      type="button"
                      disabled={loadingMurajahQ}
                      onClick={() => generateMurajahQuestion(selectedJuz)}
                      className="flex items-center gap-1.5 rounded-xl bg-[#4A2E1B] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#3D2716] active:scale-95 disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 text-[#E5C271] ${loadingMurajahQ ? 'animate-spin' : ''}`} />
                      <span>Refresh Question</span>
                    </button>
                  </div>
                </div>

                {loadingMurajahQ && !murajahQuestion ? (
                  <div className="rounded-2xl border border-[#C69C4B]/30 bg-white px-4 py-6 text-center text-xs font-semibold text-[#6E4D36]">
                    Picking a new question from Juz {selectedJuz}...
                  </div>
                ) : murajahQuestion ? (
                  <div className="rounded-2xl border border-[#C69C4B]/45 bg-white p-4 shadow-inner">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#6E4D36]">
                      <span>
                        Surah {murajahQuestion.surahNumber}. {murajahQuestion.surahName} ({murajahQuestion.surahArabic})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setHighlightedQuestionVerseKey(murajahQuestion.verseKey);
                          jumpToPage(murajahQuestion.page);
                        }}
                        title={`Click to open & highlight Page ${murajahQuestion.page} in Misri Mushaf`}
                        className="rounded-lg border border-[#C69C4B]/40 bg-[#FAF6EE] px-2.5 py-0.5 text-[#8C6422] transition hover:bg-[#F3E9D2] cursor-pointer"
                      >
                        Ayat {murajahQuestion.ayahNumber} • Page {murajahQuestion.page}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setHighlightedQuestionVerseKey(murajahQuestion.verseKey);
                        jumpToPage(murajahQuestion.page);
                      }}
                      title={`Click this Ayah to open & highlight Page ${murajahQuestion.page} in Misri Mushaf`}
                      dir="rtl"
                      lang="ar"
                      className="my-2 block w-full rounded-xl border border-transparent bg-[#FAF6EE]/80 px-4 py-3 text-right text-2xl leading-[2] font-bold text-[#231712] transition hover:border-[#C69C4B]/50 hover:bg-[#F5ECDC] active:scale-[0.99] cursor-pointer"
                      style={{ fontFamily: "'Amiri Quran', 'Scheherazade New', 'Amiri', serif" }}
                    >
                      {murajahQuestion.openingWords}
                    </button>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#6E4D36]">
                        Click Ayah to open &amp; highlight Page {murajahQuestion.page} • Press <kbd className="rounded border border-[#C69C4B]/40 bg-[#FAF6EE] px-1.5 py-0.5 text-[10px] font-bold text-[#3D2716]">Space</kbd> for next question
                      </span>
                      <div className="flex items-center gap-1.5">
                        {highlightedQuestionVerseKey && (
                          <button
                            type="button"
                            onClick={() => setHighlightedQuestionVerseKey(null)}
                            title="Remove Ayah Highlight"
                            className="flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Clear Highlight</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setHighlightedQuestionVerseKey(murajahQuestion.verseKey);
                            jumpToPage(murajahQuestion.page);
                          }}
                          className="flex items-center gap-1 rounded-xl border border-[#C69C4B]/50 bg-[#FAF6EE] px-3 py-1.5 text-xs font-extrabold text-[#3D2716] transition hover:bg-[#F3E9D2] cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-[#8C6422]" />
                          <span>Open Page {murajahQuestion.page}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {/* 2. PREMIUM MARKING CONTAINER (JADEED SURAH & AYAT OR TANBEEH/TALQEEN) */}
            {markingMode === 'Jadeed' ? (
              <div className="rounded-[26px] border-2 border-[#C69C4B]/50 bg-gradient-to-b from-white to-[#FCF8EF] p-5 shadow-md">
                <div className="mb-4 flex items-center justify-between border-b border-[#C69C4B]/25 pb-2.5">
                  <div>
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#3D2716]">
                      Jadeed Lesson (Surah &amp; Ayat)
                    </h2>
                    <p className="text-[11px] font-medium text-[#6E4D36]">
                      No Tanbeeh/Talqeen tally • Export shows centered Surah &amp; Ayat table
                    </p>
                  </div>
                  <span className="rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] px-2.5 py-1 text-xs font-extrabold text-[#3D2716]">
                    Page {currentPage}
                  </span>
                </div>

                {/* Selected Surah Banner */}
                {(() => {
                  const sObj = SURAH_LIST.find((s) => s.number === Number(selectedSurah)) || SURAH_LIST[0];
                  return (
                    <div className="mb-4 rounded-2xl border border-[#C69C4B]/45 bg-[#FAF6EE] p-4 text-center">
                      <div
                        className="text-2xl font-bold text-[#3D2716]"
                        style={{ fontFamily: "'Amiri', 'Scheherazade New', serif" }}
                      >
                        سورة {sObj.arabic}
                      </div>
                      <div className="mt-1 text-xs font-extrabold uppercase tracking-wider text-[#8C6422]">
                        {sObj.number}. {sObj.name} • Juz {selectedJuz}
                      </div>
                    </div>
                  );
                })()}

                {/* From Ayat & To Ayat Inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                      From Ayat
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={286}
                      value={jadeedFromAyat}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setJadeedFromAyat(val);
                        if (val > jadeedToAyat) setJadeedToAyat(val);
                      }}
                      className="w-full rounded-xl border border-[#C69C4B]/45 bg-white px-3 py-2.5 text-center text-base font-extrabold text-[#3D2716] outline-none focus:border-[#C69C4B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-[#6E4D36]">
                      To Ayat
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={286}
                      value={jadeedToAyat}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setJadeedToAyat(val);
                      }}
                      className="w-full rounded-xl border border-[#C69C4B]/45 bg-white px-3 py-2.5 text-center text-base font-extrabold text-[#3D2716] outline-none focus:border-[#C69C4B]"
                    />
                  </div>
                </div>
              </div>
            ) : (
            <div className="rounded-[26px] border-2 border-[#C69C4B]/50 bg-gradient-to-b from-white to-[#FCF8EF] p-5 shadow-md">
              <div className="mb-3.5 flex items-center justify-between border-b border-[#C69C4B]/25 pb-2.5">
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#3D2716]">
                    Recitation Marking Tally
                  </h2>
                  <p className="text-[11px] font-medium text-[#6E4D36]">
                    <span className="font-bold text-blue-600">● 1–3 Blue</span> •{' '}
                    <span className="font-bold text-red-600">● 4+ Red</span> •{' '}
                    <span className="font-bold text-emerald-600">✓ Green Verified</span>
                  </p>
                </div>
                <span className="rounded-xl border border-[#C69C4B]/40 bg-[#FAF6EE] px-2.5 py-1 text-xs font-extrabold text-[#3D2716]">
                  Page {currentPage}
                </span>
              </div>

              <div className="space-y-4">
                {/* TANBEEH ROW */}
                <div
                  onClick={() => setActiveRowFocus('tanbeeh')}
                  className={`cursor-pointer rounded-2xl border-2 p-3.5 transition ${
                    activeRowFocus === 'tanbeeh'
                      ? 'border-[#C69C4B] bg-[#FAF6EE]/70 shadow-xs'
                      : 'border-[#C69C4B]/25 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-[#3D2716]">Tanbeeh</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${
                          currentEval.tanbeeh > 3
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {currentEval.tanbeeh}
                      </span>
                    </div>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() =>
                          updatePageEval(currentPage, (prev) => ({
                            ...prev,
                            tanbeeh: Math.max(0, prev.tanbeeh - 1)
                          }))
                        }
                        aria-label="Decrease Tanbeeh"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C69C4B]/45 bg-white text-[#3D2716] hover:bg-[#FAF6EE] active:scale-95"
                      >
                        <Minus className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updatePageEval(currentPage, (prev) => ({
                            ...prev,
                            tanbeeh: prev.tanbeeh + 1
                          }))
                        }
                        aria-label="Increase Tanbeeh"
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A2E1B] text-white hover:bg-[#3D2716] active:scale-95"
                      >
                        <Plus className="h-4 w-4" />
                      </button>

                      {/* GREEN RIGHT TICK ICON */}
                      <button
                        type="button"
                        disabled={currentEval.tanbeeh > 0}
                        onClick={() =>
                          updatePageEval(currentPage, (prev) => ({
                            ...prev,
                            tanbeehVerified: !prev.tanbeehVerified
                          }))
                        }
                        title={
                          currentEval.tanbeeh > 0
                            ? 'Tick disabled when Tanbeeh has 1 or more dots'
                            : 'Toggle Tanbeeh Green Tick'
                        }
                        className={`flex h-9 w-10 items-center justify-center rounded-xl border transition ${
                          currentEval.tanbeeh > 0
                            ? 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-300 opacity-60'
                            : currentEval.tanbeehVerified
                            ? 'cursor-pointer border-emerald-600 bg-emerald-600 text-white shadow-sm active:scale-95'
                            : 'cursor-pointer border-[#C69C4B]/45 bg-white text-emerald-600 hover:bg-emerald-50 active:scale-95'
                        }`}
                      >
                        <Check className="h-5 w-5 stroke-[2.8]" />
                      </button>
                    </div>
                  </div>

                  {/* Visual Dot Box (Blue <= 3 dots, Red > 3 dots) */}
                  <div className="mt-2.5 flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-xl border border-dashed border-[#C69C4B]/60 bg-white px-3 py-2">
                    {currentEval.tanbeeh === 0 ? (
                      <span className="text-xs italic text-[#8D6E63]">
                        {currentEval.tanbeehVerified ? 'Verified ✓ (0 dots)' : '0 dots recorded'}
                      </span>
                    ) : (
                      Array.from({ length: currentEval.tanbeeh }).map((_, idx) => {
                        const isRed = currentEval.tanbeeh > 3;
                        return (
                          <span
                            key={idx}
                            className={`h-3.5 w-3.5 rounded-full shadow-xs ${
                              isRed ? 'bg-red-600 ring-2 ring-red-200' : 'bg-blue-600 ring-2 ring-blue-200'
                            }`}
                          />
                        );
                      })
                    )}
                  </div>
                </div>

                {/* TALQEEN ROW */}
                <div
                  onClick={() => setActiveRowFocus('talqeen')}
                  className={`cursor-pointer rounded-2xl border-2 p-3.5 transition ${
                    activeRowFocus === 'talqeen'
                      ? 'border-[#C69C4B] bg-[#FAF6EE]/70 shadow-xs'
                      : 'border-[#C69C4B]/25 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-[#3D2716]">Talqeen</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${
                          currentEval.talqeen > 3
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {currentEval.talqeen}
                      </span>
                    </div>

                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() =>
                          updatePageEval(currentPage, (prev) => ({
                            ...prev,
                            talqeen: Math.max(0, prev.talqeen - 1)
                          }))
                        }
                        aria-label="Decrease Talqeen"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#C69C4B]/45 bg-white text-[#3D2716] hover:bg-[#FAF6EE] active:scale-95"
                      >
                        <Minus className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updatePageEval(currentPage, (prev) => ({
                            ...prev,
                            talqeen: prev.talqeen + 1
                          }))
                        }
                        aria-label="Increase Talqeen"
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4A2E1B] text-white hover:bg-[#3D2716] active:scale-95"
                      >
                        <Plus className="h-4 w-4" />
                      </button>

                      {/* GREEN RIGHT TICK ICON */}
                      <button
                        type="button"
                        disabled={currentEval.talqeen > 0}
                        onClick={() =>
                          updatePageEval(currentPage, (prev) => ({
                            ...prev,
                            talqeenVerified: !prev.talqeenVerified
                          }))
                        }
                        title={
                          currentEval.talqeen > 0
                            ? 'Tick disabled when Talqeen has 1 or more dots'
                            : 'Toggle Talqeen Green Tick'
                        }
                        className={`flex h-9 w-10 items-center justify-center rounded-xl border transition ${
                          currentEval.talqeen > 0
                            ? 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-300 opacity-60'
                            : currentEval.talqeenVerified
                            ? 'cursor-pointer border-emerald-600 bg-emerald-600 text-white shadow-sm active:scale-95'
                            : 'cursor-pointer border-[#C69C4B]/45 bg-white text-emerald-600 hover:bg-emerald-50 active:scale-95'
                        }`}
                      >
                        <Check className="h-5 w-5 stroke-[2.8]" />
                      </button>
                    </div>
                  </div>

                  {/* Visual Dot Box (Blue <= 3 dots, Red > 3 dots) */}
                  <div className="mt-2.5 flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-xl border border-dashed border-[#C69C4B]/60 bg-white px-3 py-2">
                    {currentEval.talqeen === 0 ? (
                      <span className="text-xs italic text-[#8D6E63]">
                        {currentEval.talqeenVerified ? 'Verified ✓ (0 dots)' : '0 dots recorded'}
                      </span>
                    ) : (
                      Array.from({ length: currentEval.talqeen }).map((_, idx) => {
                        const isRed = currentEval.talqeen > 3;
                        return (
                          <span
                            key={idx}
                            className={`h-3.5 w-3.5 rounded-full shadow-xs ${
                              isRed ? 'bg-red-600 ring-2 ring-red-200' : 'bg-blue-600 ring-2 ring-blue-200'
                            }`}
                          />
                        );
                      })
                    )}
                  </div>
                </div>

                {/* FULL PAGE GREEN RIGHT TICK BAR */}
                <div
                  onClick={() => {
                    const nextState = !fullPagePassed;
                    updatePageEval(currentPage, {
                      tanbeehVerified: nextState,
                      talqeenVerified: nextState
                    });
                    showToast(
                      nextState
                        ? `Page ${currentPage} Full Page Passed ✓`
                        : `Page ${currentPage} Full Page tick cleared`
                    );
                  }}
                  role="button"
                  tabIndex={0}
                  className={`flex cursor-pointer items-center justify-between rounded-2xl border-2 px-4 py-3 transition select-none ${
                    fullPagePassed
                      ? 'border-emerald-600 bg-emerald-50/80 shadow-xs'
                      : 'border-[#C69C4B]/45 bg-[#FAF6EE] hover:border-[#C69C4B]'
                  }`}
                >
                  <div>
                    <span className="block text-sm font-extrabold text-[#3D2716]">
                      Full Page Right Tick (Verified)
                    </span>
                    <span className="text-xs text-[#6E4D36]">
                      Sets Green ✓ on both Tanbeeh &amp; Talqeen for Page {currentPage}
                    </span>
                  </div>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                      fullPagePassed
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'border-2 border-emerald-600/40 bg-white text-emerald-600'
                    }`}
                  >
                    <CheckCircle2 className="h-6 w-6 stroke-[2.4]" />
                  </div>
                </div>
              </div>
            </div>
            )}
            </div>

            {/* 3. MISTAKE WORDS, AERAB & MULTI-SELECT TAJWEED AHKAAM + MAKHARIJ */}
            <div className={mushafHidden ? 'lg:col-span-6' : ''}>
            <div className="rounded-[26px] border border-[#C69C4B]/45 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#3D2716]">
                    Mistake Words, Ahkaam &amp; Makharij
                  </h2>
                  <p className="text-[11px] text-[#6E4D36]">
                    Clicking any word on the Quran adds it here automatically
                  </p>
                </div>
              </div>

              <form onSubmit={handleManualAddMistake} className="space-y-3">
                {/* Copy/Paste Mistake Word or Aerab Text Box */}
                <div className="relative flex items-center">
                  <input
                    type="text"
                    dir="auto"
                    value={mistakeWordInput}
                    onChange={(e) => setMistakeWordInput(e.target.value)}
                    placeholder="اكتب أو الصق الكلمة / الحرف / الإعراب..."
                    style={{ fontFamily: "'Scheherazade New', 'Amiri', 'Plus Jakarta Sans', sans-serif" }}
                    className="w-full rounded-2xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-4 py-2.5 pr-12 text-right text-xl font-bold text-[#3D2716] outline-none focus:border-[#C69C4B] focus:bg-white"
                  />
                  {mistakeWordInput && (
                    <button
                      type="button"
                      onClick={() => setMistakeWordInput('')}
                      className="absolute left-3 rounded-lg p-1 text-[#6E4D36] hover:bg-stone-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Direct Ahkaam & Makharij Search + Add Button */}
                <div className="flex items-center gap-2">
                  <div className="flex flex-1 items-center gap-2 rounded-2xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-3.5 py-2">
                    <Search className="h-3.5 w-3.5 shrink-0 text-[#6E4D36]" />
                    <input
                      type="text"
                      value={ahkaamSearch}
                      onChange={(e) => setAhkaamSearch(e.target.value)}
                      placeholder="Filter Ahkaam / Makharij..."
                      className="w-full bg-transparent text-xs font-semibold text-[#3D2716] outline-none"
                    />
                    {ahkaamSearch && (
                      <button
                        type="button"
                        onClick={() => setAhkaamSearch('')}
                        className="text-[#6E4D36] hover:text-[#3D2716] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="flex h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#4A2E1B] px-5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#3D2716] cursor-pointer"
                  >
                    <Plus className="h-4 w-4 text-[#E5C271]" />
                    <span>Add</span>
                  </button>
                </div>

                {/* Premium Responsive Grid Table for Ahkaam & Makharij */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#6E4D36]">
                        Ahkaam &amp; Makharij
                      </span>
                      <span className="rounded-full border border-emerald-600/25 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                        {selectedAhkaam.length} Selected
                      </span>
                    </div>
                    {selectedAhkaam.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAhkaam([]);
                          showToast('Cleared all selected Ahkaam');
                        }}
                        title="Clear all selected Ahkaam"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Clear Ahkaam</span>
                      </button>
                    )}
                  </div>

                  {renderAhkaamGridTable(false)}
                </div>
              </form>

              {/* Live Logged Mistakes List */}
              <div className="mt-4 border-t border-[#C69C4B]/25 pt-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#3D2716]">
                    Page-Wise Mistakes ({mistakeLogs.length})
                  </span>
                  {mistakeLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMistakeLogs([]);
                        setMarkedWords({});
                        showToast('Cleared all recorded mistakes');
                      }}
                      title="Clear all recorded mistakes"
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 active:scale-95 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear Mistakes</span>
                    </button>
                  )}
                </div>

                {mistakeLogs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#C69C4B]/40 bg-[#FAF6EE] py-5 text-center text-xs text-[#6E4D36]">
                    Click any word on the Quran page on the left to record it here.
                  </p>
                ) : (
                  <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
                    {mistakeLogs.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#C69C4B]/30 bg-[#FAF6EE] p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {m.word && m.word !== '—' ? (
                              <span
                                dir="rtl"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C69C4B]/40 bg-white px-2.5 py-0.5 text-lg font-bold text-[#3D2716]"
                                style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                              >
                                <span>{m.word}</span>
                                <button
                                  type="button"
                                  title="Remove Mistake Word only (keep Ahkaam)"
                                  onClick={() => {
                                    setMistakeLogs((prev) =>
                                      prev.map((item) =>
                                        item.id === m.id ? { ...item, word: '—' } : item
                                      )
                                    );
                                    setMarkedWords((prev) => {
                                      const next = { ...prev };
                                      Object.keys(next).forEach((k) => {
                                        if (next[k]?.mistakeId === m.id) delete next[k];
                                      });
                                      return next;
                                    });
                                    showToast('Removed mistake word (Ahkaam kept)');
                                  }}
                                  className="rounded-full p-0.5 text-rose-500 transition hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </span>
                            ) : (
                              <span className="rounded-lg border border-dashed border-stone-300 bg-white/70 px-2 py-0.5 text-[11px] italic text-stone-400">
                                Word cleared
                              </span>
                            )}
                            <span className="rounded bg-[#4A2E1B] px-2 py-0.5 text-[10px] font-bold text-white">
                              {m.type}
                            </span>
                            <span className="text-[11px] font-bold text-[#6E4D36]">
                              {m.surahAyat} • P.{m.page}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {m.ahkaam.length === 0 ? (
                              <span className="text-[11px] italic text-stone-400">
                                Ahkaam cleared
                              </span>
                            ) : (
                              <>
                                {m.ahkaam.map((a, idx) => (
                                  <span
                                    key={idx}
                                    className="font-al-kanz inline-flex items-center gap-1 rounded-md border border-[#C69C4B]/30 bg-white px-2.5 py-0.5 text-xs font-bold text-[#5A3A22]"
                                  >
                                    <span dir="rtl">{a}</span>
                                    <button
                                      type="button"
                                      title="Remove this Ahkam only (keep Mistake Word)"
                                      onClick={() =>
                                        setMistakeLogs((prev) =>
                                          prev.map((item) =>
                                            item.id === m.id
                                              ? {
                                                  ...item,
                                                  ahkaam: item.ahkaam.filter((_, i) => i !== idx),
                                                }
                                              : item
                                          )
                                        )
                                      }
                                      className="rounded-full text-rose-500 transition hover:text-rose-700 cursor-pointer"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </span>
                                ))}
                                {m.ahkaam.length > 1 && (
                                  <button
                                    type="button"
                                    title="Clear all Ahkaam on this row (keep Mistake Word)"
                                    onClick={() =>
                                      setMistakeLogs((prev) =>
                                        prev.map((item) =>
                                          item.id === m.id ? { ...item, ahkaam: [] } : item
                                        )
                                      )
                                    }
                                    className="inline-flex items-center gap-0.5 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                                  >
                                    <RotateCcw className="h-2.5 w-2.5" />
                                    <span>Clear</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setMistakeLogs((prev) => prev.filter((item) => item.id !== m.id))
                          }
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            </div>
          </section>
        </div>
      </main>

      {/* ===================================================================== */}
      {/* EXACT REFERENCE SHEET PREVIEW & EXPORT MODAL (PNG + PRINT / PDF)      */}
      {/* ===================================================================== */}
      {exportModalOpen && (
        <div id="export-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#3D2716]/60 p-3 sm:p-6 backdrop-blur-xs">
          <div id="export-modal-card" className="w-full max-w-[1220px] rounded-[28px] border-2 border-[#C69C4B] bg-[#FAF6EE] p-4 sm:p-6 shadow-2xl">
            {/* Modal Controls */}
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#C69C4B]/30 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#3D2716]">
                  Official Hifz Marking Sheet Preview
                </h3>
                <p className="text-xs text-[#6E4D36]">
                  Export as high-resolution PNG image or Print / Save as PDF
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 rounded-xl border border-[#C69C4B]/50 bg-white px-2.5 py-1.5 text-xs font-bold text-[#3D2716] shadow-2xs">
                  <Calendar className="h-3.5 w-3.5 text-[#8C6422]" />
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => {
                      if (e.target.value) setSessionDate(e.target.value);
                    }}
                    className="bg-transparent text-xs font-bold text-[#3D2716] outline-none cursor-pointer"
                    title="Change Export Date"
                  />
                </label>

                <button
                  type="button"
                  disabled={exportingPng}
                  onClick={handleExportPng}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>{exportingPng ? 'Generating PNG...' : 'Download PNG'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPdfPrint}
                  className="flex items-center gap-1.5 rounded-xl bg-[#4A2E1B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#3D2716] cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-[#E5C271]" />
                  <span>Print / Save PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenWhatsAppShare(false)}
                  className="flex items-center gap-1.5 rounded-xl bg-[#128C7E] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#075E54] cursor-pointer"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.16 1.41Z" />
                  </svg>
                  <span>Share on WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExportModalOpen(false)}
                  className="rounded-xl border border-[#C69C4B]/40 bg-white p-2 text-[#3D2716] hover:bg-stone-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Juz Hali Export Range Controls (Only in Juz Hali Mode) */}
            {markingMode === 'Juz Hali' && (
              <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C69C4B]/40 bg-white px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[#5A3A22]">
                    Juz Hali Export Block:
                  </span>
                  {[5, 10, 15, 20].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setJuzHaliUseCustom(false);
                        setJuzHaliBlockSize(size);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        !juzHaliUseCustom && juzHaliBlockSize === size
                          ? 'bg-[#4A2E1B] text-white shadow-xs'
                          : 'border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2]'
                      }`}
                    >
                      {size} Pages
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setJuzHaliUseCustom(true)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      juzHaliUseCustom
                        ? 'bg-[#4A2E1B] text-white shadow-xs'
                        : 'border border-[#C69C4B]/40 bg-[#FAF6EE] text-[#3D2716] hover:bg-[#F3E9D2]'
                    }`}
                  >
                    Custom
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs font-bold text-[#6E4D36]">
                    {juzHaliUseCustom ? 'From:' : 'Start Page:'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={juzHaliStartPage}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(604, Number(e.target.value) || 1));
                      handleSetJuzHaliStartPage(val);
                      if (val > juzHaliEndPage) setJuzHaliEndPage(val);
                    }}
                    className="w-20 rounded-lg border border-[#C69C4B]/40 bg-[#FAF6EE] px-2.5 py-1.5 text-center text-xs font-bold text-[#3D2716] outline-none"
                  />
                  {juzHaliUseCustom && (
                    <>
                      <label className="text-xs font-bold text-[#6E4D36]">Till:</label>
                      <input
                        type="number"
                        min={juzHaliStartPage}
                        max={604}
                        value={juzHaliEndPage}
                        onChange={(e) => {
                          const val = Math.max(
                            juzHaliStartPage,
                            Math.min(604, Number(e.target.value) || juzHaliStartPage)
                          );
                          setJuzHaliEndPage(val);
                        }}
                        className="w-20 rounded-lg border border-[#C69C4B]/40 bg-[#FAF6EE] px-2.5 py-1.5 text-center text-xs font-bold text-[#3D2716] outline-none"
                      />
                    </>
                  )}
                  <span className="text-xs font-semibold text-[#8C6422]">
                    (Exports P.{gridPagesRange.startPage}–{gridPagesRange.endPage} • {gridPagesRange.blockSize}P)
                  </span>
                </div>
              </div>
            )}

            {/* EXACT REFERENCE REPORT SHEET */}
            <div id="export-scroll-wrap" className="max-h-[75vh] overflow-auto rounded-2xl border border-[#DFC79A] bg-white p-3 sm:p-6">
              <div
                id="printable-report-area"
                ref={reportSheetRef}
                className="min-w-[960px] rounded-xl border-2 border-[#D4B475] bg-white p-6 print:p-3 text-[#3D2716]"
              >
                {/* Sheet Top Title: 07/12/2026 | STUDENT NAME */}
                <h2 className="text-center text-xl print:text-base font-extrabold tracking-wide text-[#3D2716]">
                  {formatDisplayDate(sessionDate)} &nbsp;|&nbsp; {studentName.toUpperCase()}
                </h2>
                <div className="my-3 print:my-1.5 h-[1.5px] w-full bg-[#D4AF37]" />

                {/* Sub-header row */}
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span className="text-[#4B647D]">
                    {markingMode === 'Jadeed'
                      ? `S.${String(selectedSurah).padStart(2, '0')}`
                      : gridPagesRange.isJuzHali
                      ? `${gridPagesRange.blockSize}P`
                      : exportJuzGrids.length > 1
                      ? `Juz ${exportJuzGrids.map((g) => g.juz).join(', ')}`
                      : String(gridPagesRange.juz).padStart(2, '0')}
                  </span>
                  <span className="text-[#5A3A22]">
                    {markingMode === 'Jadeed' ? (
                      <>JADEED &nbsp;-&nbsp; SURAH &amp; AYAT</>
                    ) : gridPagesRange.isJuzHali ? (
                      <>
                        (P{toArabicDigits(gridPagesRange.endPage)} - P
                        {toArabicDigits(gridPagesRange.startPage)}) {gridPagesRange.blockSize} PAGES
                        &nbsp;-&nbsp; JUZ HALI
                      </>
                    ) : exportJuzGrids.length > 1 ? (
                      <>
                        الجزء {exportJuzGrids.map((g) => toArabicDigits(g.juz)).join('، ')} &nbsp;-&nbsp;{' '}
                        {markingMode.toUpperCase()}
                      </>
                    ) : (
                      <>
                        (P{toArabicDigits(gridPagesRange.endPage)} - P
                        {toArabicDigits(gridPagesRange.startPage)}) الجزء{' '}
                        {toArabicDigits(gridPagesRange.juz)} &nbsp;-&nbsp; {markingMode.toUpperCase()}
                      </>
                    )}
                  </span>
                </div>

                {markingMode === 'Jadeed' ? (
                  /* BIG CENTERED PREMIUM JADEED SURAH & AYAT TABLE */
                  <div className="my-6 flex justify-center">
                    {(() => {
                      const jSurah =
                        SURAH_LIST.find((s) => s.number === Number(selectedSurah)) || SURAH_LIST[0];
                      const ayatLabel =
                        jadeedFromAyat === jadeedToAyat
                          ? `Ayat ${jadeedFromAyat}`
                          : `Ayat ${jadeedFromAyat} – ${jadeedToAyat}`;
                      return (
                        <table className="w-full max-w-[780px] border-collapse overflow-hidden rounded-xl border-2 border-[#C69C4B] text-center shadow-sm">
                          <thead>
                            <tr className="bg-[#4A2E1B] text-xs font-extrabold uppercase tracking-wider text-white">
                              <th className="w-[48%] border border-[#6B462C] px-5 py-3.5">
                                SURAH (سُورَة)
                              </th>
                              <th className="w-[32%] border border-[#6B462C] px-5 py-3.5">
                                AYAT (الآيَات)
                              </th>
                              <th className="w-[20%] border border-[#6B462C] px-4 py-3.5">
                                PAGE / JUZ
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="bg-[#FBF6EA]">
                              <td className="border border-[#C69C4B] px-5 py-5">
                                <div
                                  className="text-3xl font-bold text-[#3D2716]"
                                  style={{ fontFamily: "'Amiri', 'Scheherazade New', serif" }}
                                >
                                  سورة {jSurah.arabic}
                                </div>
                                <div className="mt-1.5 text-sm font-extrabold text-[#5A3A22]">
                                  {jSurah.number}. {jSurah.name}
                                </div>
                              </td>
                              <td className="border border-[#C69C4B] px-5 py-5 text-2xl font-extrabold text-[#3D2716]">
                                {ayatLabel}
                              </td>
                              <td className="border border-[#C69C4B] px-4 py-5 text-base font-extrabold text-[#3D2716]">
                                P.{currentPage} &nbsp;•&nbsp; Juz {selectedJuz}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      );
                    })()}
                  </div>
                ) : (
                  <>
                    {/* DYNAMIC 1 OR MULTI-JUZ 20-COLUMN RTL EVALUATION GRIDS */}
                    <div className="space-y-2.5 print:space-y-1.5">
                      {exportJuzGrids.map((grid) => {
                        const isMultiJuz = exportJuzGrids.length > 1;
                        return (
                          <table
                            key={grid.juz}
                            className="w-full border-collapse text-center text-xs print:text-[10px]"
                          >
                            <thead>
                              <tr>
                                {grid.columnsRtl.map((pNum) => (
                                  <th
                                    key={pNum}
                                    className={`border border-[#DFC79A] bg-[#FBF6EA] ${
                                      isMultiJuz ? 'py-1' : 'py-2 print:py-1'
                                    } font-extrabold text-[#3D2716]`}
                                  >
                                    {pNum}
                                  </th>
                                ))}
                                <th
                                  className={`w-24 border border-[#4A2E1B] bg-[#4A2E1B] ${
                                    isMultiJuz ? 'py-1' : 'py-2 print:py-1'
                                  } text-[10px] font-extrabold tracking-wider text-[#E5C271]`}
                                >
                                  {isMultiJuz ? `JUZ ${grid.juz}` : ''}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {/* TANBIH ROW */}
                              <tr>
                                {grid.columnsRtl.map((pNum) => {
                                  const ev = pageEvaluations[pNum] || {
                                    tanbeeh: 0,
                                    tanbeehVerified: false
                                  };
                                  return (
                                    <td
                                      key={pNum}
                                      className={`${
                                        isMultiJuz ? 'h-7' : 'h-9 print:h-7'
                                      } border border-[#DFC79A] px-1 ${
                                        ev.tanbeeh > 0 ? 'bg-[#F4F7FC]' : 'bg-white'
                                      }`}
                                    >
                                      {ev.tanbeehVerified ? (
                                        <span className="inline-flex items-center justify-center font-extrabold text-emerald-600">
                                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                                        </span>
                                      ) : ev.tanbeeh > 0 ? (
                                        <div className="flex flex-wrap items-center justify-center gap-0.5">
                                          {Array.from({ length: Math.min(ev.tanbeeh, 8) }).map((_, i) => (
                                            <span
                                              key={i}
                                              className={`inline-block h-1.5 w-1.5 rounded-full ${
                                                ev.tanbeeh > 3 ? 'bg-red-600' : 'bg-blue-600'
                                              }`}
                                            />
                                          ))}
                                        </div>
                                      ) : null}
                                    </td>
                                  );
                                })}
                                <td
                                  className={`border border-[#6B462C] bg-[#4A2E1B] ${
                                    isMultiJuz ? 'py-1' : 'py-2 print:py-1'
                                  } text-[11px] font-extrabold tracking-wider text-white`}
                                >
                                  TANBIH
                                </td>
                              </tr>

                              {/* TALQEEN ROW */}
                              <tr>
                                {grid.columnsRtl.map((pNum) => {
                                  const ev = pageEvaluations[pNum] || {
                                    talqeen: 0,
                                    talqeenVerified: false
                                  };
                                  return (
                                    <td
                                      key={pNum}
                                      className={`${
                                        isMultiJuz ? 'h-7' : 'h-9 print:h-7'
                                      } border border-[#DFC79A] px-1 ${
                                        ev.talqeen > 0 ? 'bg-[#F4F7FC]' : 'bg-white'
                                      }`}
                                    >
                                      {ev.talqeenVerified ? (
                                        <span className="inline-flex items-center justify-center font-extrabold text-emerald-600">
                                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                                        </span>
                                      ) : ev.talqeen > 0 ? (
                                        <div className="flex flex-wrap items-center justify-center gap-0.5">
                                          {Array.from({ length: Math.min(ev.talqeen, 8) }).map((_, i) => (
                                            <span
                                              key={i}
                                              className={`inline-block h-1.5 w-1.5 rounded-full ${
                                                ev.talqeen > 3 ? 'bg-red-600' : 'bg-blue-600'
                                              }`}
                                            />
                                          ))}
                                        </div>
                                      ) : null}
                                    </td>
                                  );
                                })}
                                <td
                                  className={`border border-[#6B462C] bg-[#4A2E1B] ${
                                    isMultiJuz ? 'py-1' : 'py-2 print:py-1'
                                  } text-[11px] font-extrabold tracking-wider text-white`}
                                >
                                  TALQEEN
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        );
                      })}
                    </div>

                    {/* Color Rule Legend */}
                    <p className="mt-2.5 print:mt-1.5 text-center text-[11px] font-semibold text-[#5A3A22]">
                      <span className="text-blue-600">● 1–3 Blue</span> &nbsp;
                      <span className="text-red-600">● 4+ Red</span> &nbsp;|&nbsp;{' '}
                      <span className="text-emerald-600 font-bold">✓ = Verified / Full Page Passed</span>
                    </p>
                  </>
                )}

                {/* PAGE-WISE MISTAKES & TAJWEED AHKAAM TABLE */}
                <div className="mt-5">
                  <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#3D2716]">
                    PAGE-WISE MISTAKES &amp; TAJWEED AHKAAM ({groupedMistakeLogsForExport.length})
                  </h3>

                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-[#4A2E1B] text-[11px] font-bold uppercase text-white">
                        <th className="border border-[#6E4930] px-3 py-2.5">DATE</th>
                        <th className="border border-[#6E4930] px-3 py-2.5">MODE / JUZ</th>
                        <th className="border border-[#6E4930] px-3 py-2.5">SURAH &amp; AYAT</th>
                        <th className="border border-[#6E4930] px-3 py-2.5">PAGE</th>
                        <th className="border border-[#6E4930] px-3 py-2.5 text-right">
                          MISTAKE WORD
                        </th>
                        <th className="border border-[#6E4930] px-3 py-2.5">TYPE</th>
                        <th className="border border-[#6E4930] px-3 py-2.5">
                          SELECTED TAJWEED AHKAAM
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedMistakeLogsForExport.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="border border-[#DFC79A] px-3 py-4 text-center italic text-[#6E4D36]"
                          >
                            No word mistakes recorded in this session.
                          </td>
                        </tr>
                      ) : (
                        groupedMistakeLogsForExport.map((m) => (
                          <tr key={m.id} className="odd:bg-white even:bg-[#FCF9F2]">
                            <td className="border border-[#DFC79A] px-3 py-2.5 font-medium text-[#5A3A22]">
                              {m.date}
                            </td>
                            <td className="border border-[#DFC79A] px-3 py-2.5 font-medium text-[#5A3A22]">
                              {m.modeJuz}
                            </td>
                            <td className="border border-[#DFC79A] px-3 py-2.5 font-medium text-[#5A3A22]">
                              {m.surahAyat}
                            </td>
                            <td className="border border-[#DFC79A] px-3 py-2.5 font-extrabold text-[#3D2716]">
                              P.{m.page}
                            </td>
                            <td
                              dir="rtl"
                              className="border border-[#DFC79A] px-3 py-2 text-right text-xl font-bold text-[#231712]"
                              style={{ fontFamily: "'Scheherazade New', 'Amiri', serif" }}
                            >
                              {m.word}
                            </td>
                            <td className="border border-[#DFC79A] px-3 py-2.5 font-extrabold text-[#3D2716]">
                              {m.type}
                            </td>
                            <td
                              dir="rtl"
                              className="font-al-kanz border border-[#DFC79A] px-3 py-2.5 text-right text-sm font-bold text-[#5A3A22]"
                            >
                              {m.ahkaam.join('، ')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SAVED SESSIONS HISTORY DRAWER / MODAL                                 */}
      {/* ===================================================================== */}
      {historyDrawerOpen && (() => {
        const studentSessions = studentName
          ? savedSessions.filter(
              (s) =>
                String(s.studentName || '').trim().toUpperCase() ===
                studentName.trim().toUpperCase()
            )
          : savedSessions;
        const displayedSessions =
          historyFilterMode === 'student' && studentName ? studentSessions : savedSessions;

        return (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-[#3D2716]/50 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col border-l-2 border-[#C69C4B] bg-[#FAF6EE] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#C69C4B]/30 pb-3">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-[#C69C4B]" />
                <h3 className="text-base font-extrabold text-[#3D2716]">
                  Saved Marking History ({displayedSessions.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryDrawerOpen(false)}
                className="rounded-xl bg-white p-1.5 text-[#3D2716] hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {studentName && (
              <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#C69C4B]/35 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setHistoryFilterMode('student')}
                  className={`truncate rounded-xl px-2 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    historyFilterMode === 'student'
                      ? 'bg-[#4A2E1B] text-white shadow-xs'
                      : 'text-[#6E4D36] hover:text-[#3D2716]'
                  }`}
                >
                  {studentName} ({studentSessions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilterMode('all')}
                  className={`rounded-xl px-2 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                    historyFilterMode === 'all'
                      ? 'bg-[#4A2E1B] text-white shadow-xs'
                      : 'text-[#6E4D36] hover:text-[#3D2716]'
                  }`}
                >
                  All Students ({savedSessions.length})
                </button>
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {displayedSessions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#C69C4B]/50 bg-white p-8 text-center">
                  <p className="text-sm font-bold text-[#3D2716]">
                    {historyFilterMode === 'student' && studentName
                      ? `No Saved Sessions for ${studentName}`
                      : 'No Saved Sessions Yet'}
                  </p>
                  <p className="mt-1 text-xs text-[#6E4D36]">
                    Click &ldquo;Save Session&rdquo; in the top header to store student progress here.
                  </p>
                  {historyFilterMode === 'student' && savedSessions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHistoryFilterMode('all')}
                      className="mt-3 rounded-xl border border-[#C69C4B] bg-[#FAF6EE] px-3 py-1.5 text-xs font-extrabold text-[#3D2716] hover:bg-[#F3E9D2] cursor-pointer"
                    >
                      View All Students ({savedSessions.length})
                    </button>
                  )}
                </div>
              ) : (
                displayedSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="rounded-2xl border border-[#C69C4B]/40 bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-md bg-[#4A2E1B] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          {sess.markingMode} • Juz {sess.selectedJuz}
                        </span>
                        <h4 className="mt-1.5 text-sm font-extrabold text-[#3D2716]">
                          {sess.studentName}
                        </h4>
                        <p className="text-xs text-[#6E4D36]">
                          Date: {formatDisplayDate(sess.sessionDate)} • Saved at {sess.savedAt}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#8C6422]">
                          Mistakes Logged: {sess.mistakeLogs?.length || 0} • Active Page:{' '}
                          {sess.currentPage}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteSession(sess.id)}
                        title="Delete saved session"
                        className="rounded-xl p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLoadSession(sess)}
                      className="mt-3 w-full rounded-xl border border-[#C69C4B] bg-[#FAF6EE] py-2 text-xs font-extrabold text-[#3D2716] transition hover:bg-[#4A2E1B] hover:text-white cursor-pointer"
                    >
                      Open &amp; Resume Session
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* WHATSAPP SHARE MODAL (WHATSAPP / WHATSAPP BUSINESS + PNG / PDF)       */}
      {/* ===================================================================== */}
      {whatsappModalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#3D2716]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[28px] border-2 border-[#C69C4B] bg-[#FAF6EE] p-6 text-[#3D2716] shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#C69C4B]/30 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#128C7E] text-white shadow-sm">
                  <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.16 1.41Z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#3D2716]">
                    Share Report on WhatsApp
                  </h3>
                  <p className="text-[11px] text-[#6E4D36]">
                    {studentName} · {markingMode} (Juz {selectedJuz})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWhatsappModalOpen(false)}
                className="rounded-xl border border-[#C69C4B]/40 bg-white p-2 text-[#3D2716] hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {whatsappPngReady && whatsappFormat === 'png' && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>PNG saved &amp; copied! Choose which WhatsApp app to share with:</span>
              </div>
            )}

            {/* Format Selector: PNG vs PDF */}
            <div className="mb-4">
              <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wide text-[#6E4D36]">
                1. Report Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWhatsappFormat('png')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold transition cursor-pointer ${
                    whatsappFormat === 'png'
                      ? 'border-[#4A2E1B] bg-[#4A2E1B] text-white shadow-xs'
                      : 'border-[#C69C4B]/40 bg-white text-[#3D2716] hover:bg-[#F3E9D2]'
                  }`}
                >
                  <Download className="h-3.5 w-3.5 text-[#E5C271]" />
                  <span>PNG Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWhatsappFormat('pdf')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold transition cursor-pointer ${
                    whatsappFormat === 'pdf'
                      ? 'border-[#4A2E1B] bg-[#4A2E1B] text-white shadow-xs'
                      : 'border-[#C69C4B]/40 bg-white text-[#3D2716] hover:bg-[#F3E9D2]'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5 text-[#E5C271]" />
                  <span>PDF Sheet</span>
                </button>
              </div>
            </div>

            {/* App Chooser: WhatsApp vs WhatsApp Business + Native Share */}
            <div className="space-y-2.5">
              <label className="block text-[11px] font-extrabold uppercase tracking-wide text-[#6E4D36]">
                2. Choose WhatsApp App
              </label>

              {typeof navigator !== 'undefined' &&
                typeof navigator.share === 'function' &&
                whatsappFormat === 'png' && (
                  <button
                    type="button"
                    disabled={whatsappBusy}
                    onClick={() => handleShareViaWhatsApp('native')}
                    className="flex w-full items-center justify-between rounded-2xl border-2 border-emerald-600 bg-gradient-to-r from-[#128C7E] to-[#075E54] px-4 py-3 text-left text-white shadow-md transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-extrabold">
                        Direct File Share (Choose App)
                      </p>
                      <p className="text-[10px] text-emerald-100">
                        Opens your device picker to choose WhatsApp or WhatsApp Business with PNG attached
                      </p>
                    </div>
                    <Download className="h-4 w-4 shrink-0 text-[#E5C271]" />
                  </button>
                )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={whatsappBusy}
                  onClick={() => handleShareViaWhatsApp('normal')}
                  className="flex items-center gap-2.5 rounded-2xl border-2 border-[#128C7E]/50 bg-white px-3.5 py-3 text-left shadow-xs transition hover:border-[#128C7E] hover:bg-emerald-50/50 disabled:opacity-60 cursor-pointer"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366] text-white">
                    <svg className="h-4.5 w-4.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.83 2.07.98.3.15.5.23.58.35.08.13.08.73-.16 1.41Z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#3D2716]">WhatsApp</p>
                    <p className="text-[10px] text-[#6E4D36]">Personal Messenger</p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={whatsappBusy}
                  onClick={() => handleShareViaWhatsApp('business')}
                  className="flex items-center gap-2.5 rounded-2xl border-2 border-[#075E54]/45 bg-white px-3.5 py-3 text-left shadow-xs transition hover:border-[#075E54] hover:bg-teal-50/50 disabled:opacity-60 cursor-pointer"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#075E54] text-white font-extrabold text-xs">
                    WB
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#3D2716]">WhatsApp Business</p>
                    <p className="text-[10px] text-[#6E4D36]">Madrasah / Official</p>
                  </div>
                </button>
              </div>
            </div>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-[#6E4D36]">
              Tip: Press <kbd className="rounded border border-[#C69C4B]/40 bg-white px-1.5 py-0.5 font-mono font-bold">W</kbd> anytime to save PNG &amp; open WhatsApp Share.
            </p>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STICKY MOBILE ONE-SCREEN QUICK-MARK DOCK (MOBILE ONLY: lg:hidden)     */}
      {/* ===================================================================== */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[#C69C4B]/70 bg-[#FFFDF8]/95 px-2.5 py-2 shadow-[0_-8px_28px_-8px_rgba(61,39,22,0.22)] backdrop-blur-md lg:hidden">
        {/* Murajah Live Question Mini Cue Bar on Mobile */}
        {markingMode === 'Murajah' && murajahQuestion && (
          <div className="mb-1.5 flex items-center justify-between gap-1.5 rounded-xl border border-[#C69C4B]/45 bg-[#FAF6EE] px-2.5 py-1">
            <button
              type="button"
              onClick={() => {
                setHighlightedQuestionVerseKey(murajahQuestion.verseKey);
                jumpToPage(murajahQuestion.page);
              }}
              className="truncate text-left text-[11px] font-bold text-[#3D2716]"
            >
              Q: {murajahQuestion.surahName} • Ayat {murajahQuestion.ayahNumber} (P.{murajahQuestion.page})
            </button>
            <div className="flex shrink-0 items-center gap-1">
              {highlightedQuestionVerseKey && (
                <button
                  type="button"
                  onClick={() => setHighlightedQuestionVerseKey(null)}
                  title="Remove Ayah Highlight"
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={loadingMurajahQ}
                onClick={() => generateMurajahQuestion(selectedJuz)}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-[#4A2E1B] px-2 py-1 text-[10px] font-bold text-white"
              >
                <RefreshCw className={`h-3 w-3 text-[#E5C271] ${loadingMurajahQ ? 'animate-spin' : ''}`} />
                <span>Next Q</span>
              </button>
            </div>
          </div>
        )}

        {/* Row 1: Quick Page Nav + Mode Switcher */}
        <div className="mb-1.5 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => jumpToPage(currentPage - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white text-[#3D2716] disabled:opacity-40"
              aria-label="Previous Page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[44px] text-center text-[11px] font-extrabold text-[#3D2716]">
              P.{currentPage}
            </span>
            <button
              type="button"
              disabled={currentPage >= 604}
              onClick={() => jumpToPage(currentPage + 1)}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white text-[#3D2716] disabled:opacity-40"
              aria-label="Next Page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid flex-1 grid-cols-4 gap-1 rounded-xl border border-[#C69C4B]/35 bg-[#FAF6EE] p-0.5">
            {MARKING_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setMarkingMode(mode);
                  if (mode === 'Tasmee') {
                    setQuranFullscreen(true);
                    document.documentElement.requestFullscreen?.().catch(() => {});
                  }
                }}
                className={`rounded-lg py-1 text-[10px] font-extrabold transition ${
                  markingMode === mode
                    ? 'bg-[#4A2E1B] text-white'
                    : 'text-[#5A3A22]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Instant Marking Controls (Jadeed Surah/Ayat OR Tanbeeh & Talqeen) */}
        {markingMode === 'Jadeed' ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C69C4B]/40 bg-white px-2.5 py-1.5">
            <span className="truncate text-[11px] font-extrabold text-[#3D2716]">
              {(SURAH_LIST.find((s) => s.number === Number(selectedSurah)) || SURAH_LIST[0]).name}
            </span>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6E4D36]">
              <span>Ayat</span>
              <input
                type="number"
                min={1}
                max={286}
                value={jadeedFromAyat}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setJadeedFromAyat(val);
                  if (val > jadeedToAyat) setJadeedToAyat(val);
                }}
                className="w-12 rounded-lg border border-[#C69C4B]/45 bg-[#FAF6EE] py-1 text-center text-xs font-extrabold text-[#3D2716]"
              />
              <span>–</span>
              <input
                type="number"
                min={1}
                max={286}
                value={jadeedToAyat}
                onChange={(e) => setJadeedToAyat(Math.max(1, Number(e.target.value) || 1))}
                className="w-12 rounded-lg border border-[#C69C4B]/45 bg-[#FAF6EE] py-1 text-center text-xs font-extrabold text-[#3D2716]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {/* Mobile Tanbeeh Control */}
            <div
              onClick={() => setActiveRowFocus('tanbeeh')}
              className={`flex items-center justify-between rounded-xl border px-2 py-1.5 ${
                activeRowFocus === 'tanbeeh'
                  ? 'border-[#C69C4B] bg-[#FAF6EE]'
                  : 'border-[#C69C4B]/30 bg-white'
              }`}
            >
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-extrabold text-[#3D2716]">Tanbeeh</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                    currentEval.tanbeeh > 3
                      ? 'bg-red-100 text-red-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {currentEval.tanbeeh}
                </span>
              </div>
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() =>
                    updatePageEval(currentPage, (prev) => ({
                      ...prev,
                      tanbeeh: Math.max(0, prev.tanbeeh - 1),
                    }))
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white text-[#3D2716]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePageEval(currentPage, (prev) => ({
                      ...prev,
                      tanbeeh: prev.tanbeeh + 1,
                    }))
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#4A2E1B] text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={currentEval.tanbeeh > 0}
                  onClick={() =>
                    updatePageEval(currentPage, (prev) => ({
                      ...prev,
                      tanbeehVerified: !prev.tanbeehVerified,
                    }))
                  }
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                    currentEval.tanbeeh > 0
                      ? 'border-stone-200 bg-stone-100 text-stone-300 opacity-60'
                      : currentEval.tanbeehVerified
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-[#C69C4B]/45 bg-white text-emerald-600'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                </button>
              </div>
            </div>

            {/* Mobile Talqeen Control */}
            <div
              onClick={() => setActiveRowFocus('talqeen')}
              className={`flex items-center justify-between rounded-xl border px-2 py-1.5 ${
                activeRowFocus === 'talqeen'
                  ? 'border-[#C69C4B] bg-[#FAF6EE]'
                  : 'border-[#C69C4B]/30 bg-white'
              }`}
            >
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-extrabold text-[#3D2716]">Talqeen</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                    currentEval.talqeen > 3
                      ? 'bg-red-100 text-red-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {currentEval.talqeen}
                </span>
              </div>
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() =>
                    updatePageEval(currentPage, (prev) => ({
                      ...prev,
                      talqeen: Math.max(0, prev.talqeen - 1),
                    }))
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#C69C4B]/45 bg-white text-[#3D2716]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePageEval(currentPage, (prev) => ({
                      ...prev,
                      talqeen: prev.talqeen + 1,
                    }))
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#4A2E1B] text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={currentEval.talqeen > 0}
                  onClick={() =>
                    updatePageEval(currentPage, (prev) => ({
                      ...prev,
                      talqeenVerified: !prev.talqeenVerified,
                    }))
                  }
                  className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                    currentEval.talqeen > 0
                      ? 'border-stone-200 bg-stone-100 text-stone-300 opacity-60'
                      : currentEval.talqeenVerified
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-[#C69C4B]/45 bg-white text-emerald-600'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}