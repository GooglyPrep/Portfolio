export type AccentKey = 'cobalt' | 'emerald' | 'crimson' | 'amber' | 'graphite';

export type ThemeKey =
  | 'editorial'
  | 'scholar'
  | 'slate'
  | 'forest'
  | 'parchment'
  | 'graphite';

export type SocialPlatform =
  | 'github'
  | 'youtube'
  | 'linkedin'
  | 'facebook'
  | 'instagram'
  | 'x'
  | 'website';

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  visible: boolean;
}

export interface HeroMetric {
  id: string;
  value: string;
  label: string;
  context: string;
}

export interface ProfileData {
  fullName: string;
  role: string;
  headline: string;
  lead: string;
  about: string;
  location: string;
  availability: string;
  email: string;
  phone: string;
  portraitUrl: string;
  portraitPosition?: 'top' | 'center' | 'bottom';
  aboutImageUrl?: string;
  metrics: HeroMetric[];
  theme?: ThemeKey;
  accent: AccentKey;
  footerNote: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  description: string;
  impact: string;
  stack: string[];
  imageUrl: string;
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  year: string;
  caption: string;
  imageUrl: string;
}

export interface SkillEntry {
  id: string;
  name: string;
  level: 'Core' | 'Advanced' | 'Proficient' | 'Working';
}

export interface SkillGroup {
  id: string;
  category: string;
  summary: string;
  skills: SkillEntry[];
}

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  context: string;
  year: string;
  contactPhone?: string;
  avatarUrl?: string;
}

export interface AppreciationItem {
  id: string;
  title: string;
  issuer: string;
  kind: 'Award' | 'Recognition' | 'Speaking' | 'Certification' | 'Community';
  year: string;
  note: string;
  link: string;
  imageUrl?: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  details: string;
}

export interface PartnerGroup {
  id: string;
  title: string;
  items: string[];
}

export interface CustomResumePdf {
  fileName: string;
  dataUrl: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ResumeData {
  summary: string;
  resumeFileName: string;
  bundledPdfUrl?: string;
  experiences: ExperienceItem[];
  education: EducationItem[];
  certifications: string[];
  partnerGroups: PartnerGroup[];
  customPdf: CustomResumePdf | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface PortfolioData {
  profile: ProfileData;
  socials: SocialLink[];
  projects: ProjectItem[];
  gallery: GalleryItem[];
  skillGroups: SkillGroup[];
  testimonials: TestimonialItem[];
  appreciations: AppreciationItem[];
  resume: ResumeData;
}
