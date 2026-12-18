import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import TarteelDeskLogo from './components/TarteelDeskLogo';
import { api, getStoredToken, setStoredToken, TeacherUser, WorkspaceData } from './api';
import TeacherAuthPage from './components/TeacherAuthPage';
import PwaInstallPrompt from './components/PwaInstallPrompt';
import ModeSelectorPage from './components/ModeSelectorPage';
import SettingsModal, { StudioSettings } from './components/SettingsModal';
import HifzDashboard from '../quran_hifz_recitation_marking_dashboard (1)';

const SETTINGS_KEY = 'hifz_studio_settings_v1';
const STUDIO_MODE_KEY = 'hifz_studio_mode_v1';
const CACHED_SESSION_KEY = 'hifz_cached_session_v1';

function readCachedSession(): { teacher: TeacherUser; workspace: WorkspaceData } | null {
  try {
    const raw = localStorage.getItem(CACHED_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.teacher?.id && parsed?.workspace) return parsed;
  } catch {}
  return null;
}

function writeCachedSession(teacher: TeacherUser | null, workspace: WorkspaceData | null): void {
  try {
    if (teacher && workspace) {
      localStorage.setItem(CACHED_SESSION_KEY, JSON.stringify({ teacher, workspace }));
    } else {
      localStorage.removeItem(CACHED_SESSION_KEY);
    }
  } catch {}
}

export default function App() {
  const [teacher, setTeacher] = useState<TeacherUser | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [booting, setBooting] = useState(true);
  const [studioMode, setStudioMode] = useState<'normal' | 'online' | null>(() => {
    try {
      const saved = localStorage.getItem(STUDIO_MODE_KEY);
      if (saved === 'normal' || saved === 'online') return saved;
    } catch {}
    return null;
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<StudioSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { darkMode: false, language: 'en' };
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
    document.documentElement.classList.toggle('dark-studio', Boolean(settings.darkMode));
    document.documentElement.classList.toggle('font-al-kanz', settings.language === 'ar');
  }, [settings]);

  useEffect(() => {
    try {
      if (studioMode) localStorage.setItem(STUDIO_MODE_KEY, studioMode);
      else localStorage.removeItem(STUDIO_MODE_KEY);
    } catch {}
  }, [studioMode]);

  const loadTeacherWorkspace = async (user: TeacherUser) => {
    const ws = await api.getWorkspace();
    setTeacher(user);
    setWorkspace(ws);
    writeCachedSession(user, ws);
  };

  useEffect(() => {
    const token = getStoredToken();
    // Immediately show cached session if available while verifying/refreshing in background
    const cached = readCachedSession();
    if (cached) {
      setTeacher(cached.teacher);
      setWorkspace(cached.workspace);
      setBooting(false);
    }

    let cancelled = false;
    (async () => {
      // Even if localStorage/backup cookie is empty, still check /api/auth/me once
      // because the server-side HttpOnly td_session cookie may still be valid.
      const retryDelays = token || cached ? [1500, 3000, 5000, 7000] : [0];
      for (let attempt = 0; attempt < retryDelays.length; attempt++) {
        try {
          const [meRes, ws] = await Promise.all([api.me(), api.getWorkspace()]);
          if (cancelled) return;
          if (meRes.token) {
            setStoredToken(meRes.token);
          }
          setTeacher(meRes.teacher);
          setWorkspace(ws);
          writeCachedSession(meRes.teacher, ws);
          break;
        } catch (err: any) {
          if (cancelled) return;
          // Only log out when server explicitly rejects the session with 401
          if (err?.status === 401) {
            setStoredToken(null);
            writeCachedSession(null, null);
            setTeacher(null);
            setWorkspace(null);
            break;
          }
          // Transient Render cold-start / deploy / network error -> retry with backoff, keep session intact
          const delay = retryDelays[attempt];
          if (attempt < retryDelays.length - 1 && delay > 0) {
            await new Promise((r) => setTimeout(r, delay));
          }
        }
      }
      if (!cancelled) {
        setBooting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthenticated = async (user: TeacherUser) => {
    setBooting(true);
    try {
      await loadTeacherWorkspace(user);
    } finally {
      setBooting(false);
    }
  };

  const handleLogout = () => {
    api.logout().catch(() => {});
    setStoredToken(null);
    writeCachedSession(null, null);
    setTeacher(null);
    setWorkspace(null);
    setStudioMode(null);
  };

  const themeWrapperClass = settings.language === 'ar' ? 'font-al-kanz' : '';

  if (booting) {
    return (
      <div className={`min-h-screen bg-[#FAF6EE] flex flex-col items-center justify-center gap-4 text-[#3D2716] ${themeWrapperClass}`}>
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#C69C4B] to-[#8C6422] flex items-center justify-center shadow-lg">
          <TarteelDeskLogo className="w-8 h-8 text-white" />
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold text-[#6E4D36]">
          <Loader2 className="w-4 h-4 animate-spin text-[#C69C4B]" />
          <span>{settings.language === 'ar' ? 'جاري تحميل بوابة ترتيل ديسك...' : 'Opening Tarteel Desk...'}</span>
        </div>
      </div>
    );
  }

  if (!teacher || !workspace) {
    return (
      <div className={themeWrapperClass}>
        <PwaInstallPrompt />
        <TeacherAuthPage onAuthenticated={handleAuthenticated} />
      </div>
    );
  }

  if (!studioMode) {
    return (
      <div className={themeWrapperClass}>
        <PwaInstallPrompt />
        <ModeSelectorPage
          teacher={teacher}
          settings={settings}
          onSelectMode={(mode) => setStudioMode(mode)}
          onOpenSettings={() => setSettingsOpen(true)}
          onLogout={handleLogout}
        />
        <SettingsModal
          open={settingsOpen}
          settings={settings}
          teacher={teacher}
          onTeacherUpdated={(updated) => setTeacher(updated)}
          onUpdate={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className={themeWrapperClass}>
      <PwaInstallPrompt />
      <HifzDashboard
        key={teacher.id}
        teacher={teacher}
        initialWorkspace={workspace}
        studioMode={studioMode}
        language={settings.language}
        clockCityId={settings.clockCityId}
        clockTimezone={settings.clockTimezone}
        onOpenSettings={() => setSettingsOpen(true)}
        onSwitchMode={() => setStudioMode((m) => (m === 'online' ? 'normal' : 'online'))}
        onLogout={handleLogout}
      />
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdate={setSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
