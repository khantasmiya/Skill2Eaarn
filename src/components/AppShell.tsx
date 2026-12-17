import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bookmark,
  Briefcase,
  Compass,
  FolderGit2,
  GraduationCap,
  Home,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Settings as SettingsIcon,
  User as UserIcon,
  X,
} from 'lucide-react';
import { PageId, UserProfile } from '../types/app';
import type { AuthMode } from '../services/authService';
import { MediaFrame } from './MediaFrame';

interface AppShellProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  savedCount: number;
  profile: UserProfile;
  pageTitle: string;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  authUser: User | null;
  authReady: boolean;
  isLoggingOut: boolean;
  authError: string;
  onOpenAuth: (mode: AuthMode) => void;
  onLogout: () => void;
  cloudSyncStatus?: 'local' | 'loading' | 'ready' | 'saving' | 'error';
  cloudSyncError?: string;
  onRetryCloudSync?: () => void;
  children: React.ReactNode;
}

interface NavItemConfig {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
}

export function AppShell({
  currentPage,
  onNavigate,
  savedCount,
  profile,
  pageTitle,
  primaryAction,
  authUser,
  authReady,
  isLoggingOut,
  authError,
  onOpenAuth,
  onLogout,
  cloudSyncStatus = 'local',
  cloudSyncError = '',
  onRetryCloudSync,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItemConfig[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'discover', label: 'Discover Opportunities', icon: Compass },
    { id: 'studio', label: 'Learning Studio', icon: GraduationCap },
    { id: 'portfolio', label: 'Portfolio', icon: FolderGit2 },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
    {
      id: 'saved',
      label: 'Saved Opportunities',
      icon: Bookmark,
      count: savedCount,
    },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const handleSelectPage = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0D0D11] border-r border-zinc-800/80 w-64">
      <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectPage('landing')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-violet-500 rounded-md"
        >
          <span className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center shrink-0">
            <Briefcase className="w-3.5 h-3.5 text-white" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-zinc-100 whitespace-nowrap">
            Skill2Earn 3.0
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPage(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-violet-500 ${
                isActive
                  ? 'bg-violet-600/15 text-violet-300 border border-violet-500/30'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/90 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-violet-400' : 'text-zinc-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    isActive ? 'text-violet-300' : 'text-zinc-500'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-zinc-800/80 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectPage('landing')}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-violet-500"
        >
          <Home className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
          <span>Landing Page</span>
        </button>

        <div className="p-2.5 rounded-lg bg-[#14141A] border border-zinc-800/80 space-y-2">
          {!authReady ? (
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              <span>Checking session...</span>
            </div>
          ) : authUser ? (
            <>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-emerald-400">
                  Signed In (Firebase)
                </div>
                <div className="text-xs text-zinc-300 truncate">
                  {authUser.email}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {cloudSyncStatus === 'loading' && 'Loading cloud workspace...'}
                    {cloudSyncStatus === 'saving' && 'Syncing to cloud...'}
                    {cloudSyncStatus === 'ready' && 'Cloud workspace synced'}
                    {cloudSyncStatus === 'error' && 'Cloud sync error'}
                  </span>
                  {cloudSyncStatus === 'error' && onRetryCloudSync && (
                    <button
                      type="button"
                      onClick={onRetryCloudSync}
                      className="text-rose-300 hover:text-rose-200 underline shrink-0"
                    >
                      Retry
                    </button>
                  )}
                </div>
                {cloudSyncStatus === 'error' && cloudSyncError && (
                  <p className="text-[11px] text-rose-400 leading-snug mt-0.5">
                    {cloudSyncError}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={onLogout}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-white transition-colors disabled:opacity-60"
              >
                {isLoggingOut ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isLoggingOut ? 'Logging out...' : 'Log Out'}</span>
              </button>
            </>
          ) : (
            <>
              <div className="text-[11px] text-zinc-400">
                Demo Mode (Signed Out)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-200 hover:text-white transition-colors"
                >
                  <LogIn className="w-3 h-3" aria-hidden="true" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="px-2 py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white transition-colors"
                >
                  Sign Up
                </button>
              </div>
            </>
          )}
          {authError && (
            <p className="text-[11px] text-rose-400 leading-snug">{authError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleSelectPage('profile')}
          className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-[#14141A] border border-zinc-800/80 hover:border-zinc-700 transition-colors text-left focus-visible:outline-2 focus-visible:outline-violet-500"
        >
          <MediaFrame
            src={profile.avatarUrl}
            alt={profile.name}
            fallbackTitle={profile.name}
            aspectClass="aspect-square"
            className="w-9 h-9 rounded-lg shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-zinc-100 truncate">
              {profile.name}
            </div>
            <div className="text-xs text-zinc-400 truncate">{profile.role}</div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-8 border-b border-zinc-800/80 bg-[#09090B]/95 backdrop-blur-sm sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-zinc-800/80 shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-500 hidden sm:inline whitespace-nowrap">
                Workspace
              </span>
              <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-zinc-100 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-400"
            >
              {primaryAction.label}
            </button>
          )}
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
