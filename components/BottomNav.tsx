import React from 'react';
import { Scene } from '../types';
import { Camera, Flame, History, Settings } from 'lucide-react';

interface BottomNavProps {
  currentScene: Scene;
  onSelectScene: (scene: Scene) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({
  currentScene,
  onSelectScene
}) => {
  const navItems = [
    {
      id: 'HOME' as Scene,
      label: 'Scanner',
      icon: Camera
    },
    {
      id: 'TRACKER' as Scene,
      label: 'Tracker',
      icon: Flame
    },
    {
      id: 'HISTORY' as Scene,
      label: 'History',
      icon: History
    },
    {
      id: 'SETTINGS' as Scene,
      label: 'Settings',
      icon: Settings
    }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 pointer-events-none flex justify-center px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-2">
      <nav className="pointer-events-auto liquid-glass rounded-3xl p-1.5 flex items-center gap-1.5 shadow-2xl border border-white/40 dark:border-white/10 max-w-md w-full justify-around backdrop-blur-2xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentScene === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onSelectScene(item.id)}
              className={`relative flex flex-col items-center justify-center py-2 px-3 rounded-2xl transition-all duration-300 flex-1 ${
                isActive
                  ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/25 scale-[1.02]'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/5'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform duration-200 ${isActive ? 'scale-110' : ''}`} />
              </div>
              <span className={`text-[10px] font-bold tracking-tight mt-0.5 whitespace-nowrap transition-opacity ${isActive ? 'opacity-100' : 'opacity-80'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default BottomNav;

