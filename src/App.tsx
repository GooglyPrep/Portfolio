import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { PortfolioView } from './components/PortfolioView';
import { DashboardView } from './components/dashboard/DashboardView';
import { DEFAULT_PORTFOLIO, THEME_PRESETS } from './data/defaultPortfolio';
import { ContactMessage, PortfolioData, ThemeKey } from './types/portfolio';
import {
  PRESET_STORAGE_KEY,
  THEME_STORAGE_KEY,
  loadMessages,
  loadPortfolioData,
  saveMessages,
  savePortfolioData,
} from './utils/storage';

export default function App() {
  const [data, setData] = useState<PortfolioData>(() => loadPortfolioData());
  const [messages, setMessages] = useState<ContactMessage[]>(() => loadMessages());
  const [view, setView] = useState<'portfolio' | 'dashboard'>('portfolio');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });
  const [toast, setToast] = useState<string | null>(null);

  const activeTheme: ThemeKey = data.profile.theme || 'editorial';

  // Sync dark mode class, theme preset attribute, and accent attribute
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    try {
      localStorage.setItem(PRESET_STORAGE_KEY, activeTheme);
    } catch {
      // Ignore storage errors
    }
  }, [activeTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', data.profile.accent || 'cobalt');
  }, [data.profile.accent]);

  // Keep page title aligned with customized profile name
  useEffect(() => {
    const name = data.profile.fullName.trim() || 'Portfolio';
    document.title = `${name} — Portfolio`;
  }, [data.profile.fullName]);

  const notify = useCallback((text: string) => {
    setToast(text);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleChangeData = useCallback(
    (next: PortfolioData) => {
      setData(next);
      const res = savePortfolioData(next);
      if (!res.ok && res.error) {
        notify(res.error);
      }
    },
    [notify]
  );

  const handleSelectTheme = useCallback(
    (themeKey: ThemeKey) => {
      const preset = THEME_PRESETS.find((t) => t.key === themeKey);
      const next: PortfolioData = {
        ...data,
        profile: {
          ...data.profile,
          theme: themeKey,
          accent: preset ? preset.defaultAccent : data.profile.accent,
        },
      };
      setData(next);
      savePortfolioData(next);
      notify(`Switched theme to ${preset?.label || themeKey}`);
    },
    [data, notify]
  );

  const handleResetDefaults = useCallback(() => {
    setData(DEFAULT_PORTFOLIO);
    savePortfolioData(DEFAULT_PORTFOLIO);
    notify('Portfolio restored to default template');
  }, [notify]);

  const handleSubmitMessage = useCallback((msg: ContactMessage) => {
    setMessages((prev) => {
      const next = [msg, ...prev];
      saveMessages(next);
      return next;
    });
  }, []);

  const handleToggleMessageRead = useCallback((id: string) => {
    setMessages((prev) => {
      const next = prev.map((m) => (m.id === id ? { ...m, read: !m.read } : m));
      saveMessages(next);
      return next;
    });
  }, []);

  const handleDeleteMessage = useCallback(
    (id: string) => {
      setMessages((prev) => {
        const next = prev.filter((m) => m.id !== id);
        saveMessages(next);
        return next;
      });
      notify('Message deleted');
    },
    [notify]
  );

  const handleClearMessages = useCallback(() => {
    setMessages([]);
    saveMessages([]);
    notify('Inbox cleared');
  }, [notify]);

  const openDashboard = () => {
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openPortfolio = () => {
    setView('portfolio');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div className="min-h-screen theme-canvas text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      {view === 'portfolio' ? (
        <>
          <Header
            brandName={data.profile.fullName || 'Portfolio'}
            isDark={isDark}
            activeTheme={activeTheme}
            onSelectTheme={handleSelectTheme}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onOpenDashboard={openDashboard}
            unreadCount={unreadCount}
          />
          <PortfolioView
            data={data}
            isDark={isDark}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onOpenDashboard={openDashboard}
            onSubmitMessage={handleSubmitMessage}
            onNotify={notify}
          />
        </>
      ) : (
        <DashboardView
          data={data}
          messages={messages}
          isDark={isDark}
          activeTheme={activeTheme}
          onSelectTheme={handleSelectTheme}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onChangeData={handleChangeData}
          onResetDefaults={handleResetDefaults}
          onToggleMessageRead={handleToggleMessageRead}
          onDeleteMessage={handleDeleteMessage}
          onClearMessages={handleClearMessages}
          onBackToSite={openPortfolio}
          onNotify={notify}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 shadow-lg border border-zinc-800 dark:border-zinc-200"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
