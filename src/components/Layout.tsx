import React, { useState } from 'react';
import {
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarDays,
  Compass,
  FileCheck2,
  Home,
  Layers,
  Menu,
  PlayCircle,
  Sparkles,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/pyq';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface LayoutProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  bookmarkCount: number;
  activeTestCount: number;
  totalQuestions: number;
  completedCount: number;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeSection,
  onNavigate,
  bookmarkCount,
  activeTestCount,
  totalQuestions,
  completedCount,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Home / Dashboard', shortLabel: 'Home', icon: Home },
    { id: 'year-wise', label: 'Year-wise PYQs', shortLabel: 'Years', icon: CalendarDays },
    {
      id: 'engineering-mathematics',
      label: 'Engineering Mathematics',
      shortLabel: 'Engg Math',
      icon: Compass,
    },
    {
      id: 'discrete-mathematics',
      label: 'Discrete Mathematics',
      shortLabel: 'Discrete',
      icon: Layers,
    },
    {
      id: 'general-aptitude',
      label: 'General Aptitude',
      shortLabel: 'Aptitude',
      icon: BookOpen,
    },
    {
      id: 'mock-tests',
      label: 'Mock Tests',
      shortLabel: 'Tests',
      icon: FileCheck2,
      badge: activeTestCount > 0 ? activeTestCount : undefined,
    },
    {
      id: 'analytics',
      label: 'Performance / Analytics',
      shortLabel: 'Analytics',
      icon: BarChart3,
    },
    {
      id: 'bookmarks',
      label: 'Bookmarked Questions',
      shortLabel: 'Saved',
      icon: Bookmark,
      badge: bookmarkCount > 0 ? bookmarkCount : undefined,
    },
  ];

  const mobilePrimaryTabs: NavItem[] = [
    navItems[0], // Home
    navItems[1], // Years
    navItems[5], // Mock Tests
    navItems[6], // Analytics
  ];

  const completionPct =
    totalQuestions > 0 ? Math.round((completedCount / totalQuestions) * 100) : 0;

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFF9FA] text-[#3B2430] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-pink-100 bg-gradient-to-b from-[#FFF1F6] via-[#FFF8FA] to-white px-4 py-6">
        <div className="flex items-center gap-3 px-2 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-400 text-white flex items-center justify-center shadow-md shadow-pink-200/70">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-tight text-[#3B2430] leading-tight">
              Rosette GATE
            </div>
            <div className="text-[11px] font-medium text-pink-600 tracking-wide uppercase">
              CSE 2027 · Math & Apti
            </div>
          </div>
        </div>

        {/* Mini Overall Progress Card */}
        <div className="mb-5 rounded-2xl bg-white/90 border border-pink-100 p-3.5 shadow-sm shadow-pink-100/40">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-[#7A5B6B]">Overall PYQ Progress</span>
            <span className="font-mono-num font-semibold text-pink-600">{completionPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-pink-100/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-500 transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-[#7A5B6B] font-mono-num">
            {completedCount} / {totalQuestions} solved (2000–2026)
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-pink-500 to-rose-400 text-white shadow-md shadow-pink-200/80'
                    : 'text-[#5D3D4E] hover:bg-pink-50 hover:text-pink-700'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-pink-500'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-mono-num rounded-full font-semibold ${
                      active
                        ? 'bg-white/25 text-white'
                        : 'bg-pink-100 text-pink-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-pink-100/80 px-2 text-[11px] text-[#8E6D7E] space-y-1">
          <div className="font-medium text-[#5D3D4E]">Verified PracticePaper PYQs</div>
          <div>2000–2026 · EM, DM & GA only</div>
        </div>
      </aside>

      {/* Mobile / Tablet Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-pink-100 px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-rose-400 text-white flex items-center justify-center shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="font-display text-lg font-bold leading-none text-[#3B2430]">
              Rosette GATE
            </div>
            <div className="text-[10px] font-medium text-pink-600 uppercase tracking-wider">
              Math & Aptitude PYQs
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {activeTestCount > 0 && (
            <button
              type="button"
              onClick={() => handleNav('mock-tests')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-pink-50 border border-pink-200 text-pink-700 text-xs font-medium"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Resume ({activeTestCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-xl bg-pink-50 text-pink-700 hover:bg-pink-100 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer for All 8 Nav Sections */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#3B2430]/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative ml-auto w-72 max-w-[85vw] h-full bg-gradient-to-b from-[#FFF1F6] to-white border-l border-pink-100 p-5 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div className="font-display text-xl font-bold text-[#3B2430]">Navigate</div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg bg-pink-50 text-pink-700"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5 flex-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${
                      active
                        ? 'bg-gradient-to-r from-pink-500 to-rose-400 text-white shadow-sm'
                        : 'text-[#5D3D4E] hover:bg-pink-50'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-pink-500'}`} />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-2 py-0.5 text-xs rounded-full font-mono-num ${
                          active ? 'bg-white/25 text-white' : 'bg-pink-100 text-pink-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-pink-100 px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(244,114,182,0.08)]"
        aria-label="Mobile Navigation"
      >
        {mobilePrimaryTabs.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                active ? 'text-pink-600' : 'text-[#7A5B6B]'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-pink-600' : 'text-[#8E6D7E]'}`} />
              <span>{item.shortLabel}</span>
              {item.badge !== undefined && (
                <span className="absolute top-0.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-pink-500 text-white text-[10px] font-mono-num flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium ${
            ['engineering-mathematics', 'discrete-mathematics', 'general-aptitude', 'bookmarks'].includes(
              activeSection
            )
              ? 'text-pink-600'
              : 'text-[#7A5B6B]'
          }`}
        >
          <Layers className="w-5 h-5" />
          <span>Subjects</span>
        </button>
      </nav>
    </div>
  );
};
