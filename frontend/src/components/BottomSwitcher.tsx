import React from 'react';
import { TabType } from '../types';
import { Home, Flag, Users, User, Compass } from 'lucide-react';

interface BottomSwitcherProps {
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
  isFrameMode: boolean;
  onToggleFrame: () => void;
}

export const BottomSwitcher: React.FC<BottomSwitcherProps> = ({
  currentTab,
  onTabChange,
  isFrameMode,
  onToggleFrame,
}) => {
  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Inicio', icon: <Home className="w-4 h-4" /> },
    { id: 'events', label: 'Eventos', icon: <Flag className="w-4 h-4" /> },
    { id: 'communities', label: 'Comunidades', icon: <Users className="w-4 h-4" /> },
    { id: 'profile', label: 'Perfil', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 bg-white text-[#171717] px-2 py-2 rounded-none shadow-none border border-[#deded8] text-xs">
      <div className="flex items-center gap-1 pr-1 border-r border-[#deded8]">
        {tabs.map(tab => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center justify-center gap-1.5 min-w-10 sm:min-w-0 h-10 px-3 rounded-none text-[10px] font-bold uppercase tracking-[0.12em] transition-[color,background-color,transform] duration-150 ease-out active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2 focus-visible:ring-offset-white cursor-pointer ${
                isActive
                  ? 'bg-[#0157a2] text-white'
                  : 'text-[#6f6f6a] hover:text-[#0157a2] hover:bg-[#e8f1f8]'
              }`}
              title={tab.label}
            >
              {tab.icon}
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <button
        onClick={onToggleFrame}
        className="text-[10px] font-mono text-[#6f6f6a] hover:text-[#0157a2] px-2 py-1 rounded-none hover:bg-[#e8f1f8] transition-colors cursor-pointer hidden md:flex items-center gap-1"
        title="Alternar entre marco de smartphone y ancho fluido"
      >
        <span>{isFrameMode ? '📱 Marco' : '🖥️ Fluido'}</span>
      </button>
    </div>
  );
};
