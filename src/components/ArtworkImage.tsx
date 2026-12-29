import { useState } from 'react';
import { Disc3 } from 'lucide-react';
import { PaletteKey } from '@/src/types/music';
import { PALETTES } from '@/src/data/palettes';
import { cn } from '@/src/utils/format';

interface ArtworkImageProps {
  src?: string;
  alt: string;
  palette?: PaletteKey;
  cropBorder?: boolean;
  className?: string;
  imgClassName?: string;
  onError?: () => void;
}

export function ArtworkImage({
  src,
  alt,
  palette = 'solsticio',
  cropBorder = false,
  className,
  imgClassName,
  onError,
}: ArtworkImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src) && failedSrc === src;
  const swatch = PALETTES[palette]?.swatch ?? '#9E4A2E';

  if (!src || failed) {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden select-none',
          className
        )}
        style={{
          background: `radial-gradient(circle at 25% 20%, ${swatch}55, transparent 65%), linear-gradient(135deg, ${swatch}28, ${swatch}10)`,
        }}
        aria-label={alt}
      >
        <Disc3
          className="h-2/5 w-2/5 opacity-60"
          style={{ color: swatch }}
          strokeWidth={1.5}
        />
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-[var(--md-surface-container-high)]', className)}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => {
          setFailedSrc(src);
          onError?.();
        }}
        className={cn(
          'h-full w-full object-cover transition-transform duration-500 ease-out',
          cropBorder && 'scale-[1.09]',
          imgClassName
        )}
      />
    </div>
  );
}
