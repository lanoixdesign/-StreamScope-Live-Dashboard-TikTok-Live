import { useState } from 'react';
import { Gift, User } from 'lucide-react';

interface AvatarProps {
  src?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  type?: 'user' | 'gift';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

export function Avatar({ src, alt, size = 'sm', type = 'user' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  const initials = alt
    .replace(/^@/, '')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const sizeClass = SIZE_CLASSES[size];

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} shrink-0 flex items-center justify-center rounded-full border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-medium select-none`}
        aria-label={alt}
      >
        {type === 'gift' ? (
          <Gift className="w-4 h-4 text-amber-500" />
        ) : initials ? (
          <span>{initials}</span>
        ) : (
          <User className="w-4 h-4" />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 object-cover ${
        type === 'gift' ? 'rounded-lg bg-slate-100 dark:bg-slate-800/50 p-0.5' : 'rounded-full'
      } border border-slate-200/70 dark:border-white/10`}
    />
  );
}
