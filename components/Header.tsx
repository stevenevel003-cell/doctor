import React from 'react';
import { PWAInstallButton } from './PWAInstallButton';

const Header: React.FC = () => {
  return (
    <div className="w-full">
      {/* Liquid Glass Top App Bar */}
      <div className="fixed top-0 left-0 right-0 z-40 liquid-glass border-b border-white/30 dark:border-white/10 px-4 py-3 backdrop-blur-2xl">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center text-white font-black text-xs shadow-md shadow-brand-500/30">
              DOC
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-sm tracking-tight text-black dark:text-white">Doc AI</span>
              <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                Vision
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              Nutrition &amp; Health
            </span>
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Header;
