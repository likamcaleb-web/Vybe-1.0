import React from 'react';
import {
  Home,
  Compass,
  PlusSquare,
  MessageCircle,
  Bell,
  User,
  Settings,
  Sun,
  Moon,
  LogIn,
} from 'lucide-react';
import type { NavSection, VybeUser } from '../types';
import { VybeLogo } from './VybeLogo';
import { Avatar } from './Avatar';

interface NavigationShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  currentUser: VybeUser | null;
  unreadMessagesCount: number;
  unreadNotificationsCount: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenCreate: () => void;
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeSection,
  onNavigate,
  currentUser,
  unreadMessagesCount,
  unreadNotificationsCount,
  theme,
  onToggleTheme,
  onOpenAuth,
  onOpenCreate,
  children,
}) => {
  const navItems: {
    id: NavSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'create', label: 'Create', icon: PlusSquare },
    {
      id: 'messages',
      label: 'Messages',
      icon: MessageCircle,
      badge: unreadMessagesCount,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotificationsCount,
    },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (id: NavSection) => {
    if (id === 'create') {
      onOpenCreate();
      return;
    }
    onNavigate(id);
  };

  return (
    <div className="min-h-screen bg-[#F5F7FF] dark:bg-[#0A0A0F] text-[#0A0A0F] dark:text-[#F5F7FF] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#14141D] border-r border-black/8 dark:border-white/8 px-4 py-6 z-30">
        <div className="px-3 mb-7">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left focus-visible:outline-2 focus-visible:outline-[#6C2EFF] rounded-xl"
            aria-label="VYBE Home"
          >
            <VybeLogo size="md" showTagline />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] whitespace-nowrap ${
                  isActive
                    ? 'bg-[#6C2EFF]/15 dark:bg-[#6C2EFF]/25 text-[#5B21E6] dark:text-white border border-[#6C2EFF]/25'
                    : 'text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="font-mono-num text-xs font-semibold text-[#FF4FD8]">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-black/8 dark:border-white/8 space-y-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5 transition-colors min-h-[44px]"
          >
            <span className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF9F1C]" />
              ) : (
                <Moon className="w-4 h-4 text-[#6C2EFF]" />
              )}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </span>
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#F5F7FF] dark:bg-[#1A1A24] border border-black/8 dark:border-white/8 hover:border-[#6C2EFF]/40 transition-colors text-left"
            >
              <Avatar src={currentUser.avatarUrl} name={currentUser.displayName} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate text-[#0A0A0F] dark:text-[#F5F7FF]">
                  {currentUser.displayName}
                </p>
                <p className="text-xs truncate text-[#5A5F7A] dark:text-[#9CA1BA]">
                  @{currentUser.username}
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="w-full py-2.5 px-4 rounded-xl vybe-gradient-bg text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity min-h-[44px]"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Compact Header (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 h-13 px-4 bg-white/90 dark:bg-[#0A0A0F]/90 backdrop-blur-md border-b border-black/8 dark:border-white/8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="VYBE Home"
          className="shrink-0"
        >
          <VybeLogo size="sm" />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            aria-label="Notifications"
            className="relative w-11 h-11 rounded-xl flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute top-2 right-2 text-[10px] font-mono-num font-bold text-[#FF4FD8]">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Settings"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[#5A5F7A] dark:text-[#9CA1BA] hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Settings className="w-5 h-5" />
          </button>
          {!currentUser && (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-3 py-1.5 rounded-lg vybe-gradient-bg text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 xl:pl-72 flex flex-col min-w-0">
        {/* Desktop 3-Zone Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-20 h-16 px-8 bg-[#F5F7FF]/85 dark:bg-[#0A0A0F]/85 backdrop-blur-md border-b border-black/8 dark:border-white/8 items-center justify-between gap-8">
          <span className="font-display font-semibold text-base capitalize text-[#0A0A0F] dark:text-[#F5F7FF] whitespace-nowrap shrink-0">
            {activeSection === 'home' ? 'Home Feed' : activeSection}
          </span>

          <nav className="flex items-center gap-6 text-sm font-medium text-[#5A5F7A] dark:text-[#9CA1BA]">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className={`hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF] transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'home' ? 'text-[#0A0A0F] dark:text-[#F5F7FF]' : ''
              }`}
            >
              For You
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className={`hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF] transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'explore' ? 'text-[#0A0A0F] dark:text-[#F5F7FF]' : ''
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className={`hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF] transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'messages' ? 'text-[#0A0A0F] dark:text-[#F5F7FF]' : ''
              }`}
            >
              Messages
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className={`hover:text-[#0A0A0F] dark:hover:text-[#F5F7FF] transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'profile' ? 'text-[#0A0A0F] dark:text-[#F5F7FF]' : ''
              }`}
            >
              Profile
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={currentUser ? onOpenCreate : () => onOpenAuth('register')}
              className="px-4 py-2 rounded-xl vybe-gradient-bg text-white text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              {currentUser ? 'New Vibe' : 'Join VYBE'}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Nav (< lg, <= 64px height to respect 15% sticky budget) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#14141D]/95 backdrop-blur-md border-t border-black/8 dark:border-white/8 grid grid-cols-5 items-center"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'create', label: 'Create', icon: PlusSquare },
            {
              id: 'messages',
              label: 'Messages',
              icon: MessageCircle,
              badge: unreadMessagesCount,
            },
            { id: 'profile', label: 'Profile', icon: User },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors ${
                isActive
                  ? 'text-[#6C2EFF] dark:text-[#00D4FF]'
                  : 'text-[#5A5F7A] dark:text-[#9CA1BA]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">
                {tab.label}
              </span>
              {'badge' in tab && typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="absolute top-1 right-4 text-[10px] font-mono-num font-bold text-[#FF4FD8]">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
