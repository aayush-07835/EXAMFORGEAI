import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import type { AppRoute } from '../../types';
import { Logo } from '../common/Logo';

interface NavItem {
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { route: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: '/generate', label: 'Generate Questions', icon: FilePlus2 },
  { route: '/library', label: 'My Library', icon: BookOpen },
  { route: '/practice', label: 'Practice', icon: ClipboardCheck },
  { route: '/settings', label: 'Settings', icon: Settings },
];

interface AppSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { route, user, navigate, logout } = useApp();
  const { showToast } = useToast();

  const handleNav = (target: AppRoute) => {
    navigate(target);
    onCloseMobile();
  };

  const handleLogout = async () => {
    await logout();
    onCloseMobile();
    showToast({
      variant: 'info',
      title: 'Signed out',
      description: 'Your demo session has been closed safely.',
    });
  };

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'EF';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#10152B] border-r border-[#C4B5FD]/12">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#C4B5FD]/10">
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="text-left focus-visible:rounded-lg"
          aria-label="Return to ExamForge AI landing page"
        >
          <Logo size="sm" />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation items with animated active indicator */}
      <nav aria-label="Workspace" className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'text-[#F5F3FF]'
                  : 'text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/[0.03]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebarActiveIndicator"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#6D28D9]/35 to-[#2546D3]/25 border border-[#8B5CF6]/35"
                />
              )}
              <Icon
                className={`relative z-10 w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#C4B5FD]' : 'text-[#A5A9C5]'
                }`}
              />
              <span className="relative z-10 truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile & Logout */}
      <div className="p-4 border-t border-[#C4B5FD]/10 space-y-3">
        <button
          type="button"
          onClick={() => handleNav('/settings')}
          className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#151B35]/80 border border-[#C4B5FD]/10 hover:border-[#8B5CF6]/30 transition-colors text-left"
        >
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#6D28D9] to-[#2546D3] flex items-center justify-center text-xs font-bold text-white shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#F5F3FF] truncate">
              {user?.fullName || 'Student User'}
            </p>
            <p className="text-xs text-[#A5A9C5] truncate">{user?.email || 'Demo Session'}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#A5A9C5] hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-400/20 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile overlay drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-[#050712]/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[268px] h-full"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
