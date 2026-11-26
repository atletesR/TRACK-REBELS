import React from 'react';
import { Flag, Home, ShieldCheck, Users } from 'lucide-react';
import { MorphIcon } from 'morphicons/react';
import { CircleUserRound as CircleUserRoundData, UserRound as UserRoundData } from 'lucide';
import { AccountUser, TabType } from '../types';
import { TrackRebelsLogo } from './CustomIcons';

interface HeaderNavProps {
  currentTab: TabType;
  user: AccountUser | null;
  onTabChange: (tab: TabType) => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({ currentTab, user, onTabChange }) => {
  const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'home' as const, label: 'Inicio', icon: Home },
    { id: 'events' as const, label: 'Eventos', icon: Flag },
    { id: 'communities' as const, label: 'Comunidades', icon: Users },
  ];
  if (user?.role === 'ADMIN') tabs.push({ id: 'admin', label: 'Administración', icon: ShieldCheck });

  return (
    <header className="app-header sticky top-0 z-40 border-b border-[#deded8] bg-white/95 px-4 py-2 shadow-sm backdrop-blur-md md:px-8 lg:px-12">
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-3">
        <button 
          onClick={() => onTabChange('home')}
          className="shrink-0 rounded-lg text-left transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2]"
          title="Ir al inicio"
        >
          <TrackRebelsLogo />
        </button>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 rounded-2xl bg-[#f5f5f1] p-1.5 md:flex">
          {tabs.map(({ id, label, icon: Icon }) => {
            const isActive = currentTab === id;
            return (
              <button
                key={id}
                onClick={() => onTabChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex h-10 items-center gap-2 rounded-xl px-4 text-[11px] font-bold uppercase tracking-[0.1em] transition-[color,background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${
                  isActive
                    ? 'bg-[#0157a2] text-white shadow-sm'
                    : 'text-[#6f6f6a] hover:bg-white hover:text-[#0157a2]'
                }`}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => onTabChange('profile')}
          aria-label={user ? `Ver perfil de ${user.name}` : 'Iniciar sesión o crear cuenta'}
          aria-current={currentTab === 'profile' ? 'page' : undefined}
          className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-[color,background-color,border-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] focus-visible:ring-offset-2 ${
            currentTab === 'profile'
              ? 'border-[#0157a2] bg-[#0157a2] text-white'
              : 'border-[#deded8] bg-white text-[#6f6f6a] hover:border-[#0157a2] hover:text-[#0157a2]'
          }`}
          title={user ? `Ver perfil de ${user.name}` : 'Iniciar sesión o crear cuenta'}
        >
          {user ? (
            <span className="text-xs font-bold" aria-hidden="true">
              {user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}
            </span>
          ) : (
            <MorphIcon
              icon={currentTab === 'profile' ? CircleUserRoundData : UserRoundData}
              className="h-6 w-6"
              size={24}
              reducedMotion="user"
              spring="snappy"
            />
          )}
        </button>
      </div>

      <nav aria-label="Navegación principal" className="mx-auto flex max-w-6xl items-center gap-1 rounded-2xl bg-[#f5f5f1] p-1 md:hidden">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = currentTab === id;
          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              className={`flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-1 text-[10px] font-bold transition-[color,background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0157a2] ${
                isActive
                  ? 'bg-[#0157a2] text-white shadow-sm'
                  : 'text-[#6f6f6a] hover:bg-white hover:text-[#0157a2]'
              }`}
            >
              <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              <span className="truncate">{label === 'Comunidades' ? 'Comunidad' : label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
