import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Expand,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import { ContactMessage, GalleryItem, PortfolioData, ProjectItem } from '../types/portfolio';
import { downloadResumePdf } from '../utils/resumePdf';
import { generateId, sanitizeUrl } from '../utils/storage';
import { GalleryLightbox } from './GalleryLightbox';
import { ProjectModal } from './ProjectModal';
import { ResilientImage } from './ResilientImage';
import { SocialIcon } from './SocialIcon';

interface PortfolioViewProps {
  data: PortfolioData;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenDashboard: () => void;
  onSubmitMessage: (message: ContactMessage) => void;
  onNotify: (text: string) => void;
}

export function PortfolioView({
  data,
  isDark,
  onToggleTheme,
  onOpenDashboard,
  onSubmitMessage,
  onNotify,
}: PortfolioViewProps) {
  const { profile, socials, projects, gallery, skillGroups, testimonials, appreciations, resume } = data;
  const visibleSocials = useMemo(() => socials.filter((s) => s.visible && s.url.trim()), [socials]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
    return ['All', ...unique];
  }, [projects]);

  const marqueeItems = useMemo(
    () => [
      'CMR University',
      'SRM University',
      'VIT',
      'R.V. College of Engineering',
      'SASTRA University',
      'Manya – The Princeton Review',
      'ETHNUS',
      'Talent Sprint',
      'Quantitative Aptitude',
      'SAT · GRE · GMAT',
      'Campus Placement Leadership',
      'Generative AI in Education',
    ],
    []
  );

  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [lightboxState, setLightboxState] = useState<{ items: GalleryItem[]; index: number | null }>({
    items: [],
    index: null,
  });
  const [copiedEmail, setCopiedEmail] = useState(false);

  const portraitObjectPos =
    profile.portraitPosition === 'center'
      ? 'object-center'
      : profile.portraitPosition === 'bottom'
      ? 'object-bottom'
      : 'object-top';

  // Contact form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [formSent, setFormSent] = useState(false);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

  const handleDownloadResume = () => {
    downloadResumePdf(data);
    onNotify(
      resume.customPdf
        ? `Downloading ${resume.customPdf.fileName}`
        : `Downloading ${resume.resumeFileName}`
    );
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      onNotify('Email address copied to clipboard');
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      onNotify(profile.email);
    }
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    const name = formName.trim();
    const email = formEmail.trim();
    const subject = formSubject.trim();
    const message = formMessage.trim();

    if (!name || !email || !message) {
      setFormError('Please enter your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setFormError('');
    onSubmitMessage({
      id: generateId('msg'),
      name,
      email,
      subject: subject || 'Portfolio inquiry',
      message,
      createdAt: new Date().toISOString(),
      read: false,
    });
    setFormName('');
    setFormEmail('');
    setFormSubject('');
    setFormMessage('');
    setFormSent(true);
    onNotify('Message sent and saved to your Dashboard inbox');
  };

  return (
    <main id="top" className="min-h-screen">
      {/* Hero Section — balanced split layout */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <span>{profile.role}</span>
                {profile.location && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{profile.location}</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-[clamp(2.35rem,4.4vw,3.9rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 text-balance max-w-[18ch]">
                {profile.headline}
              </h1>

              <p className="text-base sm:text-lg leading-[1.65] text-zinc-600 dark:text-zinc-400 max-w-[58ch]">
                {profile.lead}
              </p>

              {profile.availability && (
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {profile.availability}
                </p>
              )}
            </div>

            <div className="space-y-7 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#projects"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-lg text-sm font-medium accent-bg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span>View Programs</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={handleDownloadResume}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-lg text-sm font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Resume PDF</span>
                </button>
              </div>

              {/* Social profile links */}
              {visibleSocials.length > 0 && (
                <div className="pt-6 border-t theme-border flex flex-wrap items-center gap-x-5 gap-y-3">
                  {visibleSocials.map((social) => (
                    <a
                      key={social.id}
                      href={sanitizeUrl(social.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap"
                    >
                      <SocialIcon platform={social.platform} className="w-4 h-4" />
                      <span>{social.label}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-[430px] sm:h-[490px] lg:h-full lg:min-h-[490px] w-full group">
              {/* Subtle architectural offset accent frame */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-3 -right-3 inset-x-3 inset-y-3 rounded-2xl accent-soft border pointer-events-none transition-transform duration-300 group-hover:translate-x-1 group-hover:translate-y-1"
                style={{ borderColor: 'color-mix(in srgb, var(--accent) 28%, transparent)' }}
              />
              <div className="relative h-full w-full rounded-2xl overflow-hidden border theme-border bg-zinc-100 dark:bg-zinc-900 shadow-sm">
                <ResilientImage
                  src={profile.portraitUrl}
                  alt={`Portrait of ${profile.fullName}`}
                  fallbackTitle={profile.fullName}
                  fallbackSubtitle={profile.role}
                  containerClassName="w-full h-full"
                  className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${portraitObjectPos}`}
                />
                <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white">
                  <p className="font-display text-lg font-semibold leading-tight">
                    {profile.fullName}
                  </p>
                  <p className="text-xs text-zinc-200 mt-0.5">
                    {profile.location} · Educator & Placement Leader
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width key metrics row below split */}
        {profile.metrics.length > 0 && (
          <div className="mt-16 pt-8 border-t theme-border grid grid-cols-2 lg:grid-cols-4 gap-8">
            {profile.metrics.map((metric) => (
              <div key={metric.id} className="space-y-1">
                <p className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {metric.value}
                </p>
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  {metric.label}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {metric.context}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Subtle Pause-on-Hover Credential Marquee Ribbon */}
      <div
        aria-label="Featured institutions and domains"
        className="marquee-wrapper overflow-hidden border-y theme-border theme-band py-3.5 select-none"
      >
        <div className="marquee-track items-center gap-8 text-xs font-mono tracking-wide text-zinc-600 dark:text-zinc-400">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-8 whitespace-nowrap">
              <span>{item}</span>
              <span aria-hidden="true" className="accent-text">
                ·
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Projects Section */}
      <section
        id="projects"
        className="scroll-mt-20 border-t theme-border py-20 sm:py-24"
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Programs & Projects
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                Training initiatives built for measurable outcomes
              </h2>
            </div>

            {/* Interactive category filter segmented bar */}
            {categories.length > 2 && (
              <div
                role="tablist"
                aria-label="Filter projects by category"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 self-start md:self-auto"
              >
                {categories.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {filteredProjects.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                No projects match this category yet.
              </p>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="mt-4 px-4 py-2 rounded-lg text-sm font-medium accent-bg transition-colors cursor-pointer"
              >
                Add a project in Dashboard
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-11">
              {filteredProjects.map((project, index) => {
                const isHeroTile = activeCategory === 'All' && project.featured && index === 0;
                return (
                  <article
                    key={project.id}
                    className={`group flex flex-col ${isHeroTile ? 'md:col-span-2 lg:col-span-2' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="text-left flex flex-col h-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-500 rounded-2xl"
                    >
                      <div
                        className={`w-full rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 ${
                          isHeroTile ? 'aspect-[16/9]' : 'aspect-[4/3]'
                        }`}
                      >
                        <ResilientImage
                          src={project.imageUrl}
                          alt={project.title}
                          fallbackTitle={project.title}
                          fallbackSubtitle={project.stack.slice(0, 3).join(' · ')}
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        />
                      </div>

                      <div className="pt-4 flex flex-col flex-1">
                        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                          <span>{project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{project.year}</span>
                          {project.featured && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="accent-text font-medium">Featured</span>
                            </>
                          )}
                        </div>

                        <div className="mt-1.5 flex items-start justify-between gap-3">
                          <h3 className="font-display text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 group-hover:underline underline-offset-4 decoration-zinc-400">
                            {project.title}
                          </h3>
                          <ArrowUpRight className="w-4 h-4 mt-1.5 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors shrink-0" />
                        </div>

                        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                          {project.summary}
                        </p>

                        <p className="mt-auto pt-3 text-xs font-mono text-zinc-500 dark:text-zinc-400 truncate">
                          {project.stack.join(' · ')}
                        </p>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* About & Skills Section */}
      <section
        id="skills"
        className="scroll-mt-20 theme-band border-t theme-border py-20 sm:py-24"
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 space-y-5">
              <div className="space-y-3">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Core Competencies & Skills
                </p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                  Aptitude mastery, leadership, and modern tools
                </h2>
                <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {profile.about}
                </p>
              </div>

              {profile.aboutImageUrl && (
                <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border theme-border group">
                  <ResilientImage
                    src={profile.aboutImageUrl}
                    alt="Classroom problem solving and teaching session"
                    fallbackTitle={profile.fullName}
                    containerClassName="w-full h-full"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              )}
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
              {skillGroups.map((group, idx) => (
                <div
                  key={group.id}
                  className="pt-5 border-t theme-border space-y-4"
                >
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                      <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500 mr-2 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {group.category}
                    </h3>
                    {group.summary && (
                      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {group.summary}
                      </p>
                    )}
                  </div>

                  <ul className="space-y-2.5">
                    {group.skills.map((skill) => (
                      <li
                        key={skill.id}
                        className="flex items-baseline justify-between gap-4 text-sm pb-2 border-b border-zinc-100 dark:border-zinc-800/70 last:border-b-0 last:pb-0"
                      >
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                          {skill.name}
                        </span>
                        <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
                          {skill.level}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Moments & Photo Gallery Section */}
      {gallery && gallery.length > 0 && (
        <section
          id="gallery"
          className="scroll-mt-20 border-t theme-border py-20 sm:py-24"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Moments & Gallery
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                  Inside the classroom, workshops, and keynote stage
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="text-xs font-medium accent-text hover:underline self-start sm:self-auto cursor-pointer whitespace-nowrap"
              >
                Upload or edit photos in Dashboard
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {gallery.map((item, idx) => {
                const isWide = idx === 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxState({ items: gallery, index: idx })}
                    className={`group relative rounded-2xl overflow-hidden border theme-border text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500 ${
                      isWide ? 'sm:col-span-2 aspect-[16/9]' : 'aspect-[4/3]'
                    }`}
                  >
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.title}
                      fallbackTitle={item.title}
                      fallbackSubtitle={`${item.category} · ${item.year}`}
                      containerClassName="w-full h-full"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5 text-white">
                      <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono text-zinc-300">
                            {item.category} · {item.year}
                          </p>
                          <p className="font-display text-lg font-semibold leading-snug truncate">
                            {item.title}
                          </p>
                        </div>
                        <span className="h-8 w-8 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 inline-flex items-center justify-center opacity-80 group-hover:opacity-100 shrink-0 transition-opacity">
                          <Expand className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials & Appreciations Section */}
      <section
        id="praise"
        className="scroll-mt-20 border-t theme-border theme-band py-20 sm:py-24"
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-20">
          {/* Testimonials */}
          <div>
            <div className="space-y-2 mb-12 max-w-2xl">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Testimonials & Institutional References
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                Academic leaders and training partners
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonials.map((item) => {
                const initials = (item.author || '?')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase();
                return (
                  <figure
                    key={item.id}
                    className="p-6 rounded-2xl theme-surface border theme-border flex flex-col justify-between gap-5 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    {item.quote.trim() ? (
                      <blockquote className="text-[15px] leading-[1.7] text-zinc-700 dark:text-zinc-300">
                        “{item.quote}”
                      </blockquote>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-full overflow-hidden border theme-border accent-soft flex items-center justify-center text-xs font-semibold accent-text shrink-0">
                            {item.avatarUrl ? (
                              <img
                                src={item.avatarUrl}
                                alt={item.author}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              initials
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                              {item.author}
                            </p>
                            <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 truncate">
                              {item.context}
                              {item.year && item.year !== 'Reference' ? ` · ${item.year}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-0.5 pl-0.5">
                          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                            {item.role}
                          </p>
                          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                            {item.company}
                          </p>
                        </div>
                      </div>
                    )}

                    <figcaption className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-3">
                      {item.quote.trim() ? (
                        <>
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full overflow-hidden border theme-border accent-soft flex items-center justify-center text-[11px] font-semibold accent-text shrink-0">
                              {item.avatarUrl ? (
                                <img
                                  src={item.avatarUrl}
                                  alt={item.author}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top"
                                />
                              ) : (
                                initials
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                                {item.author}
                              </p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                                {item.role} · {item.company}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono text-zinc-400 dark:text-zinc-500 text-right shrink-0">
                            {item.year}
                          </span>
                        </>
                      ) : item.contactPhone ? (
                        <a
                          href={`tel:${item.contactPhone}`}
                          className="text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 tabular-nums transition-colors"
                        >
                          Tel: {item.contactPhone}
                        </a>
                      ) : (
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          Verified Reference
                        </span>
                      )}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>

          {/* Appreciations & Recognition ledger */}
          {appreciations.length > 0 && (
            <div className="pt-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Appreciations & Recognition
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Awards, recognitions, and milestones
                  </h3>
                </div>
              </div>

              <div className="border-t theme-border">
                {appreciations.map((entry) => {
                  const href = sanitizeUrl(entry.link);
                  return (
                    <div
                      key={entry.id}
                      className="py-5 border-b theme-border grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center"
                    >
                      <div className="md:col-span-2 text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                        <span>{entry.year}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{entry.kind}</span>
                      </div>
                      <div className="md:col-span-4 flex items-center gap-3.5">
                        {entry.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxState({
                                items: [
                                  {
                                    id: entry.id,
                                    title: entry.title,
                                    category: entry.kind,
                                    year: entry.year,
                                    caption: `${entry.issuer} — ${entry.note}`,
                                    imageUrl: entry.imageUrl!,
                                  },
                                ],
                                index: 0,
                              })
                            }
                            aria-label={`View photo for ${entry.title}`}
                            className="w-16 h-12 rounded-lg overflow-hidden border theme-border shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                          >
                            <img
                              src={entry.imageUrl}
                              alt={entry.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        )}
                        <div className="min-w-0">
                          {href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-zinc-950 dark:text-zinc-100 hover:underline underline-offset-4"
                            >
                              <span>{entry.title}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            </a>
                          ) : (
                            <p className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-100">
                              {entry.title}
                            </p>
                          )}
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {entry.issuer}
                          </p>
                        </div>
                      </div>
                      <p className="md:col-span-6 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {entry.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Resume Section */}
      <section
        id="resume"
        className="scroll-mt-20 theme-band border-t theme-border py-20 sm:py-24"
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b theme-border">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Resume & Career History
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                For hiring managers and recruiters
              </h2>
              <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                {resume.summary}
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={handleDownloadResume}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-lg text-sm font-medium accent-bg transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Resume</span>
              </button>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 md:text-right font-mono">
                {resume.customPdf ? resume.customPdf.fileName : resume.resumeFileName}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-12">
            {/* Experience */}
            <div className="lg:col-span-8 space-y-10">
              <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Experience
              </h3>
              <div className="space-y-10">
                {resume.experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 pb-8 border-b border-zinc-100 dark:border-zinc-800/80 last:border-b-0 last:pb-0"
                  >
                    <div className="sm:col-span-4 space-y-0.5">
                      <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {exp.period}
                      </p>
                      <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                        {exp.company}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {exp.location}
                      </p>
                    </div>
                    <div className="sm:col-span-8 space-y-3">
                      <h4 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                        {exp.role}
                      </h4>
                      <ul className="space-y-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 list-disc pl-4">
                        {exp.highlights.filter((h) => h.trim()).map((bullet, i) => (
                          <li key={i}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Education & Certifications */}
            <div className="lg:col-span-4 space-y-10">
              <div className="space-y-5">
                <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Education
                </h3>
                {resume.education.map((edu) => (
                  <div key={edu.id} className="space-y-1 pb-5 border-b border-zinc-100 dark:border-zinc-800/80 last:border-b-0">
                    <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {edu.period}
                    </p>
                    <p className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-100">
                      {edu.degree}
                    </p>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">
                      {edu.institution}
                    </p>
                    {edu.details && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed pt-1">
                        {edu.details}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {resume.certifications.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Awards & Honors
                  </h3>
                  <ul className="space-y-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                    {resume.certifications.filter((c) => c.trim()).map((cert, i) => (
                      <li key={i} className="pb-2 border-b border-zinc-100 dark:border-zinc-800/80 last:border-b-0">
                        {cert}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Institutions & Organizations Served */}
          {resume.partnerGroups && resume.partnerGroups.length > 0 && (
            <div className="mt-16 pt-12 border-t theme-border space-y-8">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Institutions & Organizations Served
                </p>
                <h3 className="font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Universities, corporate partners, and test-prep institutes
                </h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {resume.partnerGroups.map((group, idx) => (
                  <div
                    key={group.id}
                    className={`space-y-3 ${idx === 0 ? 'lg:col-span-6' : 'lg:col-span-3'}`}
                  >
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b theme-border">
                      {group.title}
                    </h4>
                    <p className="text-sm leading-[1.8] text-zinc-600 dark:text-zinc-400">
                      {group.items.join(' · ')}
                      {idx === 0 ? ' · and more' : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Contact & Social Profiles Section */}
      <section
        id="contact"
        className="scroll-mt-20 border-t theme-border py-20 sm:py-24"
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left column: Direct contact + Social directory */}
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-3">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Get in Touch
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                  Let’s discuss training programs, mentoring, or leadership roles
                </h2>
                <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Send a note using the form—every submission lands directly in the Dashboard inbox—or connect via email, phone, and social profiles.
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t theme-border">
                <div className="flex items-center justify-between gap-3 py-2">
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex items-center gap-2.5 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4 truncate"
                  >
                    <Mail className="w-4 h-4 text-zinc-500 shrink-0" />
                    <span className="truncate">{profile.email}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedEmail ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {profile.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    className="block text-sm font-mono text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-100 tabular-nums"
                  >
                    Phone: {profile.phone}
                  </a>
                )}

                {profile.location && (
                  <div className="flex items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                    <MapPin className="w-4 h-4 text-zinc-500 shrink-0" />
                    <span>{profile.location}</span>
                  </div>
                )}
              </div>

              {/* Full Social Directory */}
              {visibleSocials.length > 0 && (
                <div className="space-y-3 pt-4 border-t theme-border">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Profiles & Channels
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {visibleSocials.map((social) => (
                      <a
                        key={social.id}
                        href={sanitizeUrl(social.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl theme-surface border theme-border hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SocialIcon
                            platform={social.platform}
                            className="w-4 h-4 text-zinc-700 dark:text-zinc-300 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                              {social.label}
                            </p>
                            {social.handle && (
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                                {social.handle}
                              </p>
                            )}
                          </div>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right column: Contact form */}
            <div className="lg:col-span-7">
              <div className="p-6 sm:p-8 rounded-2xl theme-surface border theme-border">
                {formSent ? (
                  <div className="py-10 text-center space-y-4">
                    <div className="mx-auto w-12 h-12 rounded-full accent-soft flex items-center justify-center">
                      <Check className="w-5 h-5 accent-text" />
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
                      Message received
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto">
                      Thank you for reaching out. Your message has been saved to the portfolio Dashboard inbox.
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => setFormSent(false)}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        Send another message
                      </button>
                      <button
                        type="button"
                        onClick={onOpenDashboard}
                        className="px-4 py-2 rounded-lg text-sm font-medium accent-bg transition-colors cursor-pointer"
                      >
                        View in Dashboard
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} noValidate className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="contact-name"
                          className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                        >
                          Your name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={formName}
                          onChange={(e) => setFormName(e.target.value)}
                          placeholder="Jane Doe"
                          className="w-full h-11 px-3.5 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="contact-email"
                          className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                        >
                          Email address
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={formEmail}
                          onChange={(e) => setFormEmail(e.target.value)}
                          placeholder="jane@company.com"
                          className="w-full h-11 px-3.5 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-subject"
                        className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                      >
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        value={formSubject}
                        onChange={(e) => setFormSubject(e.target.value)}
                        placeholder="Senior Engineering Role / Project Collaboration"
                        className="w-full h-11 px-3.5 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-message"
                        className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                      >
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        required
                        rows={5}
                        value={formMessage}
                        onChange={(e) => setFormMessage(e.target.value)}
                        placeholder="Share a quick overview of the opportunity, timeline, or question."
                        className="w-full p-3.5 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200 resize-y"
                      />
                    </div>

                    {formError && (
                      <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                        {formError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 h-11 px-6 rounded-lg text-sm font-medium accent-bg transition-colors duration-150 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>Send Message</span>
                      </button>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Or email directly at {profile.email}
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t theme-border py-10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {profile.fullName}
              <span className="font-sans font-normal text-zinc-500 dark:text-zinc-400">
                {' '}· © {new Date().getFullYear()}
              </span>
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {profile.footerNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <button
              type="button"
              onClick={handleDownloadResume}
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              Resume PDF
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </button>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              Edit in Dashboard
            </button>
          </div>
        </div>
      </footer>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      <GalleryLightbox
        items={lightboxState.items}
        activeIndex={lightboxState.index}
        onChangeIndex={(index) => setLightboxState((prev) => ({ ...prev, index }))}
      />
    </main>
  );
}
