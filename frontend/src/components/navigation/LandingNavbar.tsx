import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Logo } from '../common/Logo';

export const LandingNavbar: React.FC = () => {
  const { isAuthenticated, navigate } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#C4B5FD]/10 bg-[#090B1A]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-left focus-visible:rounded-lg whitespace-nowrap shrink-0"
          aria-label="ExamForge AI home"
        >
          <Logo size="md" />
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A5A9C5]"
        >
          <button
            type="button"
            onClick={() => scrollToSection('features')}
            className="relative py-1 hover:text-[#F5F3FF] transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[#C4B5FD] after:transition-all hover:after:w-full"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="relative py-1 hover:text-[#F5F3FF] transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[#C4B5FD] after:transition-all hover:after:w-full"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('formats')}
            className="relative py-1 hover:text-[#F5F3FF] transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[#C4B5FD] after:transition-all hover:after:w-full"
          >
            Formats
          </button>
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login')}
            className="relative py-1 hover:text-[#F5F3FF] transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-[#C4B5FD] after:transition-all hover:after:w-full"
          >
            {isAuthenticated ? 'Dashboard' : 'Login'}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate(isAuthenticated ? '/generate' : '/register')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? 'Open Studio' : 'Get Started'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-lg text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="md:hidden border-t border-[#C4B5FD]/10 bg-[#10152B] px-4 py-4 space-y-2"
          >
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('formats')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5"
            >
              Formats
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate(isAuthenticated ? '/dashboard' : '/login');
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#A5A9C5] hover:text-[#F5F3FF] hover:bg-white/5"
            >
              {isAuthenticated ? 'Dashboard' : 'Login'}
            </button>
            <div className="pt-2 border-t border-[#C4B5FD]/10">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(isAuthenticated ? '/generate' : '/register');
                }}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3]"
              >
                {isAuthenticated ? 'Open Studio' : 'Get Started'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
