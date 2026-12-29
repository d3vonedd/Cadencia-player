import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  Heart,
  ListEnd,
  ListFilter,
  ListPlus,
  MoreHorizontal,
  Play,
  Search,
  Shuffle,
  SkipForward,
  X,
} from 'lucide-react';
import { Album, AlbumSortKey, GridColumns, Song, ViewMode } from '@/src/types/music';
import { ArtworkImage } from '../ArtworkImage';
import { FloatingMenuPortal } from '../FloatingMenuPortal';
import { PlayingBars } from '../PlayingBars';
import { TrackMenu } from '../TrackMenu';
import { getGridColsClass, ViewModeToggle } from '../ViewModeToggle';
import { cn, formatDuration, formatReleaseDate, formatTotalDuration } from '@/src/utils/format';
import { DEFAULT_ARTIST_SEPARATORS, songHasAlbum, splitTagList } from '@/src/utils/multiTag';

type AlbumTrackSortKey = 'default' | 'date' | 'alpha';

interface AlbumsViewProps {
  albums: Album[];
  songs: Song[];
  selectedAlbumId: string | null;
  currentSongId: string;
  isPlaying: boolean;
  favoriteIds: string[];
  favoriteAlbumIds: string[];
  viewMode: ViewMode;
  gridColumns: GridColumns;
  multiArtistSupport?: boolean;
  artistSeparators?: string[];
  onViewModeChange: (mode: ViewMode) => void;
  onGridColumnsChange: (cols: GridColumns) => void;
  onSelectAlbum: (id: string | null) => void;
  onPlaySong: (song: Song, contextQueue?: Song[]) => void;
  onPlayNext: (song: Song) => void;
  onPlayAlbumNext: (albumSongs: Song[], albumTitle: string) => void;
  onAddAlbumToQueue: (albumSongs: Song[], albumTitle: string) => void;
  onAddAlbumToPlaylist: (album: Album, albumSongs: Song[]) => void;
  onShuffleQueue: (queue: Song[]) => void;
  onToggleFavorite: (songId: string) => void;
  onToggleFavoriteAlbum: (albumId: string) => void;
  onAddToPlaylist: (song: Song) => void;
  onGoToArtist: (artistId: string) => void;
  onDeleteSong: (song: Song) => void;
}

const SORT_OPTIONS: { id: AlbumSortKey; label: string }[] = [
  { id: 'alpha-asc', label: 'A–Z' },
  { id: 'alpha-desc', label: 'Z–A' },
  { id: 'date-desc', label: 'Más recientes' },
  { id: 'date-asc', label: 'Más antiguos' },
];

const TRACK_SORT_OPTIONS: { id: AlbumTrackSortKey; label: string }[] = [
  { id: 'default', label: 'Predeterminado' },
  { id: 'date', label: 'Por fecha' },
  { id: 'alpha', label: 'Alfabéticamente' },
];

export function AlbumsView({
  albums,
  songs,
  selectedAlbumId,
  currentSongId,
  isPlaying,
  favoriteIds,
  favoriteAlbumIds,
  viewMode,
  gridColumns,
  multiArtistSupport = true,
  artistSeparators = DEFAULT_ARTIST_SEPARATORS,
  onViewModeChange,
  onGridColumnsChange,
  onSelectAlbum,
  onPlaySong,
  onPlayNext,
  onPlayAlbumNext,
  onAddAlbumToQueue,
  onAddAlbumToPlaylist,
  onShuffleQueue,
  onToggleFavorite,
  onToggleFavoriteAlbum,
  onAddToPlaylist,
  onGoToArtist,
  onDeleteSong,
}: AlbumsViewProps) {
  const [sortKey, setSortKey] = useState<AlbumSortKey>('alpha-asc');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [trackSort, setTrackSort] = useState<AlbumTrackSortKey>('default');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [optionsMenuOpen, setOptionsMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const sortTriggerRef = useRef<HTMLButtonElement | null>(null);
  const optionsTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isFav = (id: string) => favoriteIds.includes(id);

  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery('');
    setTrackSort('default');
    setSortMenuOpen(false);
    setOptionsMenuOpen(false);
  }, [selectedAlbumId]);

  useEffect(() => {
    if (searchOpen) {
      const id = window.requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    }
  }, [searchOpen]);

  const sortedAlbums = useMemo(() => {
    return [...albums].sort((a, b) => {
      switch (sortKey) {
        case 'alpha-asc':
          return a.title.localeCompare(b.title, 'es');
        case 'alpha-desc':
          return b.title.localeCompare(a.title, 'es');
        case 'date-desc':
          return b.releaseDate.localeCompare(a.releaseDate);
        case 'date-asc':
          return a.releaseDate.localeCompare(b.releaseDate);
      }
    });
  }, [albums, sortKey]);

  const selectedAlbum = selectedAlbumId
    ? albums.find((a) => a.id === selectedAlbumId) ?? null
    : null;

  if (selectedAlbum) {
    const albumTracksDefault = songs
      .filter((s) =>
        songHasAlbum(s, selectedAlbum.id, selectedAlbum.title, multiArtistSupport)
      )
      .sort((a, b) => a.trackNumber - b.trackNumber);

    const albumArtistNames = splitTagList(
      selectedAlbum.artistName,
      multiArtistSupport,
      artistSeparators
    );

    const isAlbumFav = favoriteAlbumIds.includes(selectedAlbum.id);

    const sortedTracks = [...albumTracksDefault].sort((a, b) => {
      if (trackSort === 'alpha') {
        return a.title.localeCompare(b.title, 'es');
      }
      if (trackSort === 'date') {
        return (
          b.addedAt - a.addedAt ||
          b.year - a.year ||
          a.trackNumber - b.trackNumber
        );
      }
      return a.trackNumber - b.trackNumber;
    });

    const trimmedQuery = searchQuery.trim().toLowerCase();
    const visibleTracks = trimmedQuery
      ? sortedTracks.filter(
          (t) =>
            t.title.toLowerCase().includes(trimmedQuery) ||
            t.artistName.toLowerCase().includes(trimmedQuery)
        )
      : sortedTracks;

    const totalTracksLabel =
      albumTracksDefault.length === 1
        ? '1 canción'
        : `${albumTracksDefault.length} canciones`;

    return (
      <motion.div
        key={`album-${selectedAlbum.id}`}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -16 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-2xl space-y-6 pb-8"
      >
        {/* Top Action Bar: Back circle (left) + Search / Sort / Options capsule (right) */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectAlbum(null)}
            aria-label="Volver a álbumes"
            className="ui-glass-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="ui-glass-pill flex shrink-0 items-center rounded-full p-1">
            <button
              type="button"
              onClick={() => {
                setSortMenuOpen(false);
                setOptionsMenuOpen(false);
                setSearchOpen((prev) => {
                  const next = !prev;
                  if (!next) setSearchQuery('');
                  return next;
                });
              }}
              aria-label="Buscar en el álbum"
              aria-pressed={searchOpen}
              title="Buscar"
              className={cn(
                'flex h-9 w-10 items-center justify-center rounded-full transition-colors',
                searchOpen
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                  : 'text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
              )}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              ref={sortTriggerRef}
              type="button"
              onClick={() => {
                setOptionsMenuOpen(false);
                setSortMenuOpen((prev) => !prev);
              }}
              aria-label="Ordenar canciones"
              aria-expanded={sortMenuOpen}
              title="Ordenar"
              className={cn(
                'flex h-9 w-10 items-center justify-center rounded-full transition-colors',
                sortMenuOpen || trackSort !== 'default'
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                  : 'text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
              )}
            >
              <ListFilter className="h-[18px] w-[18px]" />
            </button>

            <button
              ref={optionsTriggerRef}
              type="button"
              onClick={() => {
                setSortMenuOpen(false);
                setOptionsMenuOpen((prev) => !prev);
              }}
              aria-label="Opciones del álbum"
              aria-expanded={optionsMenuOpen}
              title="Opciones"
              className={cn(
                'flex h-9 w-10 items-center justify-center rounded-full transition-colors',
                optionsMenuOpen
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                  : 'text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
              )}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>

        {/* Sort Floating Menu */}
        <FloatingMenuPortal
          open={sortMenuOpen}
          triggerRef={sortTriggerRef}
          onClose={() => setSortMenuOpen(false)}
          estimatedWidth={210}
          className="w-52 rounded-[22px]"
        >
          {TRACK_SORT_OPTIONS.map((opt) => {
            const selected = trackSort === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTrackSort(opt.id);
                  setSortMenuOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors',
                  selected
                    ? 'bg-[var(--md-primary-container)] font-semibold text-[var(--md-on-primary-container)]'
                    : 'font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
                )}
              >
                <span className="whitespace-nowrap">{opt.label}</span>
                {selected && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </FloatingMenuPortal>

        {/* Options Floating Menu */}
        <FloatingMenuPortal
          open={optionsMenuOpen}
          triggerRef={optionsTriggerRef}
          onClose={() => setOptionsMenuOpen(false)}
          estimatedWidth={240}
          className="w-60 rounded-[22px]"
        >
          <button
            type="button"
            disabled={albumTracksDefault.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onPlayAlbumNext(albumTracksDefault, selectedAlbum.title);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <SkipForward className="h-4 w-4 shrink-0 text-[var(--md-primary)]" />
            <span className="whitespace-nowrap">Reproducir a continuación</span>
          </button>

          <button
            type="button"
            disabled={albumTracksDefault.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onAddAlbumToQueue(albumTracksDefault, selectedAlbum.title);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <ListEnd className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
            <span className="whitespace-nowrap">Añadir a cola</span>
          </button>

          <button
            type="button"
            disabled={albumTracksDefault.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onAddAlbumToPlaylist(selectedAlbum, albumTracksDefault);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <ListPlus className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
            <span className="whitespace-nowrap">Añadir a playlist</span>
          </button>
        </FloatingMenuPortal>

        {/* Expandable In-Album Search Bar */}
        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              key="album-search-bar"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[var(--md-on-surface-variant)]" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar en este álbum..."
                  aria-label="Buscar canciones en este álbum"
                  className="ui-glass-pill w-full rounded-full py-2.5 pl-11 pr-10 text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/70 focus:outline-2 focus:outline-[var(--md-primary)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Centered Hero: Cover + Bold Title + Artist + Small Meta + Action Row */}
        <div className="flex flex-col items-center text-center">
          <ArtworkImage
            src={selectedAlbum.coverUrl}
            alt={selectedAlbum.title}
            palette={selectedAlbum.palette}
            cropBorder={selectedAlbum.cropBorder}
            className="aspect-square w-full max-w-[290px] rounded-[26px] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.34)] sm:max-w-[330px]"
          />

          <h1 className="font-display mt-6 max-w-md text-[26px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[30px]">
            {selectedAlbum.title}
          </h1>

          {albumArtistNames.length > 1 ? (
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[16px] font-medium text-[var(--md-on-surface)]/85">
              {albumArtistNames.map((artistName, index) => (
                <span key={artistName} className="inline-flex items-center">
                  {index > 0 && (
                    <span aria-hidden="true" className="mr-1.5 opacity-60">
                      ·
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onGoToArtist(artistName)}
                    className="transition-colors hover:text-[var(--md-primary)] hover:underline"
                  >
                    {artistName}
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onGoToArtist(selectedAlbum.artistId)}
              className="mt-1 text-[16px] font-medium text-[var(--md-on-surface)]/85 transition-colors hover:text-[var(--md-primary)] hover:underline"
            >
              {selectedAlbum.artistName}
            </button>
          )}

          <p className="mt-1.5 text-[12px] font-medium tabular-nums text-[var(--md-on-surface-variant)]">
            <span>{formatReleaseDate(selectedAlbum.releaseDate)}</span>
            <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
            <span>{totalTracksLabel}</span>
            <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
            <span>{formatTotalDuration(albumTracksDefault.map((t) => t.duration))}</span>
          </p>

          {/* Action Row: Shuffle (left) — Wide Play Pill (center) — Favorite (right) */}
          <div className="mt-6 flex w-full max-w-[420px] items-center gap-3">
            <button
              type="button"
              disabled={albumTracksDefault.length === 0}
              onClick={() => onShuffleQueue(albumTracksDefault)}
              aria-label="Reproducir álbum en aleatorio"
              title="Aleatorio"
              className="ui-glass-pill flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95 disabled:opacity-45"
            >
              <Shuffle className="h-5 w-5" />
            </button>

            <button
              type="button"
              disabled={albumTracksDefault.length === 0}
              onClick={() =>
                albumTracksDefault[0] && onPlaySong(albumTracksDefault[0], albumTracksDefault)
              }
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--md-primary)] px-6 text-[15px] font-semibold text-[var(--md-on-primary)] transition-transform active:scale-[0.98] disabled:opacity-45"
            >
              <Play className="h-[18px] w-[18px] translate-x-[1px] fill-current" />
              <span>Reproducir</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavoriteAlbum(selectedAlbum.id)}
              aria-label={isAlbumFav ? 'Quitar álbum de favoritos' : 'Marcar álbum como favorito'}
              aria-pressed={isAlbumFav}
              title={isAlbumFav ? 'Quitar de favoritos' : 'Favorito'}
              className={cn(
                'flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full transition-colors active:scale-95',
                isAlbumFav
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-primary)]'
                  : 'ui-glass-pill text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
              )}
            >
              <Heart className={cn('h-5 w-5', isAlbumFav && 'fill-current')} />
            </button>
          </div>
        </div>

        {/* Ordered / Filtered Tracklist */}
        <div className="space-y-1 pt-2">
          {visibleTracks.length === 0 ? (
            <div className="rounded-[24px] bg-[var(--md-surface-container-low)] px-6 py-10 text-center">
              <p className="text-sm font-medium text-[var(--md-on-surface-variant)]">
                {trimmedQuery
                  ? `No se encontraron canciones en este álbum para “${searchQuery.trim()}”.`
                  : 'Este álbum no tiene canciones disponibles.'}
              </p>
            </div>
          ) : (
            visibleTracks.map((track) => {
              const active = currentSongId === track.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onPlaySong(track, visibleTracks)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPlaySong(track, visibleTracks);
                    }
                  }}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-3 transition-colors',
                    active
                      ? 'bg-[var(--md-primary-container)]/65'
                      : 'hover:bg-[var(--md-surface-container)]'
                  )}
                >
                  <div className="flex w-7 shrink-0 items-center justify-center">
                    {active ? (
                      <PlayingBars isPlaying={isPlaying} />
                    ) : (
                      <span className="tabular-nums text-sm font-medium text-[var(--md-on-surface-variant)]">
                        {track.trackNumber}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'truncate text-[15px] font-semibold',
                        active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                      )}
                    >
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-[var(--md-on-surface-variant)]">
                      {track.artistName}
                    </p>
                  </div>
                  <span className="tabular-nums text-xs text-[var(--md-on-surface-variant)]">
                    {formatDuration(track.duration)}
                  </span>
                  <button
                    type="button"
                    aria-label={isFav(track.id) ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(track.id);
                    }}
                    className="hidden h-9 w-9 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] sm:flex"
                  >
                    <Heart
                      className={cn(
                        'h-4 w-4',
                        isFav(track.id) && 'fill-[var(--md-primary)] text-[var(--md-primary)]'
                      )}
                    />
                  </button>
                  <TrackMenu
                    song={track}
                    isFavorite={isFav(track.id)}
                    onPlay={() => onPlaySong(track, visibleTracks)}
                    onPlayNext={() => onPlayNext(track)}
                    onToggleFavorite={() => onToggleFavorite(track.id)}
                    onAddToPlaylist={() => onAddToPlaylist(track)}
                    onGoToArtist={() => onGoToArtist(track.artistId)}
                    onDeleteSong={() => onDeleteSong(track)}
                  />
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="albums-index"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 pb-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[38px]">
            Álbumes
          </h1>
          <p className="mt-1 text-sm tabular-nums text-[var(--md-on-surface-variant)]">
            {albums.length} álbumes ordenados por{' '}
            {sortKey.startsWith('alpha') ? 'orden alfabético' : 'fecha de lanzamiento'}
          </p>
        </div>

        <ViewModeToggle
          mode={viewMode}
          columns={gridColumns}
          onChangeMode={onViewModeChange}
          onChangeColumns={onGridColumnsChange}
          groupId="albums"
        />
      </div>

      {/* Sort Selector */}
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
                'whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-[13px] font-medium transition-colors',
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

      {viewMode === 'grid' ? (
        <div className={cn('grid', getGridColsClass(gridColumns))}>
          {sortedAlbums.map((album, idx) => {
            const trackCount = songs.filter((s) =>
              songHasAlbum(s, album.id, album.title, multiArtistSupport)
            ).length;
            const compact = gridColumns === 4;
            return (
              <motion.div
                key={album.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.035, duration: 0.24 }}
                onClick={() => onSelectAlbum(album.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAlbum(album.id);
                  }
                }}
                className={cn(
                  'group cursor-pointer bg-[var(--md-surface-container-low)] transition-colors hover:bg-[var(--md-surface-container)] focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
                  compact ? 'rounded-[18px] p-1.5 sm:rounded-[26px] sm:p-3' : 'rounded-[26px] p-2.5 sm:p-3'
                )}
              >
                <div className="relative">
                  <ArtworkImage
                    src={album.coverUrl}
                    alt={album.title}
                    palette={album.palette}
                    cropBorder={album.cropBorder}
                    className={cn(
                      'aspect-square w-full',
                      compact ? 'rounded-[13px] sm:rounded-[18px]' : 'rounded-[18px]'
                    )}
                    imgClassName="group-hover:scale-105"
                  />
                  <button
                    type="button"
                    aria-label={`Reproducir ${album.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      const tracks = songs.filter((s) =>
                        songHasAlbum(s, album.id, album.title, multiArtistSupport)
                      );
                      if (tracks[0]) onPlaySong(tracks[0], tracks);
                    }}
                    className={cn(
                      'absolute flex items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] opacity-0 shadow-md transition-all group-hover:opacity-100 group-hover:translate-y-0 translate-y-1',
                      compact
                        ? 'bottom-1.5 right-1.5 h-7 w-7 sm:bottom-2.5 sm:right-2.5 sm:h-10 sm:w-10'
                        : 'bottom-2.5 right-2.5 h-10 w-10'
                    )}
                  >
                    <Play className={cn(compact ? 'h-3 w-3 sm:h-4 sm:w-4' : 'h-4 w-4', 'translate-x-[1px] fill-current')} />
                  </button>
                </div>

                <h2
                  className={cn(
                    'font-display truncate font-semibold text-[var(--md-on-surface)]',
                    compact ? 'mt-2 text-[12px] sm:mt-3 sm:text-[15px]' : 'mt-3 text-[14px] sm:text-[15px]'
                  )}
                >
                  {album.title}
                </h2>
                <p
                  className={cn(
                    'mt-0.5 truncate text-[var(--md-on-surface-variant)]',
                    compact ? 'text-[10px] sm:text-xs' : 'text-xs'
                  )}
                >
                  {album.artistName}
                </p>
                <p
                  className={cn(
                    'mt-1 truncate tabular-nums text-[var(--md-on-surface-variant)]/80',
                    compact ? 'hidden sm:block text-[11px]' : 'text-[11px]'
                  )}
                >
                  {formatReleaseDate(album.releaseDate)} · {trackCount} temas
                </p>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-1.5">
          {sortedAlbums.map((album, idx) => {
            const albumSongs = songs.filter((s) =>
              songHasAlbum(s, album.id, album.title, multiArtistSupport)
            );
            return (
              <motion.div
                key={album.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.22 }}
                onClick={() => onSelectAlbum(album.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAlbum(album.id);
                  }
                }}
                className="group flex cursor-pointer items-center gap-4 rounded-[24px] bg-[var(--md-surface-container-low)] p-3 transition-colors hover:bg-[var(--md-surface-container)]"
              >
                <ArtworkImage
                  src={album.coverUrl}
                  alt={album.title}
                  palette={album.palette}
                  cropBorder={album.cropBorder}
                  className="h-16 w-16 shrink-0 rounded-[16px]"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display truncate text-[17px] font-semibold text-[var(--md-on-surface)]">
                    {album.title}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-[var(--md-on-surface-variant)]">
                    <span>{album.artistName}</span>
                    <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                    <span>{album.genre}</span>
                    <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                    <span className="tabular-nums">{formatReleaseDate(album.releaseDate)}</span>
                  </p>
                </div>
                <span className="hidden tabular-nums text-xs text-[var(--md-on-surface-variant)] sm:block">
                  {albumSongs.length} canciones ·{' '}
                  {formatTotalDuration(albumSongs.map((s) => s.duration))}
                </span>
                <button
                  type="button"
                  aria-label={`Reproducir ${album.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (albumSongs[0]) onPlaySong(albumSongs[0], albumSongs);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] transition-transform hover:brightness-95 active:scale-95"
                >
                  <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
