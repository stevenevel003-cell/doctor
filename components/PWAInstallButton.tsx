import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleAction = () => {
    if (isInstallable) {
      install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <section className="liquid-card p-6 border border-brand-500/25">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-black dark:text-white">Install Doc AI App</h3>
                <p className="text-xs text-zinc-500 font-medium">
                  Add to your home screen for instant camera access and offline logs.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAction}
              className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 cal-button-primary text-xs uppercase tracking-wider font-bold"
            >
              <Download className="w-4 h-4" />
              <span>{isIOS ? 'iOS Setup' : 'Install'}</span>
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-500 text-white text-[11px] font-bold uppercase tracking-wider shadow-sm shadow-brand-500/25 hover:bg-brand-600 active:scale-95 transition-all"
          title="Install Doc AI App"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install</span>
        </button>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="liquid-glass w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-white/40 dark:border-white/10">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-black text-black dark:text-white">
                Install on iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-black dark:hover:text-white"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-zinc-600 dark:text-zinc-300 font-medium">
              <div className="flex items-center gap-3 p-3 rounded-xl liquid-card">
                <Share className="w-4 h-4 text-brand-500 shrink-0" />
                <span>
                  1. Tap the <strong>Share</strong> button in the Safari toolbar.
                </span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl liquid-card">
                <PlusSquare className="w-4 h-4 text-brand-500 shrink-0" />
                <span>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full py-2.5 cal-button-primary text-xs uppercase tracking-wider font-bold"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
