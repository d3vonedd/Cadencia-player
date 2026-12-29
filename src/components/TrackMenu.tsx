import { useRef, useState } from 'react';
import {
  Disc3,
  Heart,
  ListPlus,
  MoreVertical,
  Play,
  SkipForward,
  Trash2,
  UserRound,
} from 'lucide-react';
import { Song } from '@/src/types/music';
import { FloatingMenuPortal } from './FloatingMenuPortal';
import { cn } from '@/src/utils/format';

interface TrackMenuProps {
  song: Song;
  isFavorite: boolean;
  onPlay: () => void;
  onPlayNext: () => void;
  onToggleFavorite: () => void;
  onAddToPlaylist: () => void;
  onGoToAlbum?: () => void;
  onGoToArtist?: () => void;
  onRemoveFromPlaylist?: () => void;
  onDeleteSong?: () => void;
  className?: string;
}

export function TrackMenu({
  song,
  isFavorite,
  onPlay,
  onPlayNext,
  onToggleFavorite,
  onAddToPlaylist,
  onGoToAlbum,
  onGoToArtist,
  onRemoveFromPlaylist,
  onDeleteSong,
  className,
}: TrackMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const act = (fn?: () => void) => {
    setOpen(false);
    fn?.();
  };

  return (
    <div
      className={cn('relative inline-flex', className)}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Opciones para ${song.title}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
          open && 'bg-[var(--md-surface-container-highest)] text-[var(--md-on-surface)]'
        )}
      >
        <MoreVertical className="h-[18px] w-[18px]" />
      </button>

      <FloatingMenuPortal
        open={open}
        triggerRef={triggerRef}
        onClose={() => setOpen(false)}
        estimatedWidth={228}
        className="w-56 rounded-2xl"
      >
        <button
          type="button"
          onClick={() => act(onPlay)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
        >
          <Play className="h-4 w-4 shrink-0 text-[var(--md-primary)]" />
          <span className="whitespace-nowrap">Reproducir ahora</span>
        </button>
        <button
          type="button"
          onClick={() => act(onPlayNext)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
        >
          <SkipForward className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
          <span className="whitespace-nowrap">Siguiente en la cola</span>
        </button>
        <button
          type="button"
          onClick={() => act(onToggleFavorite)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
        >
          <Heart
            className={cn(
              'h-4 w-4 shrink-0',
              isFavorite
                ? 'fill-[var(--md-primary)] text-[var(--md-primary)]'
                : 'text-[var(--md-on-surface-variant)]'
            )}
          />
          <span className="whitespace-nowrap">
            {isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => act(onAddToPlaylist)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
        >
          <ListPlus className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
          <span className="whitespace-nowrap">Añadir a playlist</span>
        </button>

        {(onGoToAlbum || onGoToArtist || onRemoveFromPlaylist || onDeleteSong) && (
          <div className="my-1 h-px bg-[var(--md-outline-variant)]/40" />
        )}

        {onGoToAlbum && (
          <button
            type="button"
            onClick={() => act(onGoToAlbum)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]"
          >
            <Disc3 className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Ver álbum</span>
          </button>
        )}
        {onGoToArtist && (
          <button
            type="button"
            onClick={() => act(onGoToArtist)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]"
          >
            <UserRound className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Ver artista</span>
          </button>
        )}
        {onRemoveFromPlaylist && (
          <button
            type="button"
            onClick={() => act(onRemoveFromPlaylist)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]"
          >
            <span className="whitespace-nowrap pl-7">Quitar de esta playlist</span>
          </button>
        )}
        {onDeleteSong && (
          <button
            type="button"
            onClick={() => act(onDeleteSong)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">Eliminar canción</span>
          </button>
        )}
      </FloatingMenuPortal>
    </div>
  );
}
