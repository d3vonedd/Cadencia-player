import { motion } from 'framer-motion';
import { Heart, Pause, Play, SkipForward } from 'lucide-react';
import { Song } from '@/src/types/music';
import { ArtworkImage } from './ArtworkImage';
import { cn } from '@/src/utils/format';

interface MiniPlayerProps {
  song: Song;
  isPlaying: boolean;
  isFavorite: boolean;
  onExpand: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onToggleFavorite: () => void;
}

export function MiniPlayer({
  song,
  isPlaying,
  isFavorite,
  onExpand,
  onTogglePlay,
  onNext,
  onToggleFavorite,
}: MiniPlayerProps) {

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className="ui-glass-mini pointer-events-auto relative mx-auto w-full max-w-[460px] overflow-hidden rounded-full border md-theme-transition"
    >
      <div className="flex items-center gap-3 px-2 py-1.5">
        <button
          type="button"
          onClick={onExpand}
          aria-label={`Abrir reproductor para ${song.title}`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-full text-left focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]"
        >
          <motion.div
            animate={{ scale: isPlaying ? 1 : 0.92 }}
            transition={{ type: 'spring', stiffness: 350, damping: 24 }}
            className="shrink-0"
          >
            <ArtworkImage
              src={song.coverUrl}
              alt={`Portada de ${song.albumTitle}`}
              palette={song.palette}
              cropBorder={song.cropBorder}
              className="h-11 w-11 rounded-full shadow-sm"
            />
          </motion.div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold leading-tight text-[var(--md-on-secondary-container)]">
              {song.title}
            </p>
            <p className="mt-0.5 truncate text-[12px] leading-tight text-[var(--md-on-secondary-container)]/72">
              {song.artistName}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-0.5 pr-0.5">
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
            className="hidden h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-secondary-container)]/80 transition-colors hover:bg-black/5 dark:hover:bg-white/10 sm:flex"
          >
            <Heart
              className={cn(
                'h-[18px] w-[18px]',
                isFavorite && 'fill-[var(--md-primary)] text-[var(--md-primary)]'
              )}
            />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] transition-transform active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-[18px] w-[18px] fill-current" />
            ) : (
              <Play className="h-[18px] w-[18px] translate-x-[1px] fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Siguiente canción"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-secondary-container)] transition-colors hover:bg-black/5 dark:hover:bg-white/10 active:scale-95"
          >
            <SkipForward className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
