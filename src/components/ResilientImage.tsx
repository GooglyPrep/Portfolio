import { useState } from 'react';
import { Layers } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  className?: string;
  containerClassName?: string;
}

export function ResilientImage({
  src,
  alt,
  fallbackTitle,
  fallbackSubtitle,
  className = 'w-full h-full object-cover',
  containerClassName = '',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-zinc-100 via-zinc-50 to-zinc-200/70 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800/70 text-zinc-700 dark:text-zinc-300 ${containerClassName}`}
      >
        <div className="mb-3 p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-700/80 bg-white/70 dark:bg-zinc-950/60">
          <Layers className="w-5 h-5 text-zinc-500 dark:text-zinc-400" strokeWidth={1.6} />
        </div>
        <span className="font-display text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 max-w-[22ch] text-balance">
          {fallbackTitle}
        </span>
        {fallbackSubtitle && (
          <span className="mt-1.5 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            {fallbackSubtitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${containerClassName}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    </div>
  );
}
