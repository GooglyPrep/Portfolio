import { ChangeEvent, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  FileText,
  Mail,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { BUILT_IN_PROJECT_IMAGES } from '../../data/defaultPortfolio';
import {
  AppreciationItem,
  ContactMessage,
  EducationItem,
  ExperienceItem,
  PortfolioData,
  ProjectItem,
  SkillEntry,
  SkillGroup,
  SocialLink,
  SocialPlatform,
  TestimonialItem,
} from '../../types/portfolio';
import { downloadGeneratedResumePdf, downloadResumePdf } from '../../utils/resumePdf';
import { compressImageFile, formatBytes, generateId } from '../../utils/storage';
import { ResilientImage } from '../ResilientImage';
import { SocialIcon } from '../SocialIcon';

const inputClass =
  'w-full h-10 px-3 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200';

const textareaClass =
  'w-full p-3 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200 resize-y';

const labelClass = 'block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1';

const panelClass =
  'p-5 sm:p-6 rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 space-y-5';

/* -------------------- PROJECTS EDITOR -------------------- */

export function ProjectsEditor({
  projects,
  onChange,
  onNotify,
}: {
  projects: ProjectItem[];
  onChange: (next: ProjectItem[]) => void;
  onNotify: (msg: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(projects[0]?.id ?? null);

  const addProject = () => {
    const item: ProjectItem = {
      id: generateId('proj'),
      title: 'New Project',
      category: 'Web Apps',
      year: String(new Date().getFullYear()),
      summary: 'A concise one-line overview of what this project does.',
      description: 'Share the problem, your technical approach, and the final result.',
      impact: '',
      stack: ['React', 'TypeScript'],
      imageUrl: BUILT_IN_PROJECT_IMAGES[0].url,
      liveUrl: '',
      repoUrl: '',
      featured: false,
    };
    onChange([item, ...projects]);
    setEditingId(item.id);
    onNotify('New project added — customize the details below');
  };

  const updateProject = (id: string, patch: Partial<ProjectItem>) => {
    onChange(projects.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const deleteProject = (id: string) => {
    const remaining = projects.filter((p) => p.id !== id);
    onChange(remaining);
    if (editingId === id) setEditingId(remaining[0]?.id ?? null);
    onNotify('Project removed');
  };

  const moveProject = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= projects.length) return;
    const copy = [...projects];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  };

  const handleImageUpload = async (id: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1000, 0.8);
      updateProject(id, { imageUrl: dataUrl });
      onNotify('Project image updated');
    } catch {
      onNotify('Could not read that image file');
    }
    e.target.value = '';
  };

  const active = projects.find((p) => p.id === editingId) ?? null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">
            {projects.length} projects
          </p>
          <button
            type="button"
            onClick={addProject}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Project</span>
          </button>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
          {projects.length === 0 ? (
            <p className="p-6 text-sm text-zinc-500 text-center">
              No projects yet. Click “Add Project” to create your first case study.
            </p>
          ) : (
            projects.map((p, idx) => {
              const selected = p.id === editingId;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2 p-3 transition-colors ${
                    selected
                      ? 'bg-zinc-100 dark:bg-zinc-800/70'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setEditingId(p.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="w-12 h-9 rounded-md overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0">
                      <ResilientImage
                        src={p.imageUrl}
                        alt={p.title}
                        fallbackTitle={p.title.slice(0, 2)}
                        containerClassName="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {p.title || 'Untitled Project'}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono truncate">
                        {p.category} · {p.year}
                        {p.featured ? ' · Featured' : ''}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveProject(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move up"
                      className="p-1.5 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveProject(idx, 1)}
                      disabled={idx === projects.length - 1}
                      aria-label="Move down"
                      className="p-1.5 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="xl:col-span-7">
        {!active ? (
          <div className={`${panelClass} text-center py-12`}>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Select a project on the left to edit its content.
            </p>
          </div>
        ) : (
          <div className={panelClass}>
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                Editing: {active.title || 'Untitled Project'}
              </h3>
              <button
                type="button"
                onClick={() => deleteProject(active.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>Project Title</label>
                <input
                  type="text"
                  value={active.title}
                  onChange={(e) => updateProject(active.id, { title: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Category</label>
                <input
                  type="text"
                  value={active.category}
                  onChange={(e) => updateProject(active.id, { category: e.target.value })}
                  placeholder="Web Apps, Systems, Open Source..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Year</label>
                <input
                  type="text"
                  value={active.year}
                  onChange={(e) => updateProject(active.id, { year: e.target.value })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Short Summary (card preview)</label>
                <textarea
                  rows={2}
                  value={active.summary}
                  onChange={(e) => updateProject(active.id, { summary: e.target.value })}
                  className={textareaClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Full Description (modal case study)</label>
                <textarea
                  rows={4}
                  value={active.description}
                  onChange={(e) => updateProject(active.id, { description: e.target.value })}
                  className={textareaClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Measured Impact / Result</label>
                <input
                  type="text"
                  value={active.impact}
                  onChange={(e) => updateProject(active.id, { impact: e.target.value })}
                  placeholder="e.g. Reduced checkout time by 35% for 12k monthly users"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Tech Stack (comma separated)</label>
                <input
                  type="text"
                  value={active.stack.join(', ')}
                  onChange={(e) =>
                    updateProject(active.id, {
                      stack: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>Live URL</label>
                <input
                  type="url"
                  value={active.liveUrl}
                  onChange={(e) => updateProject(active.id, { liveUrl: e.target.value })}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>GitHub / Repo URL</label>
                <input
                  type="url"
                  value={active.repoUrl}
                  onChange={(e) => updateProject(active.id, { repoUrl: e.target.value })}
                  placeholder="https://github.com/..."
                  className={inputClass}
                />
              </div>
            </div>

            {/* Cover Image picker */}
            <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Cover Image
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(active.id, e)}
                    />
                  </label>
                  {active.imageUrl && (
                    <button
                      type="button"
                      onClick={() => updateProject(active.id, { imageUrl: '' })}
                      className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <input
                type="text"
                value={active.imageUrl.startsWith('data:') ? '' : active.imageUrl}
                onChange={(e) => updateProject(active.id, { imageUrl: e.target.value })}
                placeholder={
                  active.imageUrl.startsWith('data:')
                    ? 'Using uploaded image (paste URL to replace)'
                    : 'Paste image URL or pick a studio image below'
                }
                className={inputClass}
              />

              <div className="grid grid-cols-5 gap-2">
                {BUILT_IN_PROJECT_IMAGES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => updateProject(active.id, { imageUrl: img.url })}
                    title={img.label}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                      active.imageUrl === img.url
                        ? 'accent-border'
                        : 'border-transparent hover:border-zinc-400'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={active.featured}
                onChange={(e) => updateProject(active.id, { featured: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700"
              />
              <span className="text-sm text-zinc-800 dark:text-zinc-200">
                Highlight as featured project (expands width in first slot)
              </span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------- SKILLS EDITOR -------------------- */

export function SkillsEditor({
  skillGroups,
  onChange,
  onNotify,
}: {
  skillGroups: SkillGroup[];
  onChange: (next: SkillGroup[]) => void;
  onNotify: (msg: string) => void;
}) {
  const addGroup = () => {
    onChange([
      ...skillGroups,
      {
        id: generateId('sg'),
        category: 'New Skill Group',
        summary: 'Short description of how you apply these skills.',
        skills: [{ id: generateId('sk'), name: 'Example Skill', level: 'Proficient' }],
      },
    ]);
    onNotify('Added new skill category');
  };

  const updateGroup = (id: string, patch: Partial<SkillGroup>) => {
    onChange(skillGroups.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const removeGroup = (id: string) => {
    onChange(skillGroups.filter((g) => g.id !== id));
    onNotify('Skill category removed');
  };

  const addSkill = (groupId: string) => {
    const group = skillGroups.find((g) => g.id === groupId);
    if (!group) return;
    updateGroup(groupId, {
      skills: [...group.skills, { id: generateId('sk'), name: '', level: 'Proficient' }],
    });
  };

  const updateSkill = (groupId: string, skillId: string, patch: Partial<SkillEntry>) => {
    const group = skillGroups.find((g) => g.id === groupId);
    if (!group) return;
    updateGroup(groupId, {
      skills: group.skills.map((s) => (s.id === skillId ? { ...s, ...patch } : s)),
    });
  };

  const removeSkill = (groupId: string, skillId: string) => {
    const group = skillGroups.find((g) => g.id === groupId);
    if (!group) return;
    updateGroup(groupId, { skills: group.skills.filter((s) => s.id !== skillId) });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Organize your skills into focused categories shown in your portfolio and PDF resume.
        </p>
        <button
          type="button"
          onClick={addGroup}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Category</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {skillGroups.map((group) => (
          <div key={group.id} className={panelClass}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-3">
                <div>
                  <label className={labelClass}>Category Name</label>
                  <input
                    type="text"
                    value={group.category}
                    onChange={(e) => updateGroup(group.id, { category: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Brief Summary</label>
                  <input
                    type="text"
                    value={group.summary}
                    onChange={(e) => updateGroup(group.id, { summary: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeGroup(group.id)}
                aria-label="Remove category"
                className="p-2 mt-5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              {group.skills.map((skill) => (
                <div key={skill.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={skill.name}
                    placeholder="Skill name"
                    onChange={(e) =>
                      updateSkill(group.id, skill.id, { name: e.target.value })
                    }
                    className={`${inputClass} flex-1`}
                  />
                  <select
                    value={skill.level}
                    onChange={(e) =>
                      updateSkill(group.id, skill.id, {
                        level: e.target.value as SkillEntry['level'],
                      })
                    }
                    className="h-10 px-2.5 rounded-lg text-xs font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200"
                  >
                    <option value="Core">Core</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Proficient">Proficient</option>
                    <option value="Working">Working</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeSkill(group.id, skill.id)}
                    aria-label="Remove skill"
                    className="p-2 rounded-lg text-zinc-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => addSkill(group.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium accent-text pt-1 cursor-pointer hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add skill</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- TESTIMONIALS EDITOR -------------------- */

export function TestimonialsEditor({
  testimonials,
  onChange,
  onNotify,
}: {
  testimonials: TestimonialItem[];
  onChange: (next: TestimonialItem[]) => void;
  onNotify: (msg: string) => void;
}) {
  const addItem = () => {
    onChange([
      {
        id: generateId('test'),
        quote: '',
        author: '',
        role: '',
        company: '',
        context: 'Collaboration',
        year: String(new Date().getFullYear()),
      },
      ...testimonials,
    ]);
    onNotify('Added testimonial entry');
  };

  const updateItem = (id: string, patch: Partial<TestimonialItem>) => {
    onChange(testimonials.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeItem = (id: string) => {
    onChange(testimonials.filter((t) => t.id !== id));
    onNotify('Testimonial removed');
  };

  const handleAvatarUpload = async (id: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 480, 0.85);
      updateItem(id, { avatarUrl: dataUrl });
      onNotify('Reference photo updated');
    } catch {
      onNotify('Could not read that image file');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Showcase attributable feedback from managers, founders, clients, or peers.
        </p>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Testimonial</span>
        </button>
      </div>

      <div className="space-y-4">
        {testimonials.map((item) => (
          <div key={item.id} className={panelClass}>
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {item.author || 'New Testimonial'}
              </p>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
            <div>
              <label className={labelClass}>Quote</label>
              <textarea
                rows={3}
                value={item.quote}
                onChange={(e) => updateItem(item.id, { quote: e.target.value })}
                placeholder="Write what they appreciated about working with you..."
                className={textareaClass}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div>
                <label className={labelClass}>Name</label>
                <input
                  type="text"
                  value={item.author}
                  onChange={(e) => updateItem(item.id, { author: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Role / Title</label>
                <input
                  type="text"
                  value={item.role}
                  onChange={(e) => updateItem(item.id, { role: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Institution / Company</label>
                <input
                  type="text"
                  value={item.company}
                  onChange={(e) => updateItem(item.id, { company: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Context</label>
                <input
                  type="text"
                  value={item.context}
                  onChange={(e) => updateItem(item.id, { context: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Year</label>
                <input
                  type="text"
                  value={item.year}
                  onChange={(e) => updateItem(item.id, { year: e.target.value })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Phone (optional)</label>
                <input
                  type="text"
                  value={item.contactPhone || ''}
                  onChange={(e) => updateItem(item.id, { contactPhone: e.target.value })}
                  placeholder="Contact number"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center text-xs font-semibold text-zinc-500 shrink-0">
                {item.avatarUrl ? (
                  <img
                    src={item.avatarUrl}
                    alt={item.author || 'Reference'}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  (item.author || '?')
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase()
                )}
              </div>
              <input
                type="text"
                value={item.avatarUrl && !item.avatarUrl.startsWith('data:') ? item.avatarUrl : ''}
                onChange={(e) => updateItem(item.id, { avatarUrl: e.target.value })}
                placeholder={
                  item.avatarUrl?.startsWith('data:')
                    ? 'Using uploaded avatar (paste URL to replace)'
                    : 'Paste photo URL or upload an avatar'
                }
                className={`${inputClass} flex-1 min-w-[180px]`}
              />
              <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleAvatarUpload(item.id, e)}
                />
              </label>
              {item.avatarUrl && (
                <button
                  type="button"
                  onClick={() => updateItem(item.id, { avatarUrl: '' })}
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- APPRECIATIONS EDITOR -------------------- */

export function AppreciationsEditor({
  appreciations,
  onChange,
  onNotify,
}: {
  appreciations: AppreciationItem[];
  onChange: (next: AppreciationItem[]) => void;
  onNotify: (msg: string) => void;
}) {
  const addItem = () => {
    onChange([
      {
        id: generateId('app'),
        title: '',
        issuer: '',
        kind: 'Award',
        year: String(new Date().getFullYear()),
        note: '',
        link: '',
      },
      ...appreciations,
    ]);
    onNotify('Added appreciation entry');
  };

  const updateItem = (id: string, patch: Partial<AppreciationItem>) => {
    onChange(appreciations.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeItem = (id: string) => {
    onChange(appreciations.filter((a) => a.id !== id));
    onNotify('Appreciation removed');
  };

  const handleImageUpload = async (id: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 960, 0.82);
      updateItem(id, { imageUrl: dataUrl });
      onNotify('Award / recognition photo updated');
    } catch {
      onNotify('Could not read that image file');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Add awards, speaking engagements, community shoutouts, and certifications.
        </p>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Entry</span>
        </button>
      </div>

      <div className="space-y-4">
        {appreciations.map((item) => (
          <div key={item.id} className={panelClass}>
            <div className="flex justify-between items-center pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {item.title || 'New Appreciation'}
              </p>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className={labelClass}>Title</label>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateItem(item.id, { title: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Type</label>
                <select
                  value={item.kind}
                  onChange={(e) =>
                    updateItem(item.id, {
                      kind: e.target.value as AppreciationItem['kind'],
                    })
                  }
                  className={inputClass}
                >
                  <option value="Award">Award</option>
                  <option value="Recognition">Recognition</option>
                  <option value="Speaking">Speaking</option>
                  <option value="Certification">Certification</option>
                  <option value="Community">Community</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Year</label>
                <input
                  type="text"
                  value={item.year}
                  onChange={(e) => updateItem(item.id, { year: e.target.value })}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Issuer / Event</label>
                <input
                  type="text"
                  value={item.issuer}
                  onChange={(e) => updateItem(item.id, { issuer: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Reference Link (optional)</label>
                <input
                  type="url"
                  value={item.link}
                  onChange={(e) => updateItem(item.id, { link: e.target.value })}
                  placeholder="https://..."
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className={labelClass}>Short Note</label>
                <textarea
                  rows={2}
                  value={item.note}
                  onChange={(e) => updateItem(item.id, { note: e.target.value })}
                  className={textareaClass}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-3">
              {item.imageUrl && (
                <div className="w-16 h-11 rounded-md overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0">
                  <img
                    src={item.imageUrl}
                    alt={item.title || 'Award photo'}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <input
                type="text"
                value={item.imageUrl && !item.imageUrl.startsWith('data:') ? item.imageUrl : ''}
                onChange={(e) => updateItem(item.id, { imageUrl: e.target.value })}
                placeholder={
                  item.imageUrl?.startsWith('data:')
                    ? 'Using uploaded photo (paste URL to replace)'
                    : 'Paste certificate / award photo URL or upload'
                }
                className={`${inputClass} flex-1 min-w-[180px]`}
              />
              <label className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(item.id, e)}
                />
              </label>
              {item.imageUrl && (
                <button
                  type="button"
                  onClick={() => updateItem(item.id, { imageUrl: '' })}
                  className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- SOCIAL LINKS EDITOR -------------------- */

export function SocialsEditor({
  socials,
  onChange,
  onNotify,
}: {
  socials: SocialLink[];
  onChange: (next: SocialLink[]) => void;
  onNotify: (msg: string) => void;
}) {
  const addLink = () => {
    onChange([
      ...socials,
      {
        id: generateId('soc'),
        platform: 'website',
        label: 'Website',
        handle: '',
        url: 'https://',
        visible: true,
      },
    ]);
    onNotify('Added social link');
  };

  const updateLink = (id: string, patch: Partial<SocialLink>) => {
    onChange(socials.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeLink = (id: string) => {
    onChange(socials.filter((s) => s.id !== id));
    onNotify('Social link removed');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Manage your GitHub, YouTube, LinkedIn, Facebook, Instagram, X, and custom links.
        </p>
        <button
          type="button"
          onClick={addLink}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Link</span>
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] divide-y divide-zinc-200 dark:divide-zinc-800">
        {socials.map((social) => (
          <div
            key={social.id}
            className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-2">
              <label className={labelClass}>Platform</label>
              <div className="flex items-center gap-2">
                <SocialIcon
                  platform={social.platform}
                  className="w-4 h-4 text-zinc-600 dark:text-zinc-400 shrink-0"
                />
                <select
                  value={social.platform}
                  onChange={(e) =>
                    updateLink(social.id, { platform: e.target.value as SocialPlatform })
                  }
                  className={inputClass}
                >
                  <option value="github">GitHub</option>
                  <option value="youtube">YouTube</option>
                  <option value="linkedin">LinkedIn</option>
                  <option value="facebook">Facebook</option>
                  <option value="instagram">Instagram</option>
                  <option value="x">X / Twitter</option>
                  <option value="website">Website</option>
                </select>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Label</label>
              <input
                type="text"
                value={social.label}
                onChange={(e) => updateLink(social.id, { label: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Handle</label>
              <input
                type="text"
                value={social.handle}
                onChange={(e) => updateLink(social.id, { handle: e.target.value })}
                placeholder="@username"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-4">
              <label className={labelClass}>Profile URL</label>
              <input
                type="url"
                value={social.url}
                onChange={(e) => updateLink(social.id, { url: e.target.value })}
                placeholder="https://..."
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2 flex items-center justify-end gap-2 h-10">
              <button
                type="button"
                onClick={() => updateLink(social.id, { visible: !social.visible })}
                title={social.visible ? 'Hide link' : 'Show link'}
                className={`inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  social.visible
                    ? 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                    : 'border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-400'
                }`}
              >
                {social.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{social.visible ? 'Shown' : 'Hidden'}</span>
              </button>
              <button
                type="button"
                onClick={() => removeLink(social.id)}
                aria-label="Remove social link"
                className="p-2 rounded-lg text-zinc-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- RESUME & PDF EDITOR -------------------- */

export function ResumeEditor({
  data,
  onChangeResume,
  onNotify,
}: {
  data: PortfolioData;
  onChangeResume: (next: PortfolioData['resume']) => void;
  onNotify: (msg: string) => void;
}) {
  const { resume } = data;
  const [uploadError, setUploadError] = useState('');

  const handlePdfUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please upload a PDF file (.pdf).');
      e.target.value = '';
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setUploadError(
        'PDF is larger than 2.5 MB (browser storage limit). Compress it or use the built-in Resume Builder below.'
      );
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onChangeResume({
        ...resume,
        customPdf: {
          fileName: file.name,
          dataUrl: String(reader.result),
          sizeBytes: file.size,
          uploadedAt: new Date().toISOString(),
        },
      });
      onNotify(`Uploaded custom resume: ${file.name}`);
    };
    reader.onerror = () => setUploadError('Could not read the selected PDF.');
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addExperience = () => {
    const exp: ExperienceItem = {
      id: generateId('exp'),
      role: 'Software Engineer',
      company: '',
      location: 'Remote',
      period: '2026 — Present',
      highlights: ['Describe a measurable achievement or project outcome.'],
    };
    onChangeResume({ ...resume, experiences: [exp, ...resume.experiences] });
    onNotify('Added experience entry');
  };

  const updateExperience = (id: string, patch: Partial<ExperienceItem>) => {
    onChangeResume({
      ...resume,
      experiences: resume.experiences.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  };

  const removeExperience = (id: string) => {
    onChangeResume({
      ...resume,
      experiences: resume.experiences.filter((e) => e.id !== id),
    });
  };

  const addEducation = () => {
    const edu: EducationItem = {
      id: generateId('edu'),
      degree: '',
      institution: '',
      period: '',
      details: '',
    };
    onChangeResume({ ...resume, education: [...resume.education, edu] });
  };

  const updateEducation = (id: string, patch: Partial<EducationItem>) => {
    onChangeResume({
      ...resume,
      education: resume.education.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  };

  const removeEducation = (id: string) => {
    onChangeResume({
      ...resume,
      education: resume.education.filter((e) => e.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Custom PDF upload / Live Generator panel */}
      <div className={panelClass}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Downloadable PDF Resume
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Recruiters can download your uploaded PDF file, or an automatically formatted ATS-friendly PDF generated straight from your profile, skills, and experience below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                downloadResumePdf(data);
                onNotify('Downloading active resume PDF');
              }}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium accent-bg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Active PDF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                downloadGeneratedResumePdf(data);
                onNotify('Generated fresh PDF from dashboard edits');
              }}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Generate from Edits</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <div className="space-y-1.5">
            <label className={labelClass}>Download Filename (for auto-generated PDF)</label>
            <input
              type="text"
              value={resume.resumeFileName}
              onChange={(e) => onChangeResume({ ...resume, resumeFileName: e.target.value })}
              placeholder="Rahul_Kumar_Resume.pdf"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label className={labelClass}>Custom PDF File (optional, max 2.5 MB)</label>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{resume.customPdf ? 'Replace PDF' : 'Upload Custom PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={handlePdfUpload}
                />
              </label>

              {resume.customPdf && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeResume({ ...resume, customPdf: null });
                    onNotify('Switched back to live generated PDF');
                  }}
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Remove uploaded PDF
                </button>
              )}
            </div>
          </div>
        </div>

        {resume.customPdf ? (
          <div className="flex items-center gap-3 p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm">
            <FileText className="w-4 h-4 text-zinc-500 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {resume.customPdf.fileName}
              </p>
              <p className="text-xs text-zinc-500 font-mono">
                {formatBytes(resume.customPdf.sizeBytes)} · Served directly when recruiters click Download Resume PDF
              </p>
            </div>
          </div>
        ) : resume.bundledPdfUrl ? (
          <div className="flex items-center gap-3 p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm">
            <FileText className="w-4 h-4 text-zinc-500 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {resume.resumeFileName}
              </p>
              <p className="text-xs text-zinc-500 font-mono">
                Original attached resume PDF active · Upload a new PDF above to replace it
              </p>
            </div>
          </div>
        ) : null}

        {uploadError && (
          <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
            {uploadError}
          </p>
        )}

        <div>
          <label className={labelClass}>Resume Summary</label>
          <textarea
            rows={3}
            value={resume.summary}
            onChange={(e) => onChangeResume({ ...resume, summary: e.target.value })}
            className={textareaClass}
          />
        </div>
      </div>

      {/* Experience entries */}
      <div className={panelClass}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Work Experience
          </h3>
          <button
            type="button"
            onClick={addExperience}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Role</span>
          </button>
        </div>

        <div className="space-y-6">
          {resume.experiences.map((exp) => (
            <div
              key={exp.id}
              className="pt-5 border-t border-zinc-200 dark:border-zinc-800 space-y-4"
            >
              <div className="flex justify-between items-center">
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {exp.role || 'Role'} {exp.company ? `· ${exp.company}` : ''}
                </p>
                <button
                  type="button"
                  onClick={() => removeExperience(exp.id)}
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className={labelClass}>Role Title</label>
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Company</label>
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Location</label>
                  <input
                    type="text"
                    value={exp.location}
                    onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Period</label>
                  <input
                    type="text"
                    value={exp.period}
                    onChange={(e) => updateExperience(exp.id, { period: e.target.value })}
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Highlights (one bullet per line)</label>
                <textarea
                  rows={4}
                  value={exp.highlights.join('\n')}
                  onChange={(e) =>
                    updateExperience(exp.id, {
                      highlights: e.target.value.split('\n'),
                    })
                  }
                  className={textareaClass}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Education & Certifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={panelClass}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Education
            </h3>
            <button
              type="button"
              onClick={addEducation}
              className="inline-flex items-center gap-1 text-xs font-medium accent-text hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {resume.education.map((edu) => (
            <div
              key={edu.id}
              className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Degree</label>
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Institution</label>
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) => updateEducation(edu.id, { institution: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Period</label>
                  <input
                    type="text"
                    value={edu.period}
                    onChange={(e) => updateEducation(edu.id, { period: e.target.value })}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Details</label>
                  <input
                    type="text"
                    value={edu.details}
                    onChange={(e) => updateEducation(edu.id, { details: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeEducation(edu.id)}
                className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Remove education
              </button>
            </div>
          ))}
        </div>

        <div className={panelClass}>
          <h3 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Certifications
          </h3>
          <div>
            <label className={labelClass}>One certification per line</label>
            <textarea
              rows={6}
              value={resume.certifications.join('\n')}
              onChange={(e) =>
                onChangeResume({
                  ...resume,
                  certifications: e.target.value.split('\n'),
                })
              }
              className={textareaClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------- INBOX EDITOR -------------------- */

export function InboxPanel({
  messages,
  onToggleRead,
  onDelete,
  onClearAll,
}: {
  messages: ContactMessage[];
  onToggleRead: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const visible =
    filter === 'unread' ? messages.filter((m) => !m.read) : messages;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filter === 'all'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            All ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filter === 'unread'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Unread ({messages.filter((m) => !m.read).length})
          </button>
        </div>

        {messages.length > 0 && (
          confirmClear ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">Clear all messages?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="px-2.5 py-1.5 rounded-md font-medium text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1.5 rounded-md font-medium border border-zinc-300 dark:border-zinc-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-xs font-medium text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
            >
              Clear inbox
            </button>
          )
        )}
      </div>

      {visible.length === 0 ? (
        <div className={`${panelClass} py-14 text-center`}>
          <Mail className="w-6 h-6 text-zinc-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            {filter === 'unread' ? 'All caught up — no unread messages.' : 'No contact submissions yet.'}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Messages sent through your portfolio contact form will appear right here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((msg) => (
            <article
              key={msg.id}
              className={`p-5 sm:p-6 rounded-xl border transition-colors ${
                msg.read
                  ? 'bg-white dark:bg-[#111114] border-zinc-200 dark:border-zinc-800'
                  : 'bg-zinc-50 dark:bg-zinc-900/90 border-zinc-400 dark:border-zinc-600'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-zinc-200/80 dark:border-zinc-800">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {msg.subject}
                    </h4>
                    {!msg.read && (
                      <span className="text-xs font-medium accent-text">Unread</span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {msg.name} · {msg.email}
                  </p>
                </div>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                  {new Date(msg.createdAt).toLocaleString()}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                {msg.message}
              </p>

              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-4 text-xs font-medium">
                <a
                  href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                  className="accent-text hover:underline"
                >
                  Reply via Email
                </a>
                <button
                  type="button"
                  onClick={() => onToggleRead(msg.id)}
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 cursor-pointer"
                >
                  {msg.read ? 'Mark as unread' : 'Mark as read'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(msg.id)}
                  className="text-rose-600 dark:text-rose-400 hover:underline ml-auto cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
