import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import { ContactMessage, PortfolioData } from '../types/portfolio';

const PORTFOLIO_STORAGE_KEY = 'rk_portfolio_data_v2';
const MESSAGES_STORAGE_KEY = 'rk_portfolio_messages_v1';
export const THEME_STORAGE_KEY = 'rk_portfolio_theme';
export const PRESET_STORAGE_KEY = 'rk_portfolio_preset';

export function sanitizeUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:image/svg')
  ) {
    return '';
  }
  if (
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:') ||
    lower.startsWith('/') ||
    lower.startsWith('data:image/jpeg') ||
    lower.startsWith('data:image/png') ||
    lower.startsWith('data:image/webp') ||
    lower.startsWith('data:image/gif') ||
    lower.startsWith('data:application/pdf')
  ) {
    return trimmed;
  }
  if (lower.includes(':')) {
    return '';
  }
  return `https://${trimmed}`;
}

export function mergePortfolioData(parsed: Partial<PortfolioData> | null | undefined): PortfolioData {
  if (!parsed || !parsed.profile || !Array.isArray(parsed.projects)) {
    return DEFAULT_PORTFOLIO;
  }
  return {
    profile: {
      ...DEFAULT_PORTFOLIO.profile,
      ...parsed.profile,
      metrics: Array.isArray(parsed.profile.metrics)
        ? parsed.profile.metrics
        : DEFAULT_PORTFOLIO.profile.metrics,
    },
    socials: Array.isArray(parsed.socials) ? parsed.socials : DEFAULT_PORTFOLIO.socials,
    projects: Array.isArray(parsed.projects) ? parsed.projects : DEFAULT_PORTFOLIO.projects,
    gallery: Array.isArray(parsed.gallery) ? parsed.gallery : DEFAULT_PORTFOLIO.gallery,
    skillGroups: Array.isArray(parsed.skillGroups)
      ? parsed.skillGroups
      : DEFAULT_PORTFOLIO.skillGroups,
    testimonials: Array.isArray(parsed.testimonials)
      ? parsed.testimonials
      : DEFAULT_PORTFOLIO.testimonials,
    appreciations: Array.isArray(parsed.appreciations)
      ? parsed.appreciations
      : DEFAULT_PORTFOLIO.appreciations,
    resume: {
      ...DEFAULT_PORTFOLIO.resume,
      ...(parsed.resume || {}),
      experiences: Array.isArray(parsed.resume?.experiences)
        ? parsed.resume!.experiences
        : DEFAULT_PORTFOLIO.resume.experiences,
      education: Array.isArray(parsed.resume?.education)
        ? parsed.resume!.education
        : DEFAULT_PORTFOLIO.resume.education,
      certifications: Array.isArray(parsed.resume?.certifications)
        ? parsed.resume!.certifications
        : DEFAULT_PORTFOLIO.resume.certifications,
      partnerGroups: Array.isArray(parsed.resume?.partnerGroups)
        ? parsed.resume!.partnerGroups
        : DEFAULT_PORTFOLIO.resume.partnerGroups,
      bundledPdfUrl:
        parsed.resume?.bundledPdfUrl !== undefined
          ? parsed.resume.bundledPdfUrl
          : DEFAULT_PORTFOLIO.resume.bundledPdfUrl,
      customPdf: parsed.resume?.customPdf ?? null,
    },
  };
}

export function loadPortfolioData(): PortfolioData {
  try {
    const raw = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (!raw) return DEFAULT_PORTFOLIO;
    const parsed = JSON.parse(raw) as Partial<PortfolioData>;
    return mergePortfolioData(parsed);
  } catch {
    return DEFAULT_PORTFOLIO;
  }
}

export function savePortfolioData(data: PortfolioData): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Browser storage limit reached. Try removing large uploaded files or using smaller images.',
    };
  }
}

export function loadMessages(): ContactMessage[] {
  try {
    const raw = localStorage.getItem(MESSAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMessages(messages: ContactMessage[]): void {
  try {
    localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Ignore storage quota errors for message cache
  }
}

export function exportPortfolioJson(data: PortfolioData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = data.profile.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'portfolio';
  a.href = url;
  a.download = `${slug}-backup.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function compressImageFile(file: File, maxDimension = 1200, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
