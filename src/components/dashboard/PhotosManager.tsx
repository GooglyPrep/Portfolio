import { ChangeEvent } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import { BUILT_IN_PORTRAIT, BUILT_IN_PROJECT_IMAGES } from '../../data/defaultPortfolio';
import { GalleryItem, PortfolioData } from '../../types/portfolio';
import { compressImageFile, generateId } from '../../utils/storage';
import { ResilientImage } from '../ResilientImage';

interface PhotosManagerProps {
  data: PortfolioData;
  onChangeData: (next: PortfolioData) => void;
  onNotify: (msg: string) => void;
}

const inputClass =
  'w-full h-10 px-3 rounded-lg text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:focus:outline-zinc-200';

const labelClass = 'block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1';

const panelClass =
  'p-5 sm:p-6 rounded-xl theme-surface border theme-border space-y-5';

export function PhotosManager({ data, onChangeData, onNotify }: PhotosManagerProps) {
  const { profile, gallery, projects, testimonials, appreciations } = data;

  const uploadTo = async (
    e: ChangeEvent<HTMLInputElement>,
    onDone: (dataUrl: string) => void,
    label: string,
    maxDim = 1100
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, maxDim, 0.82);
      onDone(dataUrl);
      onNotify(`${label} updated`);
    } catch {
      onNotify('Could not read that image file');
    }
    e.target.value = '';
  };

  const addGalleryPhoto = () => {
    const item: GalleryItem = {
      id: generateId('gal'),
      title: 'New Campus Moment',
      category: 'Workshop',
      year: String(new Date().getFullYear()),
      caption: 'Add a short note describing this session, keynote, or milestone.',
      imageUrl: BUILT_IN_PROJECT_IMAGES[1].url,
    };
    onChangeData({ ...data, gallery: [item, ...gallery] });
    onNotify('Added new gallery slot — upload your photo below');
  };

  const updateGalleryItem = (id: string, patch: Partial<GalleryItem>) => {
    onChangeData({
      ...data,
      gallery: gallery.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    });
  };

  const removeGalleryItem = (id: string) => {
    onChangeData({ ...data, gallery: gallery.filter((g) => g.id !== id) });
    onNotify('Gallery photo removed');
  };

  const moveGalleryItem = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= gallery.length) return;
    const copy = [...gallery];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChangeData({ ...data, gallery: copy });
  };

  return (
    <div className="space-y-6">
      {/* 1. Primary Feature Photographs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hero Portrait */}
        <div className={panelClass}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                Hero Portrait
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Displayed beside your headline at the top of the portfolio.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  uploadTo(
                    e,
                    (url) =>
                      onChangeData({ ...data, profile: { ...profile, portraitUrl: url } }),
                    'Hero portrait',
                    950
                  )
                }
              />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="w-28 h-36 rounded-xl overflow-hidden border theme-border shrink-0">
              <ResilientImage
                src={profile.portraitUrl}
                alt="Hero portrait preview"
                fallbackTitle={profile.fullName.slice(0, 2)}
                containerClassName="w-full h-full"
                className={`w-full h-full object-cover ${
                  profile.portraitPosition === 'center'
                    ? 'object-center'
                    : profile.portraitPosition === 'bottom'
                    ? 'object-bottom'
                    : 'object-top'
                }`}
              />
            </div>

            <div className="space-y-3 flex-1 w-full">
              <div>
                <label className={labelClass}>Crop Focus (keeps your face framed)</label>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 border theme-border">
                  {(['top', 'center', 'bottom'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        onChangeData({
                          ...data,
                          profile: { ...profile, portraitPosition: pos },
                        })
                      }
                      className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer ${
                        (profile.portraitPosition || 'top') === pos
                          ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelClass}>Or paste image URL</label>
                <input
                  type="text"
                  value={profile.portraitUrl.startsWith('data:') ? '' : profile.portraitUrl}
                  onChange={(e) =>
                    onChangeData({
                      ...data,
                      profile: { ...profile, portraitUrl: e.target.value },
                    })
                  }
                  placeholder={
                    profile.portraitUrl.startsWith('data:')
                      ? 'Using uploaded portrait (paste URL to replace)'
                      : 'https://...'
                  }
                  className={inputClass}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onChangeData({
                    ...data,
                    profile: { ...profile, portraitUrl: BUILT_IN_PORTRAIT, portraitPosition: 'top' },
                  });
                  onNotify('Restored default portrait');
                }}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline cursor-pointer"
              >
                Restore default portrait
              </button>
            </div>
          </div>
        </div>

        {/* About & Competencies Feature Photo */}
        <div className={panelClass}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                About & Skills Photo
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Editorial photograph featured beside your core competencies.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  uploadTo(
                    e,
                    (url) =>
                      onChangeData({ ...data, profile: { ...profile, aboutImageUrl: url } }),
                    'About section photo',
                    1100
                  )
                }
              />
            </label>
          </div>

          <div className="aspect-[16/9] rounded-xl overflow-hidden border theme-border">
            <ResilientImage
              src={profile.aboutImageUrl || ''}
              alt="About section feature preview"
              fallbackTitle="No About Photo Set"
              fallbackSubtitle="Upload a campus or teaching photo"
              containerClassName="w-full h-full"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={(profile.aboutImageUrl || '').startsWith('data:') ? '' : profile.aboutImageUrl || ''}
              onChange={(e) =>
                onChangeData({
                  ...data,
                  profile: { ...profile, aboutImageUrl: e.target.value },
                })
              }
              placeholder={
                (profile.aboutImageUrl || '').startsWith('data:')
                  ? 'Using uploaded photo (paste URL to replace)'
                  : 'Paste image URL or upload above'
              }
              className={inputClass}
            />
            {profile.aboutImageUrl && (
              <button
                type="button"
                onClick={() =>
                  onChangeData({ ...data, profile: { ...profile, aboutImageUrl: '' } })
                }
                className="text-xs font-medium text-zinc-500 hover:text-rose-600 shrink-0 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Moments & Gallery Manager */}
      <div className={panelClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Moments & Gallery ({gallery.length})
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Upload photos from your workshops, classrooms, conferences, and campus sessions. Visitors can click any photo to zoom fullscreen.
            </p>
          </div>
          <button
            type="button"
            onClick={addGalleryPhoto}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium accent-bg transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Gallery Photo</span>
          </button>
        </div>

        {gallery.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No gallery photos yet. Click “Add Gallery Photo” to showcase campus moments.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {gallery.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border theme-border overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-zinc-100 dark:bg-zinc-900">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackTitle={item.title}
                    containerClassName="w-full h-full"
                  />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-black/75 hover:bg-black text-white cursor-pointer backdrop-blur-sm">
                      <Upload className="w-3 h-3" />
                      <span>Replace</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          uploadTo(
                            e,
                            (url) => updateGalleryItem(item.id, { imageUrl: url }),
                            `Photo "${item.title}"`,
                            1100
                          )
                        }
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => moveGalleryItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move earlier"
                      className="p-1.5 rounded-lg bg-black/75 text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveGalleryItem(idx, 1)}
                      disabled={idx === gallery.length - 1}
                      aria-label="Move later"
                      className="p-1.5 rounded-lg bg-black/75 text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGalleryItem(item.id)}
                      aria-label="Delete photo"
                      className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-3 bg-white dark:bg-[#111114]">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Title</label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateGalleryItem(item.id, { title: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Year</label>
                      <input
                        type="text"
                        value={item.year}
                        onChange={(e) => updateGalleryItem(item.id, { year: e.target.value })}
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className={labelClass}>Category</label>
                      <input
                        type="text"
                        value={item.category}
                        onChange={(e) => updateGalleryItem(item.id, { category: e.target.value })}
                        placeholder="Workshop, Keynote..."
                        className={inputClass}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Caption</label>
                      <input
                        type="text"
                        value={item.caption}
                        onChange={(e) => updateGalleryItem(item.id, { caption: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Quick Replace Grid: Programs, References & Awards */}
      <div className={panelClass}>
        <div>
          <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            Program & Initiative Cover Photos
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Swap any cover photograph across your Programs section in one click.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {projects.map((p) => (
            <div key={p.id} className="space-y-1.5">
              <div className="relative aspect-[4/3] rounded-lg overflow-hidden border theme-border group">
                <ResilientImage
                  src={p.imageUrl}
                  alt={p.title}
                  fallbackTitle={p.title.slice(0, 12)}
                  containerClassName="w-full h-full"
                />
                <label className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center gap-1 text-xs font-medium text-white cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Change</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      uploadTo(
                        e,
                        (url) =>
                          onChangeData({
                            ...data,
                            projects: projects.map((item) =>
                              item.id === p.id ? { ...item, imageUrl: url } : item
                            ),
                          }),
                        `Cover for "${p.title}"`,
                        1000
                      )
                    }
                  />
                </label>
              </div>
              <p className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate">
                {p.title}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Reference Portraits & Award Photos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={panelClass}>
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Reference & Testimonial Avatars
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Optional headshots shown beside each reference card.
            </p>
          </div>
          <div className="space-y-3">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 py-2 border-b theme-border last:border-b-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden border theme-border bg-zinc-100 dark:bg-zinc-900 shrink-0 flex items-center justify-center text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                    {t.avatarUrl ? (
                      <img
                        src={t.avatarUrl}
                        alt={t.author}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      (t.author || '?')
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')
                        .toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {t.author || 'Unnamed Reference'}
                    </p>
                    <p className="text-xs text-zinc-500 truncate">{t.company}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border theme-border hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>{t.avatarUrl ? 'Replace' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        uploadTo(
                          e,
                          (url) =>
                            onChangeData({
                              ...data,
                              testimonials: testimonials.map((item) =>
                                item.id === t.id ? { ...item, avatarUrl: url } : item
                              ),
                            }),
                          `Avatar for "${t.author}"`,
                          400
                        )
                      }
                    />
                  </label>
                  {t.avatarUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeData({
                          ...data,
                          testimonials: testimonials.map((item) =>
                            item.id === t.id ? { ...item, avatarUrl: '' } : item
                          ),
                        })
                      }
                      className="text-xs text-zinc-400 hover:text-rose-600 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={panelClass}>
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Award & Appreciation Photos
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Upload certificates, trophy snapshots, or stage photographs.
            </p>
          </div>
          <div className="space-y-3">
            {appreciations.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 py-2 border-b theme-border last:border-b-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-10 rounded-md overflow-hidden border theme-border bg-zinc-100 dark:bg-zinc-900 shrink-0 flex items-center justify-center text-[10px] font-mono text-zinc-400">
                    {a.imageUrl ? (
                      <img
                        src={a.imageUrl}
                        alt={a.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      'None'
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {a.title || 'Untitled Award'}
                    </p>
                    <p className="text-xs text-zinc-500 truncate">
                      {a.issuer} · {a.year}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border theme-border hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>{a.imageUrl ? 'Replace' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        uploadTo(
                          e,
                          (url) =>
                            onChangeData({
                              ...data,
                              appreciations: appreciations.map((item) =>
                                item.id === a.id ? { ...item, imageUrl: url } : item
                              ),
                            }),
                          `Photo for "${a.title}"`,
                          900
                        )
                      }
                    />
                  </label>
                  {a.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeData({
                          ...data,
                          appreciations: appreciations.map((item) =>
                            item.id === a.id ? { ...item, imageUrl: '' } : item
                          ),
                        })
                      }
                      className="text-xs text-zinc-400 hover:text-rose-600 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
