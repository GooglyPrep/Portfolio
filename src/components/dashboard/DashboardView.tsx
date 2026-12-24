import { FormEvent, ChangeEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Check,
  Download,
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Link2,
  LogOut,
  MessageSquareQuote,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Upload,
  User,
  Wrench,
} from 'lucide-react';
import { ACCENT_PRESETS, BUILT_IN_PORTRAIT, THEME_PRESETS } from '../../data/defaultPortfolio';
import { ContactMessage, PortfolioData, ThemeKey } from '../../types/portfolio';
import { downloadResumePdf } from '../../utils/resumePdf';
import { compressImageFile, exportPortfolioJson } from '../../utils/storage';
import { ResilientImage } from '../ResilientImage';
import {
  AppreciationsEditor,
  InboxPanel,
  ProjectsEditor,
  ResumeEditor,
  SkillsEditor,
  SocialsEditor,
  TestimonialsEditor,
} from './DashboardEditors';
import { PhotosManager } from './PhotosManager';

type TabKey =
  | 'overview'
  | 'profile'
  | 'photos'
  | 'projects'
  | 'skills'
  | 'testimonials'
  | 'appreciations'
  | 'resume'
  | 'socials'
  | 'inbox';

interface DashboardViewProps {
  data: PortfolioData;
  messages: ContactMessage[];
  isDark: boolean;
  activeTheme: ThemeKey;
  saveStatus: 'saved' | 'saving' | 'error';
  envManaged: boolean;
  onSelectTheme: (theme: ThemeKey) => void;
  onToggleTheme: () => void;
  onChangeData: (next: PortfolioData) => void;
  onResetDefaults: () => void;
  onToggleMessageRead: (id: string) => void;
  onDeleteMessage: (id: string) => void;
  onClearMessages: () => void;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onSignOut: () => void;
  onBackToSite: () => void;
  onNotify: (msg: string) => void;
}

const inputClass =
  'w-full h-10 px-3 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200';

const textareaClass =
  'w-full p-3 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200 resize-y';

const labelClass = 'block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1';

export function DashboardView({
  data,
  messages,
  isDark,
  activeTheme,
  saveStatus,
  envManaged,
  onSelectTheme,
  onToggleTheme,
  onChangeData,
  onResetDefaults,
  onToggleMessageRead,
  onDeleteMessage,
  onClearMessages,
  onChangePassword,
  onSignOut,
  onBackToSite,
  onNotify,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [confirmReset, setConfirmReset] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const unreadCount = messages.filter((m) => !m.read).length;

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (newPw.length < 8) {
      setPwMessage({ kind: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    setPwSubmitting(true);
    try {
      await onChangePassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setPwMessage({ kind: 'ok', text: 'Admin password updated successfully.' });
    } catch (err) {
      setPwMessage({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not update password.',
      });
    } finally {
      setPwSubmitting(false);
    }
  };

  const navItems: { key: TabKey; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { key: 'overview', label: 'Overview & Theme', icon: LayoutDashboard },
    { key: 'profile', label: 'Profile & Hero', icon: User },
    { key: 'photos', label: 'Photos & Media', icon: ImageIcon, count: data.gallery.length },
    { key: 'projects', label: 'Programs', icon: Briefcase, count: data.projects.length },
    { key: 'skills', label: 'Skills', icon: Wrench, count: data.skillGroups.length },
    { key: 'testimonials', label: 'References', icon: MessageSquareQuote, count: data.testimonials.length },
    { key: 'appreciations', label: 'Appreciations', icon: Award, count: data.appreciations.length },
    { key: 'resume', label: 'Resume & PDF', icon: FileText },
    { key: 'socials', label: 'Social Links', icon: Link2, count: data.socials.length },
    { key: 'inbox', label: 'Inbox', icon: Inbox, count: unreadCount > 0 ? unreadCount : undefined },
  ];

  const activeNav = navItems.find((n) => n.key === activeTab)!;

  const handleImportJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortfolioData;
        if (!parsed.profile || !Array.isArray(parsed.projects)) {
          onNotify('Invalid portfolio backup file');
          return;
        }
        onChangeData(parsed);
        onNotify('Portfolio backup imported successfully');
      } catch {
        onNotify('Could not parse JSON backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePortraitUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 900, 0.84);
      onChangeData({ ...data, profile: { ...data.profile, portraitUrl: dataUrl } });
      onNotify('Portrait image updated');
    } catch {
      onNotify('Could not process that image file');
    }
    e.target.value = '';
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row theme-canvas text-zinc-900 dark:text-zinc-100">
      {/* Sidebar */}
      <aside className="lg:w-64 lg:shrink-0 theme-band border-b lg:border-b-0 lg:border-r theme-border flex flex-col">
        <div className="h-16 px-5 border-b theme-border flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>View Live Site</span>
          </button>
        </div>

        <nav
          aria-label="Dashboard sections"
          className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible gap-1 p-3 lg:flex-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-950 dark:hover:text-zinc-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      active
                        ? 'text-zinc-300 dark:text-zinc-600'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block p-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
          <p>
            Signed in as Admin. All changes publish directly to the shared portfolio for students and recruiters.
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-lg text-xs font-medium border theme-border text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-5 sm:px-8 bg-white/90 dark:bg-[#0E0E11]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-3">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Admin Console
              <span aria-hidden="true"> / </span>
              <span className="text-zinc-950 dark:text-zinc-50 font-semibold">
                {activeNav.label}
              </span>
            </p>
            <span className="hidden sm:inline text-xs font-mono text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
              · {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'error' ? 'Save failed' : 'Published'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                downloadResumePdf(data);
                onNotify('Downloading resume PDF');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Projects', value: data.projects.length, action: () => setActiveTab('projects') },
                  { label: 'Skill Categories', value: data.skillGroups.length, action: () => setActiveTab('skills') },
                  { label: 'Testimonials', value: data.testimonials.length, action: () => setActiveTab('testimonials') },
                  { label: 'Inbox Messages', value: messages.length, action: () => setActiveTab('inbox') },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={stat.action}
                    className="p-5 rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {stat.label}
                    </p>
                    <p className="mt-2 font-display text-3xl font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                      {stat.value}
                    </p>
                  </button>
                ))}
              </div>

              {/* Appearance & Theme Customization */}
              <div className="p-6 rounded-xl theme-surface border theme-border space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                      Portfolio Themes
                    </h2>
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                      Switch the entire visual atmosphere—surface tones, borders, typography pairing, and highlight color—across light and dark modes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium border theme-border text-zinc-800 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                  >
                    {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    <span>{isDark ? 'Switch to Light' : 'Switch to Dark'}</span>
                  </button>
                </div>

                {/* Visual Theme Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {THEME_PRESETS.map((preset) => {
                    const selected = activeTheme === preset.key;
                    const swatches = isDark ? preset.darkSwatches : preset.lightSwatches;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => onSelectTheme(preset.key)}
                        className={`group p-4 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'accent-border ring-1 ring-inset ring-current accent-text bg-black/[0.02] dark:bg-white/[0.04]'
                            : 'theme-border hover:border-zinc-400 dark:hover:border-zinc-600'
                        }`}
                      >
                        {/* Mini palette preview bar */}
                        <div className="h-14 rounded-lg overflow-hidden border border-black/10 dark:border-white/10 flex mb-3">
                          <div className="flex-1" style={{ backgroundColor: swatches.canvas }} />
                          <div className="w-1/4" style={{ backgroundColor: swatches.band }} />
                          <div className="w-1/6" style={{ backgroundColor: swatches.surface }} />
                          <div className="w-1/6" style={{ backgroundColor: swatches.accent }} />
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                              {preset.label}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                              {preset.typography}
                            </p>
                          </div>
                          {selected && (
                            <span className="w-5 h-5 rounded-full accent-bg inline-flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                          {preset.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Accent Color Override */}
                <div className="pt-5 border-t theme-border space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Fine-tune Accent Color
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Mix any highlight color with your chosen theme above.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ACCENT_PRESETS.map((preset) => {
                      const selected = data.profile.accent === preset.key;
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => {
                            onChangeData({
                              ...data,
                              profile: { ...data.profile, accent: preset.key },
                            });
                            onNotify(`Accent color set to ${preset.label}`);
                          }}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            selected
                              ? 'border-zinc-900 dark:border-zinc-100 bg-black/6 dark:bg-white/10 text-zinc-950 dark:text-zinc-50'
                              : 'theme-border text-zinc-700 dark:text-zinc-300 hover:bg-black/4 dark:hover:bg-white/5'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/15"
                            style={{ backgroundColor: preset.swatch }}
                          />
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t theme-border flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onBackToSite}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium accent-bg transition-colors cursor-pointer"
                  >
                    <span>Preview Live Portfolio</span>
                  </button>
                </div>
              </div>

              {/* Backup & Restore */}
              <div className="p-6 rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                    Backup & Portability
                  </h2>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Export all your portfolio content as a JSON file, restore from a backup, or reset to the starter template.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      exportPortfolioJson(data);
                      onNotify('Exported portfolio JSON backup');
                    }}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export JSON Backup</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Import JSON Backup</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={handleImportJson}
                  />

                  {confirmReset ? (
                    <div className="inline-flex items-center gap-2 pl-2">
                      <span className="text-xs text-zinc-600 dark:text-zinc-400">
                        Reset all content?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetDefaults();
                          setConfirmReset(false);
                        }}
                        className="h-9 px-3 rounded-lg text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
                      >
                        Yes, reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="h-9 px-3 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset to Defaults</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Admin Access & Password */}
              <div className="p-6 rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg accent-soft flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4 accent-text" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                      Admin Security
                    </h2>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {envManaged
                        ? 'Admin login is currently enforced by the ADMIN_PASSCODE secret on the server. Update it in Settings → Secrets to change it.'
                        : 'Only visitors who sign in at /admin can edit your portfolio or view messages. Your password is stored as a salted hash on the server.'}
                    </p>
                  </div>
                </div>

                {!envManaged && (
                  <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <div>
                      <label className={labelClass}>Current Password</label>
                      <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={currentPw}
                        onChange={(e) => setCurrentPw(e.target.value)}
                        placeholder="Current password"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>New Password (min 8 chars)</label>
                      <input
                        type="password"
                        autoComplete="new-password"
                        required
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="New password"
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={pwSubmitting}
                      className="h-10 px-4 rounded-lg text-sm font-medium accent-bg disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {pwSubmitting ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                )}

                {pwMessage && (
                  <p
                    role={pwMessage.kind === 'error' ? 'alert' : 'status'}
                    className={`text-sm font-medium ${
                      pwMessage.kind === 'error'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {pwMessage.text}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* PROFILE & HERO */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="p-6 rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 space-y-5">
                <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  Identity & Hero Content
                </h2>

                <div className="flex flex-col sm:flex-row gap-5 items-start pb-5 border-b border-zinc-200 dark:border-zinc-800">
                  <div className="w-24 h-32 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0">
                    <ResilientImage
                      src={data.profile.portraitUrl}
                      alt="Portrait preview"
                      fallbackTitle={data.profile.fullName.slice(0, 2)}
                      containerClassName="w-full h-full"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="space-y-2.5 flex-1 w-full">
                    <label className={labelClass}>Hero Portrait</label>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handlePortraitUpload}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeData({
                            ...data,
                            profile: { ...data.profile, portraitUrl: BUILT_IN_PORTRAIT },
                          })
                        }
                        className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:underline cursor-pointer"
                      >
                        Use default portrait
                      </button>
                    </div>
                    <input
                      type="text"
                      value={data.profile.portraitUrl.startsWith('data:') ? '' : data.profile.portraitUrl}
                      onChange={(e) =>
                        onChangeData({
                          ...data,
                          profile: { ...data.profile, portraitUrl: e.target.value },
                        })
                      }
                      placeholder={
                        data.profile.portraitUrl.startsWith('data:')
                          ? 'Using uploaded portrait (paste URL to replace)'
                          : 'Paste an image URL'
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Full Name</label>
                    <input
                      type="text"
                      value={data.profile.fullName}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, fullName: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Role / Title</label>
                    <input
                      type="text"
                      value={data.profile.role}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, role: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Hero Headline</label>
                    <input
                      type="text"
                      value={data.profile.headline}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, headline: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Hero Lead Copy</label>
                    <textarea
                      rows={3}
                      value={data.profile.lead}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, lead: e.target.value } })
                      }
                      className={textareaClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>About Bio</label>
                    <textarea
                      rows={4}
                      value={data.profile.about}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, about: e.target.value } })
                      }
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Location</label>
                    <input
                      type="text"
                      value={data.profile.location}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, location: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Availability Status Line</label>
                    <input
                      type="text"
                      value={data.profile.availability}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, availability: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Contact Email</label>
                    <input
                      type="email"
                      value={data.profile.email}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, email: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Phone (shown on PDF Resume)</label>
                    <input
                      type="text"
                      value={data.profile.phone}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, phone: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Footer Note</label>
                    <input
                      type="text"
                      value={data.profile.footerNote}
                      onChange={(e) =>
                        onChangeData({ ...data, profile: { ...data.profile, footerNote: e.target.value } })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Hero Key Metrics */}
              <div className="p-6 rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 space-y-4">
                <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                  Key Highlights Row
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {data.profile.metrics.map((metric, idx) => (
                    <div
                      key={metric.id}
                      className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 space-y-2.5"
                    >
                      <div>
                        <label className={labelClass}>Value</label>
                        <input
                          type="text"
                          value={metric.value}
                          onChange={(e) => {
                            const next = [...data.profile.metrics];
                            next[idx] = { ...metric, value: e.target.value };
                            onChangeData({ ...data, profile: { ...data.profile, metrics: next } });
                          }}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Label</label>
                        <input
                          type="text"
                          value={metric.label}
                          onChange={(e) => {
                            const next = [...data.profile.metrics];
                            next[idx] = { ...metric, label: e.target.value };
                            onChangeData({ ...data, profile: { ...data.profile, metrics: next } });
                          }}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Context</label>
                        <input
                          type="text"
                          value={metric.context}
                          onChange={(e) => {
                            const next = [...data.profile.metrics];
                            next[idx] = { ...metric, context: e.target.value };
                            onChangeData({ ...data, profile: { ...data.profile, metrics: next } });
                          }}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'photos' && (
            <PhotosManager
              data={data}
              onChangeData={onChangeData}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsEditor
              projects={data.projects}
              onChange={(projects) => onChangeData({ ...data, projects })}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'skills' && (
            <SkillsEditor
              skillGroups={data.skillGroups}
              onChange={(skillGroups) => onChangeData({ ...data, skillGroups })}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'testimonials' && (
            <TestimonialsEditor
              testimonials={data.testimonials}
              onChange={(testimonials) => onChangeData({ ...data, testimonials })}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'appreciations' && (
            <AppreciationsEditor
              appreciations={data.appreciations}
              onChange={(appreciations) => onChangeData({ ...data, appreciations })}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'resume' && (
            <ResumeEditor
              data={data}
              onChangeResume={(resume) => onChangeData({ ...data, resume })}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'socials' && (
            <SocialsEditor
              socials={data.socials}
              onChange={(socials) => onChangeData({ ...data, socials })}
              onNotify={onNotify}
            />
          )}

          {activeTab === 'inbox' && (
            <InboxPanel
              messages={messages}
              onToggleRead={onToggleMessageRead}
              onDelete={onDeleteMessage}
              onClearAll={onClearMessages}
            />
          )}
        </main>
      </div>
    </div>
  );
}
