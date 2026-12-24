import { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { ProjectItem } from '../types/portfolio';
import { sanitizeUrl } from '../utils/storage';
import { ResilientImage } from './ResilientImage';
import { SocialIcon } from './SocialIcon';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [project, onClose]);

  if (!project) return null;

  const liveHref = sanitizeUrl(project.liveUrl);
  const repoHref = sanitizeUrl(project.repoUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-zinc-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl theme-surface border theme-border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="sticky top-4 float-right mr-4 mt-4 z-10 h-10 w-10 inline-flex items-center justify-center rounded-full theme-surface border theme-border text-zinc-800 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="clear-none">
          <div className="aspect-[16/9] w-full border-b theme-border">
            <ResilientImage
              src={project.imageUrl}
              alt={`${project.title} project preview`}
              fallbackTitle={project.title}
              fallbackSubtitle={`${project.category} · ${project.year}`}
              containerClassName="w-full h-full"
            />
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                <span>{project.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{project.year}</span>
                {project.featured && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="accent-text font-medium">Featured Work</span>
                  </>
                )}
              </div>
              <h2
                id="project-modal-title"
                className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
              >
                {project.title}
              </h2>
              <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {project.summary}
              </p>
            </div>

            {project.impact && (
              <div className="py-4 px-5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Measured Outcome
                </p>
                <p className="mt-1 text-base font-medium text-zinc-900 dark:text-zinc-100">
                  {project.impact}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Project Overview
              </h3>
              <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300 max-w-[68ch]">
                {project.description || project.summary}
              </p>
            </div>

            {project.stack.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
                <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Technologies Used
                </h3>
                <p className="text-sm font-mono text-zinc-800 dark:text-zinc-200">
                  {project.stack.join(' · ')}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-zinc-200/80 dark:border-zinc-800">
              {liveHref && (
                <a
                  href={liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium accent-bg transition-colors"
                >
                  <span>Live Preview</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
              {repoHref && (
                <a
                  href={repoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <SocialIcon platform="github" className="w-4 h-4" />
                  <span>Source Code</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
