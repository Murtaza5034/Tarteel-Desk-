export interface ClockCity {
  id: string;
  name: string;
  nameAr: string;
  country: string;
  countryAr: string;
  timezone: string;
}

export const CLOCK_CITIES: ClockCity[] = [
  { id: 'local', name: 'Local Device Time', nameAr: 'التوقيت المحلي للجهاز', country: 'Auto-Detect', countryAr: 'تلقائي', timezone: '' },
  { id: 'makkah', name: 'Makkah', nameAr: 'مكة المكرمة', country: 'Saudi Arabia', countryAr: 'السعودية', timezone: 'Asia/Riyadh' },
  { id: 'madinah', name: 'Madinah', nameAr: 'المدينة المنورة', country: 'Saudi Arabia', countryAr: 'السعودية', timezone: 'Asia/Riyadh' },
  { id: 'riyadh', name: 'Riyadh', nameAr: 'الرياض', country: 'Saudi Arabia', countryAr: 'السعودية', timezone: 'Asia/Riyadh' },
  { id: 'jeddah', name: 'Jeddah', nameAr: 'جدة', country: 'Saudi Arabia', countryAr: 'السعودية', timezone: 'Asia/Riyadh' },
  { id: 'dubai', name: 'Dubai', nameAr: 'دبي', country: 'UAE', countryAr: 'الإمارات', timezone: 'Asia/Dubai' },
  { id: 'abu-dhabi', name: 'Abu Dhabi', nameAr: 'أبو ظبي', country: 'UAE', countryAr: 'الإمارات', timezone: 'Asia/Dubai' },
  { id: 'doha', name: 'Doha', nameAr: 'الدوحة', country: 'Qatar', countryAr: 'قطر', timezone: 'Asia/Qatar' },
  { id: 'kuwait', name: 'Kuwait City', nameAr: 'مدينة الكويت', country: 'Kuwait', countryAr: 'الكويت', timezone: 'Asia/Kuwait' },
  { id: 'manama', name: 'Manama', nameAr: 'المنامة', country: 'Bahrain', countryAr: 'البحرين', timezone: 'Asia/Bahrain' },
  { id: 'muscat', name: 'Muscat', nameAr: 'مسقط', country: 'Oman', countryAr: 'عمان', timezone: 'Asia/Muscat' },
  { id: 'amman', name: 'Amman', nameAr: 'عمّان', country: 'Jordan', countryAr: 'الأردن', timezone: 'Asia/Amman' },
  { id: 'jerusalem', name: 'Al-Quds (Jerusalem)', nameAr: 'القدس', country: 'Palestine', countryAr: 'فلسطين', timezone: 'Asia/Jerusalem' },
  { id: 'baghdad', name: 'Baghdad', nameAr: 'بغداد', country: 'Iraq', countryAr: 'العراق', timezone: 'Asia/Baghdad' },
  { id: 'cairo', name: 'Cairo', nameAr: 'القاهرة', country: 'Egypt', countryAr: 'مصر', timezone: 'Africa/Cairo' },
  { id: 'casablanca', name: 'Casablanca', nameAr: 'الدار البيضاء', country: 'Morocco', countryAr: 'المغرب', timezone: 'Africa/Casablanca' },
  { id: 'tunis', name: 'Tunis', nameAr: 'تونس', country: 'Tunisia', countryAr: 'تونس', timezone: 'Africa/Tunis' },
  { id: 'algiers', name: 'Algiers', nameAr: 'الجزائر', country: 'Algeria', countryAr: 'الجزائر', timezone: 'Africa/Algiers' },
  { id: 'istanbul', name: 'Istanbul', nameAr: 'إسطنبول', country: 'Turkey', countryAr: 'تركيا', timezone: 'Europe/Istanbul' },
  { id: 'karachi', name: 'Karachi', nameAr: 'كراتشي', country: 'Pakistan', countryAr: 'باكستان', timezone: 'Asia/Karachi' },
  { id: 'lahore', name: 'Lahore', nameAr: 'لاهور', country: 'Pakistan', countryAr: 'باكستان', timezone: 'Asia/Karachi' },
  { id: 'islamabad', name: 'Islamabad', nameAr: 'إسلام آباد', country: 'Pakistan', countryAr: 'باكستان', timezone: 'Asia/Karachi' },
  { id: 'mumbai', name: 'Mumbai', nameAr: 'مومباي', country: 'India', countryAr: 'الهند', timezone: 'Asia/Kolkata' },
  { id: 'delhi', name: 'New Delhi', nameAr: 'نيودلهي', country: 'India', countryAr: 'الهند', timezone: 'Asia/Kolkata' },
  { id: 'hyderabad', name: 'Hyderabad', nameAr: 'حيدر آباد', country: 'India', countryAr: 'الهند', timezone: 'Asia/Kolkata' },
  { id: 'dhaka', name: 'Dhaka', nameAr: 'دكا', country: 'Bangladesh', countryAr: 'بنغلاديش', timezone: 'Asia/Dhaka' },
  { id: 'colombo', name: 'Colombo', nameAr: 'كولومبو', country: 'Sri Lanka', countryAr: 'سريلانكا', timezone: 'Asia/Colombo' },
  { id: 'kuala-lumpur', name: 'Kuala Lumpur', nameAr: 'كوالالمبور', country: 'Malaysia', countryAr: 'ماليزيا', timezone: 'Asia/Kuala_Lumpur' },
  { id: 'jakarta', name: 'Jakarta', nameAr: 'جاكرتا', country: 'Indonesia', countryAr: 'إندونيسيا', timezone: 'Asia/Jakarta' },
  { id: 'singapore', name: 'Singapore', nameAr: 'سنغافورة', country: 'Singapore', countryAr: 'سنغافورة', timezone: 'Asia/Singapore' },
  { id: 'tokyo', name: 'Tokyo', nameAr: 'طوكيو', country: 'Japan', countryAr: 'اليابان', timezone: 'Asia/Tokyo' },
  { id: 'london', name: 'London', nameAr: 'لندن', country: 'United Kingdom', countryAr: 'المملكة المتحدة', timezone: 'Europe/London' },
  { id: 'birmingham', name: 'Birmingham', nameAr: 'برمنغهام', country: 'United Kingdom', countryAr: 'المملكة المتحدة', timezone: 'Europe/London' },
  { id: 'paris', name: 'Paris', nameAr: 'باريس', country: 'France', countryAr: 'فرنسا', timezone: 'Europe/Paris' },
  { id: 'berlin', name: 'Berlin', nameAr: 'برلين', country: 'Germany', countryAr: 'ألمانيا', timezone: 'Europe/Berlin' },
  { id: 'amsterdam', name: 'Amsterdam', nameAr: 'أمستردام', country: 'Netherlands', countryAr: 'هولندا', timezone: 'Europe/Amsterdam' },
  { id: 'zurich', name: 'Zurich', nameAr: 'زيورخ', country: 'Switzerland', countryAr: 'سويسرا', timezone: 'Europe/Zurich' },
  { id: 'moscow', name: 'Moscow', nameAr: 'موسكو', country: 'Russia', countryAr: 'روسيا', timezone: 'Europe/Moscow' },
  { id: 'new-york', name: 'New York', nameAr: 'نيويورك', country: 'USA', countryAr: 'أمريكا', timezone: 'America/New_York' },
  { id: 'chicago', name: 'Chicago', nameAr: 'شيكاغو', country: 'USA', countryAr: 'أمريكا', timezone: 'America/Chicago' },
  { id: 'houston', name: 'Houston', nameAr: 'هيوستن', country: 'USA', countryAr: 'أمريكا', timezone: 'America/Chicago' },
  { id: 'los-angeles', name: 'Los Angeles', nameAr: 'لوس أنجلوس', country: 'USA', countryAr: 'أمريكا', timezone: 'America/Los_Angeles' },
  { id: 'toronto', name: 'Toronto', nameAr: 'تورونتو', country: 'Canada', countryAr: 'كندا', timezone: 'America/Toronto' },
  { id: 'vancouver', name: 'Vancouver', nameAr: 'فانكوفر', country: 'Canada', countryAr: 'كندا', timezone: 'America/Vancouver' },
  { id: 'johannesburg', name: 'Johannesburg', nameAr: 'جوهانسبرغ', country: 'South Africa', countryAr: 'جنوب أفريقيا', timezone: 'Africa/Johannesburg' },
  { id: 'lagos', name: 'Lagos', nameAr: 'لاغوس', country: 'Nigeria', countryAr: 'نيجيريا', timezone: 'Africa/Lagos' },
  { id: 'nairobi', name: 'Nairobi', nameAr: 'نيروبي', country: 'Kenya', countryAr: 'كينيا', timezone: 'Africa/Nairobi' },
  { id: 'sydney', name: 'Sydney', nameAr: 'سيدني', country: 'Australia', countryAr: 'أستراليا', timezone: 'Australia/Sydney' },
  { id: 'melbourne', name: 'Melbourne', nameAr: 'ملبورن', country: 'Australia', countryAr: 'أستراليا', timezone: 'Australia/Melbourne' },
  { id: 'auckland', name: 'Auckland', nameAr: 'أوكلاند', country: 'New Zealand', countryAr: 'نيوزيلندا', timezone: 'Pacific/Auckland' },
];

export function resolveCityById(cityId?: string): ClockCity {
  return CLOCK_CITIES.find((c) => c.id === cityId) || CLOCK_CITIES[0];
}

export function getEffectiveTimezone(cityId?: string, explicitTimezone?: string): string {
  const city = resolveCityById(cityId);
  if (city.timezone) return city.timezone;
  if (explicitTimezone) return explicitTimezone;
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export interface FormattedCityClock {
  hours: string;
  minutes: string;
  seconds: string;
  dayPeriod: string;
  dateLabel: string;
  tzShort: string;
}

export function formatCityClock(
  now: Date,
  timezone?: string,
  language: 'en' | 'ar' = 'en'
): FormattedCityClock {
  const locale = language === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US';
  const tz = timezone || getEffectiveTimezone();

  try {
    const timeParts = new Intl.DateTimeFormat(locale, {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).formatToParts(now);

    const getPart = (type: string) => timeParts.find((p) => p.type === type)?.value || '';
    const hours = getPart('hour').padStart(2, '0');
    const minutes = getPart('minute').padStart(2, '0');
    const seconds = getPart('second').padStart(2, '0');
    const dayPeriod = getPart('dayPeriod');

    const dateLabel = new Intl.DateTimeFormat(locale, {
      timeZone: tz,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(now);

    const tzParts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(now);
    const tzShort = tzParts.find((p) => p.type === 'timeZoneName')?.value || tz;

    return { hours, minutes, seconds, dayPeriod, dateLabel, tzShort };
  } catch {
    const pad = (n: number) => String(n).padStart(2, '0');
    const rawH = now.getHours();
    const h12 = rawH % 12 || 12;
    return {
      hours: pad(h12),
      minutes: pad(now.getMinutes()),
      seconds: pad(now.getSeconds()),
      dayPeriod: rawH >= 12 ? (language === 'ar' ? 'م' : 'PM') : language === 'ar' ? 'ص' : 'AM',
      dateLabel: now.toDateString(),
      tzShort: 'LOCAL',
    };
  }
}

export function formatDurationHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}
