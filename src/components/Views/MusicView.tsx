import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpDown, Heart, Loader2, Pause, Play, Upload } from 'lucide-react';
import { GridColumns, Song, SongSortKey, ViewMode } from '@/src/types/music';
import { ArtworkImage } from '../ArtworkImage';
import { PlayingBars } from '../PlayingBars';
import { TrackMenu } from '../TrackMenu';
import { getGridColsClass, ViewModeToggle } from '../ViewModeToggle';
import { cn, formatDuration } from '@/src/utils/format';

interface MusicViewProps {
  songs: Song[];
  currentSongId: string;
  isPlaying: boolean;
  playCounts: Record<string, number>;
  favoriteIds: string[];
  viewMode: ViewMode;
  gridColumns: GridColumns;
  onViewModeChange: (mode: ViewMode) => void;
  onGridColumnsChange: (cols: GridColumns) => void;
  onPlaySong: (song: Song, contextQueue?: Song[]) => void;
  onPlayNext: (song: Song) => void;
  onToggleFavorite: (songId: string) => void;
  onAddToPlaylist: (song: Song) => void;
  onGoToAlbum: (albumId: string) => void;
  onGoToArtist: (artistId: string) => void;
  onDeleteSong: (song: Song) => void;
  onUploadLocalFiles: (files: FileList) => void;
  isImporting?: boolean;
}

const SORT_OPTIONS: { id: SongSortKey; label: string }[] = [
  { id: 'title', label: 'Título (A–Z)' },
  { id: 'artist', label: 'Artista' },
  { id: 'plays', label: 'Más escuchadas' },
  { id: 'duration', label: 'Duración' },
  { id: 'recent', label: 'Añadidas' },
];

export function MusicView({
  songs,
  currentSongId,
  isPlaying,
  playCounts,
  favoriteIds,
  viewMode,
  gridColumns,
  onViewModeChange,
  onGridColumnsChange,
  onPlaySong,
  onPlayNext,
  onToggleFavorite,
  onAddToPlaylist,
  onGoToAlbum,
  onGoToArtist,
  onDeleteSong,
  onUploadLocalFiles,
  isImporting = false,
}: MusicViewProps) {
  const [sortKey, setSortKey] = useState<SongSortKey>('title');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredSongs = useMemo(() => {
    return [...songs].sort((a, b) => {
      switch (sortKey) {
        case 'title':
          return a.title.localeCompare(b.title, 'es');
        case 'artist':
          return (
            a.artistName.localeCompare(b.artistName, 'es') ||
            a.title.localeCompare(b.title, 'es')
          );
        case 'plays':
          return (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0);
        case 'duration':
          return b.duration - a.duration;
        case 'recent':
          return b.addedAt - a.addedAt;
      }
    });
  }, [songs, sortKey, playCounts]);

  const isFav = (id: string) => favoriteIds.includes(id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 pb-8"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[38px]">
            Música
          </h1>
          <p className="mt-1 text-sm tabular-nums text-[var(--md-on-surface-variant)]">
            {filteredSongs.length}{' '}
            {filteredSongs.length === 1 ? 'canción disponible' : 'canciones disponibles'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.aac,.flac,.ogg,.opus,.wav,.aiff,.webm,.lrc,.txt"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadLocalFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            className="ui-glass-pill inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] disabled:opacity-60"
          >
            {isImporting ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 shrink-0" />
            )}
            <span className="whitespace-nowrap">
              {isImporting ? 'Importando...' : 'Subir audio'}
            </span>
          </button>
          <ViewModeToggle
            mode={viewMode}
            columns={gridColumns}
            onChangeMode={onViewModeChange}
            onChangeColumns={onGridColumnsChange}
            groupId="music"
          />
        </div>
      </div>

      {/* Sort Controls */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        <ArrowUpDown className="mr-1 h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
        {SORT_OPTIONS.map((opt) => {
          const active = sortKey === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortKey(opt.id)}
              className={cn(
                'relative whitespace-nowrap shrink-0 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors',
                active
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] font-semibold'
                  : 'ui-glass-pill-soft text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]'
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredSongs.length === 0 ? (
        <div className="rounded-[28px] bg-[var(--md-surface-container-low)] px-6 py-16 text-center">
          <p className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
            No hay canciones en tu biblioteca
          </p>
          <p className="mt-1 text-sm text-[var(--md-on-surface-variant)]">
            Sube archivos de audio para empezar a escuchar tu música.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* List View */
        <div className="space-y-1">
          {filteredSongs.map((song, idx) => {
            const active = currentSongId === song.id;
            const plays = playCounts[song.id] ?? 0;
            return (
              <motion.div
                key={song.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.02, 0.2) }}
                onClick={() => onPlaySong(song, filteredSongs)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlaySong(song, filteredSongs);
                  }
                }}
                className={cn(
                  'group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
                  active
                    ? 'bg-[var(--md-primary-container)]/65'
                    : 'hover:bg-[var(--md-surface-container)]'
                )}
              >
                <div className="relative shrink-0">
                  <ArtworkImage
                    src={song.coverUrl}
                    alt={song.title}
                    palette={song.palette}
                    cropBorder={song.cropBorder}
                    className="h-12 w-12 rounded-xl"
                  />
                  {active && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/45">
                      <PlayingBars isPlaying={isPlaying} colorClass="bg-white" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'truncate text-[15px] font-semibold',
                      active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                    )}
                  >
                    {song.title}
                  </p>
                  <p className="truncate text-[13px] text-[var(--md-on-surface-variant)]">
                    <span>{song.artistName}</span>
                    <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                    <span>{song.albumTitle}</span>
                  </p>
                </div>

                <span className="hidden w-24 shrink-0 text-right tabular-nums text-xs text-[var(--md-on-surface-variant)] lg:block">
                  {plays} reprod.
                </span>

                <span className="hidden w-12 shrink-0 text-right tabular-nums text-[13px] text-[var(--md-on-surface-variant)] sm:block">
                  {formatDuration(song.duration)}
                </span>

                <button
                  type="button"
                  aria-label={isFav(song.id) ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(song.id);
                  }}
                  className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-highest)] sm:flex"
                >
                  <Heart
                    className={cn(
                      'h-4 w-4',
                      isFav(song.id) && 'fill-[var(--md-primary)] text-[var(--md-primary)]'
                    )}
                  />
                </button>

                <TrackMenu
                  song={song}
                  isFavorite={isFav(song.id)}
                  onPlay={() => onPlaySong(song, filteredSongs)}
                  onPlayNext={() => onPlayNext(song)}
                  onToggleFavorite={() => onToggleFavorite(song.id)}
                  onAddToPlaylist={() => onAddToPlaylist(song)}
                  onGoToAlbum={() => onGoToAlbum(song.albumId)}
                  onGoToArtist={() => onGoToArtist(song.artistId)}
                  onDeleteSong={() => onDeleteSong(song)}
                />
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* Grid View */
        <div className={cn('grid', getGridColsClass(gridColumns))}>
          {filteredSongs.map((song, idx) => {
            const active = currentSongId === song.id;
            const compact = gridColumns === 4;
            const medium = gridColumns === 3;
            return (
              <motion.div
                key={song.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22, delay: Math.min(idx * 0.025, 0.2) }}
                onClick={() => onPlaySong(song, filteredSongs)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlaySong(song, filteredSongs);
                  }
                }}
                className={cn(
                  'group cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
                  compact
                    ? 'rounded-[18px] p-1.5 sm:rounded-[24px] sm:p-2.5'
                    : medium
                      ? 'rounded-[22px] p-2 sm:rounded-[26px] sm:p-2.5'
                      : 'rounded-[26px] p-2.5',
                  active
                    ? 'bg-[var(--md-primary-container)]/60'
                    : 'bg-[var(--md-surface-container-low)] hover:bg-[var(--md-surface-container)]'
                )}
              >
                <div className="relative">
                  <ArtworkImage
                    src={song.coverUrl}
                    alt={song.title}
                    palette={song.palette}
                    cropBorder={song.cropBorder}
                    className={cn(
                      'aspect-square w-full',
                      compact ? 'rounded-[13px] sm:rounded-[18px]' : 'rounded-[18px]'
                    )}
                    imgClassName="group-hover:scale-105"
                  />
                  <span
                    className={cn(
                      'absolute flex items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] shadow-md transition-all',
                      compact
                        ? 'bottom-1.5 right-1.5 h-7 w-7 sm:bottom-2.5 sm:right-2.5 sm:h-10 sm:w-10'
                        : 'bottom-2.5 right-2.5 h-10 w-10',
                      active
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                    )}
                  >
                    {active && isPlaying ? (
                      <Pause className={cn(compact ? 'h-3 w-3 sm:h-4 sm:w-4' : 'h-4 w-4', 'fill-current')} />
                    ) : (
                      <Play className={cn(compact ? 'h-3 w-3 sm:h-4 sm:w-4' : 'h-4 w-4', 'translate-x-[1px] fill-current')} />
                    )}
                  </span>
                </div>

                <div className={cn('flex items-start justify-between gap-1 px-0.5', compact ? 'mt-2 sm:mt-3' : 'mt-3')}>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'truncate font-semibold leading-snug',
                        compact ? 'text-[12px] sm:text-[14px]' : 'text-[14px]',
                        active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                      )}
                    >
                      {song.title}
                    </p>
                    <p className={cn('mt-0.5 truncate text-[var(--md-on-surface-variant)]', compact ? 'text-[10px] sm:text-[12px]' : 'text-[12px]')}>
                      {song.artistName}
                    </p>
                  </div>
                  <TrackMenu
                    song={song}
                    isFavorite={isFav(song.id)}
                    onPlay={() => onPlaySong(song, filteredSongs)}
                    onPlayNext={() => onPlayNext(song)}
                    onToggleFavorite={() => onToggleFavorite(song.id)}
                    onAddToPlaylist={() => onAddToPlaylist(song)}
                    onGoToAlbum={() => onGoToAlbum(song.albumId)}
                    onGoToArtist={() => onGoToArtist(song.artistId)}
                    onDeleteSong={() => onDeleteSong(song)}
                    className={cn(compact ? '-mr-2.5 -mt-1.5 scale-90 sm:-mr-2 sm:-mt-1 sm:scale-100' : '-mr-2 -mt-1')}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
