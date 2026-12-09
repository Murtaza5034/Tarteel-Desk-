import React, { useEffect, useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    if (isStandalone) return;

    const handleBeforeInstall = (e: Event) => {
      if (window.matchMedia('(min-width: 1024px)').matches) return;
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Detect iOS Safari (where beforeinstallprompt does not fire)
    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIos && isSafari) {
      setShowIosHint(true);
    }

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  if (dismissed || (!deferredPrompt && !showIosHint)) return null;

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="fixed top-3 inset-x-3 z-50 mx-auto max-w-md lg:hidden">
      <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#C69C4B] bg-[#3D2716] px-3.5 py-2.5 text-[#FAF6EE] shadow-2xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C69C4B]/20 text-[#E5C271]">
            <Smartphone className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-white">Install Tarteel Desk App</p>
            {deferredPrompt ? (
              <p className="truncate text-[10px] text-[#E5C271]">
                Use full-screen like a native Android app
              </p>
            ) : (
              <p className="flex items-center gap-1 text-[10px] text-[#E5C271]">
                Tap <Share className="inline h-3 w-3" /> then <strong>Add to Home Screen</strong>
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex items-center gap-1 rounded-xl bg-[#C69C4B] px-3 py-1.5 text-[11px] font-extrabold text-[#231712] shadow-xs active:scale-95"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss install prompt"
            className="rounded-lg p-1 text-[#FAF6EE]/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
