import React from 'react';
import { Coins, Menu, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppRoute } from '../../types';

const ROUTE_TITLES: Record<AppRoute, { section: string; page: string }> = {
  '/': { section: 'ExamForge AI', page: 'Home' },
  '/login': { section: 'Account', page: 'Sign In' },
  '/register': { section: 'Account', page: 'Create Account' },
  '/dashboard': { section: 'Workspace', page: 'Dashboard' },
  '/generate': { section: 'Studio', page: 'Generate Questions' },
  '/library': { section: 'Workspace', page: 'My Library' },
  '/practice': { section: 'Assessment', page: 'Practice Session' },
  '/settings': { section: 'Account', page: 'Settings' },
};

interface TopAppHeaderProps {
  onOpenMobileMenu: () => void;
}

export const TopAppHeader: React.FC<TopAppHeaderProps> = ({ onOpenMobileMenu }) => {
  const { route, user, navigate } = useApp();
  const meta = ROUTE_TITLES[route];

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[#C4B5FD]/10 bg-[#090B1A]/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open workspace navigation"
          className="lg:hidden p-2 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0 truncate">
          <span className="hidden sm:inline text-[#A5A9C5]">{meta.section}</span>
          <span className="hidden sm:inline text-[#A5A9C5]/50" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-[#F5F3FF] truncate">{meta.page}</span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#151B35] border border-[#C4B5FD]/14 hover:border-[#8B5CF6]/40 text-xs font-medium text-[#F5F3FF] transition-colors whitespace-nowrap shrink-0"
          title="Available study credits"
        >
          <Coins className="w-3.5 h-3.5 text-[#C4B5FD]" />
          <span className="tabular-nums font-mono">{user?.credits ?? 0}</span>
          <span className="text-[#A5A9C5] hidden sm:inline">Credits</span>
        </button>

        {route !== '/generate' && (
          <button
            type="button"
            onClick={() => navigate('/generate')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Bank</span>
          </button>
        )}
      </div>
    </header>
  );
};
