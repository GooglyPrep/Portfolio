import { useEffect, useRef, useState } from 'react';
import { Check, Menu, Moon, Palette, Sun, X } from 'lucide-react';
import { THEME_PRESETS } from '../data/defaultPortfolio';
import { ThemeKey } from '../types/portfolio';

interface HeaderProps {
  brandName: string;
  isDark: boolean;
  activeTheme: ThemeKey;
  onSelectTheme: (theme: ThemeKey) => void;
  onToggleTheme: () => void;
  onOpenDashboard: () => void;
  unreadCount: number;
}

const NAV_ITEMS = [
  { href: '#projects', label: 'Programs' },
  { href: '#skills', label: 'Skills' },
  { href: '#praise', label: 'References' },
  { href: '#resume', label: 'Resume' },
  { href: '#contact', label: 'Contact' },
];

export function Header({
  brandName,
  isDark,
  activeTheme,
  onSelectTheme,
  onToggleTheme,
  onOpenDashboard,
  unreadCount,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!themeOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThemeOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [themeOpen]);

  return (
    <header className="sticky top-0 z-40 h-16 theme-header backdrop-blur-md border-b theme-border">
      <div className="max-w-6xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-500 rounded"
        >
          {brandName}
        </a>

        {/* Zone 2: 5 single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0 border-b border-transparent hover:border-zinc-900 dark:hover:border-zinc-100 pb-0.5"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Theme controls + Primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Palette Theme Switcher Popover */}
          <div ref={pickerRef} className="relative">
            <button
              type="button"
              onClick={() => setThemeOpen((prev) => !prev)}
              aria-expanded={themeOpen}
              aria-haspopup="menu"
              aria-label="Choose portfolio theme"
              title="Switch theme"
              className="h-10 w-10 inline-flex items-center justify-center rounded-lg border theme-border text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 cursor-pointer shrink-0"
            >
              <Palette className="w-4 h-4" />
            </button>

            {themeOpen && (
              <div
                role="menu"
                aria-label="Portfolio themes"
                className="absolute right-0 mt-2 w-72 p-3 rounded-xl theme-surface border theme-border shadow-xl z-50 space-y-2.5"
              >
                <div className="flex items-center justify-between px-1 pb-2 border-b theme-border">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Portfolio Theme
                  </span>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
                  >
                    {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{isDark ? 'Light' : 'Dark'}</span>
                  </button>
                </div>

                <div className="space-y-1">
                  {THEME_PRESETS.map((preset) => {
                    const selected = activeTheme === preset.key;
                    const swatches = isDark ? preset.darkSwatches : preset.lightSwatches;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          onSelectTheme(preset.key);
                          setThemeOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-black/6 dark:bg-white/10 text-zinc-950 dark:text-zinc-50'
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/4 dark:hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex items-center -space-x-1 shrink-0">
                            <span
                              className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20"
                              style={{ backgroundColor: swatches.canvas }}
                            />
                            <span
                              className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20"
                              style={{ backgroundColor: swatches.accent }}
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate leading-tight">
                              {preset.label}
                            </p>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                              {preset.typography}
                            </p>
                          </div>
                        </div>
                        {selected && <Check className="w-3.5 h-3.5 accent-text shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border theme-border text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="h-10 px-4 rounded-lg text-sm font-medium accent-bg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 cursor-pointer"
          >
            {unreadCount > 0 ? `Dashboard (${unreadCount})` : 'Dashboard'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden h-10 w-10 inline-flex items-center justify-center rounded-lg border theme-border text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors duration-150 cursor-pointer shrink-0"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden theme-canvas border-b theme-border px-5 py-4"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-2.5 px-2 text-base font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
