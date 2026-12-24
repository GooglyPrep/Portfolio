import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { PortfolioView } from './components/PortfolioView';
import { AdminAuthScreen } from './components/admin/AdminAuthScreen';
import { DashboardView } from './components/dashboard/DashboardView';
import { DEFAULT_PORTFOLIO, THEME_PRESETS } from './data/defaultPortfolio';
import { ContactMessage, PortfolioData, ThemeKey } from './types/portfolio';
import {
  AdminStatus,
  ApiError,
  changeAdminPassword,
  clearMessagesOnServer,
  deleteMessageOnServer,
  fetchAdminMessages,
  fetchAdminStatus,
  fetchPublicPortfolio,
  logoutAdmin,
  resetPortfolioOnServer,
  savePortfolioToServer,
  submitPublicMessage,
  updateMessageReadOnServer,
} from './utils/api';
import { PRESET_STORAGE_KEY, THEME_STORAGE_KEY, mergePortfolioData } from './utils/storage';

type RoutePath = 'portfolio' | 'admin';

function readRoute(): RoutePath {
  if (typeof window === 'undefined') return 'portfolio';
  return window.location.pathname.replace(/\/+$/, '') === '/admin' ? 'admin' : 'portfolio';
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(() => readRoute());
  const [data, setData] = useState<PortfolioData>(DEFAULT_PORTFOLIO);
  const [visitorTheme, setVisitorTheme] = useState<ThemeKey | null>(() => {
    try {
      const saved = localStorage.getItem(PRESET_STORAGE_KEY);
      return THEME_PRESETS.some((t) => t.key === saved) ? (saved as ThemeKey) : null;
    } catch {
      return null;
    }
  });
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });
  const [toast, setToast] = useState<string | null>(null);

  // Admin auth state held strictly in JS/React memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>({
    configured: true,
    envManaged: false,
    authenticated: false,
  });
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');

  const saveTimerRef = useRef<number | null>(null);

  const activeTheme: ThemeKey =
    route === 'admin'
      ? data.profile.theme || 'editorial'
      : visitorTheme || data.profile.theme || 'editorial';

  const activeAccent =
    route === 'admin'
      ? data.profile.accent || 'cobalt'
      : visitorTheme
      ? THEME_PRESETS.find((t) => t.key === visitorTheme)?.defaultAccent || data.profile.accent || 'cobalt'
      : data.profile.accent || 'cobalt';

  // Sync browser history back/forward navigation
  useEffect(() => {
    const onPopState = () => setRoute(readRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: RoutePath) => {
    const targetPath = nextRoute === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Load published public portfolio from server on boot
  useEffect(() => {
    let active = true;
    fetchPublicPortfolio()
      .then((res) => {
        if (!active) return;
        if (res.data) {
          setData(mergePortfolioData(res.data));
        }
      })
      .catch(() => {
        // Keep starter portfolio seamlessly if backend is still starting
      });
    return () => {
      active = false;
    };
  }, []);

  // Refresh admin auth status whenever entering /admin
  useEffect(() => {
    if (route !== 'admin') return;
    let active = true;
    setCheckingAuth(true);
    fetchAdminStatus(adminToken)
      .then((status) => {
        if (!active) return;
        setAdminStatus(status);
        if (!status.authenticated && adminToken) {
          setAdminToken(null);
          setMessages([]);
        }
      })
      .catch(() => {
        // Ignore transient status failure
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [route, adminToken]);

  // Load private inbox only after admin authentication
  useEffect(() => {
    if (route !== 'admin' || !adminToken) return;
    let active = true;
    fetchAdminMessages(adminToken)
      .then((res) => {
        if (!active) return;
        setMessages(Array.isArray(res.messages) ? res.messages : []);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          setAdminToken(null);
          setMessages([]);
        }
      });
    return () => {
      active = false;
    };
  }, [route, adminToken]);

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
  }, [activeTheme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', activeAccent);
  }, [activeAccent]);

  // Keep page title aligned with route and profile name
  useEffect(() => {
    const name = data.profile.fullName.trim() || 'Portfolio';
    document.title = route === 'admin' ? `Admin — ${name}` : `${name} — Portfolio`;
  }, [data.profile.fullName, route]);

  const notify = useCallback((text: string) => {
    setToast(text);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleUnauthorized = useCallback(() => {
    setAdminToken(null);
    setMessages([]);
    setAdminStatus((prev) => ({ ...prev, authenticated: false }));
    notify('Your admin session expired. Please sign in again.');
  }, [notify]);

  const persistPortfolio = useCallback(
    async (next: PortfolioData) => {
      if (!adminToken) return;
      setSaveStatus('saving');
      try {
        await savePortfolioToServer(adminToken, next);
        setSaveStatus('saved');
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized();
          return;
        }
        setSaveStatus('error');
        notify(err instanceof Error ? err.message : 'Failed to save portfolio changes.');
      }
    },
    [adminToken, handleUnauthorized, notify]
  );

  // Clean up any pending debounced save on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const handleChangeData = useCallback(
    (next: PortfolioData) => {
      setData(next);
      if (!adminToken) return;
      setSaveStatus('saving');
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void persistPortfolio(next);
      }, 450);
    },
    [adminToken, persistPortfolio]
  );

  // Public visitors preview themes locally without modifying the published portfolio
  const handleSelectVisitorTheme = useCallback(
    (themeKey: ThemeKey) => {
      setVisitorTheme(themeKey);
      try {
        localStorage.setItem(PRESET_STORAGE_KEY, themeKey);
      } catch {
        // Ignore storage errors
      }
      const preset = THEME_PRESETS.find((t) => t.key === themeKey);
      notify(`Previewing ${preset?.label || themeKey} theme`);
    },
    [notify]
  );

  // Admin theme selection publishes globally to the server
  const handleSelectAdminTheme = useCallback(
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
      setVisitorTheme(null);
      try {
        localStorage.setItem(PRESET_STORAGE_KEY, themeKey);
      } catch {
        // Ignore storage errors
      }
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      void persistPortfolio(next);
      notify(`Published theme: ${preset?.label || themeKey}`);
    },
    [data, notify, persistPortfolio]
  );

  const handleResetDefaults = useCallback(async () => {
    if (!adminToken) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSaveStatus('saving');
    try {
      await resetPortfolioOnServer(adminToken);
      setData(DEFAULT_PORTFOLIO);
      setSaveStatus('saved');
      notify('Portfolio restored to default template');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized();
        return;
      }
      setSaveStatus('error');
      notify('Could not reset portfolio');
    }
  }, [adminToken, handleUnauthorized, notify]);

  const handleSubmitMessage = useCallback(
    async (input: { name: string; email: string; subject: string; message: string }) => {
      await submitPublicMessage(input);
    },
    []
  );

  const handleToggleMessageRead = useCallback(
    async (id: string) => {
      if (!adminToken) return;
      const target = messages.find((m) => m.id === id);
      if (!target) return;
      const nextRead = !target.read;
      try {
        await updateMessageReadOnServer(adminToken, id, nextRead);
        setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: nextRead } : m)));
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) handleUnauthorized();
        else notify('Could not update message status');
      }
    },
    [adminToken, handleUnauthorized, messages, notify]
  );

  const handleDeleteMessage = useCallback(
    async (id: string) => {
      if (!adminToken) return;
      try {
        await deleteMessageOnServer(adminToken, id);
        setMessages((prev) => prev.filter((m) => m.id !== id));
        notify('Message deleted');
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) handleUnauthorized();
        else notify('Could not delete message');
      }
    },
    [adminToken, handleUnauthorized, notify]
  );

  const handleClearMessages = useCallback(async () => {
    if (!adminToken) return;
    try {
      await clearMessagesOnServer(adminToken);
      setMessages([]);
      notify('Inbox cleared');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleUnauthorized();
      else notify('Could not clear inbox');
    }
  }, [adminToken, handleUnauthorized, notify]);

  const handleAuthenticated = useCallback(
    (token: string, envManaged: boolean) => {
      setAdminToken(token);
      setAdminStatus({ configured: true, envManaged, authenticated: true });
      notify('Signed in to Admin Console');
    },
    [notify]
  );

  const handleSignOut = useCallback(async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const token = adminToken;
    setAdminToken(null);
    setMessages([]);
    setAdminStatus((prev) => ({ ...prev, authenticated: false }));
    await logoutAdmin(token);
    notify('Signed out of Admin Console');
  }, [adminToken, notify]);

  const handleChangePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!adminToken) throw new Error('Please sign in again.');
      await changeAdminPassword(adminToken, currentPassword, newPassword);
    },
    [adminToken]
  );

  return (
    <div className="min-h-screen theme-canvas text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      {route === 'admin' ? (
        adminToken && adminStatus.authenticated ? (
          <DashboardView
            data={data}
            messages={messages}
            isDark={isDark}
            activeTheme={activeTheme}
            saveStatus={saveStatus}
            envManaged={adminStatus.envManaged}
            onSelectTheme={handleSelectAdminTheme}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onChangeData={handleChangeData}
            onResetDefaults={handleResetDefaults}
            onToggleMessageRead={handleToggleMessageRead}
            onDeleteMessage={handleDeleteMessage}
            onClearMessages={handleClearMessages}
            onChangePassword={handleChangePassword}
            onSignOut={handleSignOut}
            onBackToSite={() => navigate('portfolio')}
            onNotify={notify}
          />
        ) : (
          <AdminAuthScreen
            brandName={data.profile.fullName || 'Portfolio'}
            status={adminStatus}
            loading={checkingAuth}
            onAuthenticated={handleAuthenticated}
            onBackToSite={() => navigate('portfolio')}
          />
        )
      ) : (
        <>
          <Header
            brandName={data.profile.fullName || 'Portfolio'}
            isDark={isDark}
            activeTheme={activeTheme}
            onSelectTheme={handleSelectVisitorTheme}
            onToggleTheme={() => setIsDark((prev) => !prev)}
          />
          <PortfolioView
            data={data}
            isDark={isDark}
            onToggleTheme={() => setIsDark((prev) => !prev)}
            onOpenAdmin={() => navigate('admin')}
            onSubmitMessage={handleSubmitMessage}
            onNotify={notify}
          />
        </>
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
