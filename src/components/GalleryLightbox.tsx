import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryItem } from '../types/portfolio';
import { ResilientImage } from './ResilientImage';

interface GalleryLightboxProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onChangeIndex: (index: number | null) => void;
}

export function GalleryLightbox({
  items,
  activeIndex,
  onChangeIndex,
}: GalleryLightboxProps) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const current = isOpen ? items[activeIndex!] : null;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onChangeIndex(null);
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        onChangeIndex((activeIndex + 1) % items.length);
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, activeIndex, items.length, onChangeIndex]);

  if (!current || activeIndex === null) return null;

  const goPrev = () => onChangeIndex((activeIndex - 1 + items.length) % items.length);
  const goNext = () => onChangeIndex((activeIndex + 1) % items.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      className="fixed inset-0 z-50 flex flex-col justify-center items-center p-4 sm:p-8 bg-zinc-950/90 backdrop-blur-md"
      onClick={() => onChangeIndex(null)}
    >
      {/* Top control bar */}
      <div
        className="w-full max-w-5xl flex items-center justify-between text-zinc-200 pb-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-mono tabular-nums text-zinc-400">
          {activeIndex + 1} / {items.length}
          <span aria-hidden="true"> · </span>
          <span>{current.category}</span>
          {current.year ? ` · ${current.year}` : ''}
        </p>
        <button
          type="button"
          onClick={() => onChangeIndex(null)}
          aria-label="Close photo viewer"
          className="h-10 w-10 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main image stage */}
      <div
        className="relative w-full max-w-5xl flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {items.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous photo"
            className="absolute left-2 sm:-left-14 z-10 h-10 w-10 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="w-full max-h-[70vh] rounded-2xl overflow-hidden border border-white/10 bg-zinc-900 flex items-center justify-center">
          <ResilientImage
            src={current.imageUrl}
            alt={current.title}
            fallbackTitle={current.title}
            fallbackSubtitle={`${current.category} · ${current.year}`}
            containerClassName="w-full h-full max-h-[70vh]"
            className="w-full max-h-[70vh] object-contain"
          />
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next photo"
            className="absolute right-2 sm:-right-14 z-10 h-10 w-10 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Caption footer */}
      <div
        className="w-full max-w-3xl text-center pt-5 space-y-1"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-xl font-semibold text-white">
          {current.title}
        </h3>
        {current.caption && (
          <p className="text-sm text-zinc-300 leading-relaxed">
            {current.caption}
          </p>
        )}
      </div>
    </div>
  );
}
