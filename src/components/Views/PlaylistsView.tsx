import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  Flame,
  Heart,
  ListEnd,
  ListFilter,
  ListMusic,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Search,
  Shuffle,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { GridColumns, Playlist, Song, ViewMode } from '@/src/types/music';
import { PALETTES } from '@/src/data/palettes';
import { ArtworkImage } from '../ArtworkImage';
import { FloatingMenuPortal } from '../FloatingMenuPortal';
import { PlayingBars } from '../PlayingBars';
import { TrackMenu } from '../TrackMenu';
import { getGridColsClass, ViewModeToggle } from '../ViewModeToggle';
import { cn, formatDuration, formatTotalDuration } from '@/src/utils/format';

type PlaylistTrackSortKey = 'default' | 'date' | 'alpha';

const TRACK_SORT_OPTIONS: { id: PlaylistTrackSortKey; label: string }[] = [
  { id: 'default', label: 'Predeterminado' },
  { id: 'date', label: 'Por fecha' },
  { id: 'alpha', label: 'Alfabéticamente' },
];

interface PlaylistsViewProps {
  playlists: Playlist[];
  songs: Song[];
  selectedPlaylistId: string | null;
  currentSongId: string;
  isPlaying: boolean;
  favoriteIds: string[];
  favoritePlaylistIds: string[];
  playCounts: Record<string, number>;
  viewMode: ViewMode;
  gridColumns: GridColumns;
  onViewModeChange: (mode: ViewMode) => void;
  onGridColumnsChange: (cols: GridColumns) => void;
  getPlaylistSongs: (playlist: Playlist) => Song[];
  onSelectPlaylist: (id: string | null) => void;
  onOpenCreateModal: () => void;
  onOpenEditModal: (playlist: Playlist) => void;
  onOpenAddSongsModal: (playlist: Playlist) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveSongFromPlaylist: (playlistId: string, songId: string) => void;
  onPlaySong: (song: Song, contextQueue?: Song[]) => void;
  onPlayNext: (song: Song) => void;
  onPlayPlaylistNext: (playlistSongs: Song[], playlistName: string) => void;
  onAddPlaylistToQueue: (playlistSongs: Song[], playlistName: string) => void;
  onShuffleQueue: (queue: Song[]) => void;
  onToggleFavorite: (songId: string) => void;
  onToggleFavoritePlaylist: (playlistId: string) => void;
  onAddToPlaylist: (song: Song) => void;
  onGoToAlbum: (albumId: string) => void;
  onGoToArtist: (artistId: string) => void;
  onDeleteSong: (song: Song) => void;
}

function PlaylistCover({
  playlist,
  items,
  sizeClass,
}: {
  playlist: Playlist;
  items: Song[];
  sizeClass: string;
}) {
  const swatch = PALETTES[playlist.palette]?.swatch ?? '#9E4A2E';

  if (playlist.smartKind === 'favorites') {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden rounded-[22px]',
          sizeClass
        )}
        style={{
          background: 'linear-gradient(135deg, #B84A39 0%, #8C314E 100%)',
        }}
      >
        <Heart className="h-2/5 w-2/5 fill-white/95 text-white/95" />
      </div>
    );
  }

  if (playlist.smartKind === 'most-played') {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden rounded-[22px]',
          sizeClass
        )}
        style={{
          background: 'linear-gradient(135deg, #4B3C78 0%, #264F73 100%)',
        }}
      >
        <Flame className="h-2/5 w-2/5 text-white/95" strokeWidth={1.9} />
      </div>
    );
  }

  const uniqueCovers = items.slice(0, 4);
  if (uniqueCovers.length >= 4) {
    return (
      <div className={cn('grid grid-cols-2 grid-rows-2 overflow-hidden rounded-[22px]', sizeClass)}>
        {uniqueCovers.map((s) => (
          <ArtworkImage
            key={s.id}
            src={s.coverUrl}
            alt={s.title}
            palette={s.palette}
            cropBorder={s.cropBorder}
            className="h-full w-full"
          />
        ))}
      </div>
    );
  }

  if (uniqueCovers.length > 0) {
    return (
      <ArtworkImage
        src={uniqueCovers[0].coverUrl}
        alt={playlist.name}
        palette={playlist.palette}
        cropBorder={uniqueCovers[0].cropBorder}
        className={cn('rounded-[22px]', sizeClass)}
      />
    );
  }

  return (
    <div
      className={cn(
        'relative flex items-center justify-center overflow-hidden rounded-[22px]',
        sizeClass
      )}
      style={{
        background: `linear-gradient(135deg, ${swatch}DD 0%, ${swatch}88 100%)`,
      }}
    >
      <ListMusic className="h-2/5 w-2/5 text-white/90" strokeWidth={1.7} />
    </div>
  );
}

export function PlaylistsView({
  playlists,
  selectedPlaylistId,
  currentSongId,
  isPlaying,
  favoriteIds,
  favoritePlaylistIds,
  playCounts,
  viewMode,
  gridColumns,
  onViewModeChange,
  onGridColumnsChange,
  getPlaylistSongs,
  onSelectPlaylist,
  onOpenCreateModal,
  onOpenEditModal,
  onOpenAddSongsModal,
  onDeletePlaylist,
  onRemoveSongFromPlaylist,
  onPlaySong,
  onPlayNext,
  onPlayPlaylistNext,
  onAddPlaylistToQueue,
  onShuffleQueue,
  onToggleFavorite,
  onToggleFavoritePlaylist,
  onAddToPlaylist,
  onGoToAlbum,
  onGoToArtist,
  onDeleteSong,
}: PlaylistsViewProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [trackSort, setTrackSort] = useState<PlaylistTrackSortKey>('default');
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
  }, [selectedPlaylistId]);

  useEffect(() => {
    if (searchOpen) {
      const id = window.requestAnimationFrame(() => searchInputRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    }
  }, [searchOpen]);

  const selectedPlaylist = selectedPlaylistId
    ? playlists.find((p) => p.id === selectedPlaylistId) ?? null
    : null;

  if (selectedPlaylist) {
    const itemsDefault = getPlaylistSongs(selectedPlaylist);
    const isPlaylistFav = favoritePlaylistIds.includes(selectedPlaylist.id);

    const sortedTracks = [...itemsDefault].sort((a, b) => {
      if (trackSort === 'alpha') {
        return a.title.localeCompare(b.title, 'es');
      }
      if (trackSort === 'date') {
        return b.addedAt - a.addedAt || b.year - a.year;
      }
      return 0;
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
      itemsDefault.length === 1 ? '1 canción' : `${itemsDefault.length} canciones`;

    return (
      <motion.div
        key={`pl-${selectedPlaylist.id}`}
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
            onClick={() => onSelectPlaylist(null)}
            aria-label="Volver a playlists"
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
              aria-label="Buscar en la playlist"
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
              aria-label="Opciones de la playlist"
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
            disabled={itemsDefault.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onPlayPlaylistNext(itemsDefault, selectedPlaylist.name);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <SkipForward className="h-4 w-4 shrink-0 text-[var(--md-primary)]" />
            <span className="whitespace-nowrap">Reproducir a continuación</span>
          </button>

          <button
            type="button"
            disabled={itemsDefault.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onAddPlaylistToQueue(itemsDefault, selectedPlaylist.name);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <ListEnd className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
            <span className="whitespace-nowrap">Añadir a cola</span>
          </button>

          {!selectedPlaylist.isSmart && (
            <>
              <div className="my-1 h-px bg-[var(--md-outline-variant)]/40" />

              <button
                type="button"
                onClick={() => {
                  setOptionsMenuOpen(false);
                  onOpenAddSongsModal(selectedPlaylist);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
              >
                <Plus className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
                <span className="whitespace-nowrap">Agregar canciones</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOptionsMenuOpen(false);
                  onOpenEditModal(selectedPlaylist);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
              >
                <Pencil className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
                <span className="whitespace-nowrap">Editar playlist</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOptionsMenuOpen(false);
                  onDeletePlaylist(selectedPlaylist.id);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">Eliminar playlist</span>
              </button>
            </>
          )}
        </FloatingMenuPortal>

        {/* Expandable In-Playlist Search Bar */}
        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              key="playlist-search-bar"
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
                  placeholder="Buscar en esta playlist..."
                  aria-label="Buscar canciones en esta playlist"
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

        {/* Centered Hero: Cover + Bold Title + Subtitle + Small Meta + Action Row */}
        <div className="flex flex-col items-center text-center">
          <PlaylistCover
            playlist={selectedPlaylist}
            items={itemsDefault}
            sizeClass="aspect-square w-full max-w-[290px] rounded-[26px] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.34)] sm:max-w-[330px]"
          />

          <h1 className="font-display mt-6 max-w-md text-[26px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[30px]">
            {selectedPlaylist.name}
          </h1>

          {selectedPlaylist.description && (
            <p className="mt-1 max-w-md text-[15px] font-medium text-[var(--md-on-surface)]/80">
              {selectedPlaylist.description}
            </p>
          )}

          <p className="mt-1.5 text-[12px] font-medium tabular-nums text-[var(--md-on-surface-variant)]">
            <span>{selectedPlaylist.isSmart ? 'Playlist inteligente' : 'Playlist'}</span>
            <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
            <span>{totalTracksLabel}</span>
            {itemsDefault.length > 0 && (
              <>
                <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                <span>{formatTotalDuration(itemsDefault.map((t) => t.duration))}</span>
              </>
            )}
          </p>

          {/* Action Row: Shuffle (left) — Wide Play Pill (center) — Favorite (right) */}
          <div className="mt-6 flex w-full max-w-[420px] items-center gap-3">
            <button
              type="button"
              disabled={itemsDefault.length === 0}
              onClick={() => onShuffleQueue(itemsDefault)}
              aria-label="Reproducir playlist en aleatorio"
              title="Aleatorio"
              className="ui-glass-pill flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95 disabled:opacity-45"
            >
              <Shuffle className="h-5 w-5" />
            </button>

            <button
              type="button"
              disabled={itemsDefault.length === 0}
              onClick={() => itemsDefault[0] && onPlaySong(itemsDefault[0], itemsDefault)}
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--md-primary)] px-6 text-[15px] font-semibold text-[var(--md-on-primary)] transition-transform active:scale-[0.98] disabled:opacity-45"
            >
              <Play className="h-[18px] w-[18px] translate-x-[1px] fill-current" />
              <span>Reproducir</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavoritePlaylist(selectedPlaylist.id)}
              aria-label={
                isPlaylistFav
                  ? 'Quitar playlist de favoritos'
                  : 'Marcar playlist como favorita'
              }
              aria-pressed={isPlaylistFav}
              title={isPlaylistFav ? 'Quitar de favoritos' : 'Favorito'}
              className={cn(
                'flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full transition-colors active:scale-95',
                isPlaylistFav
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-primary)]'
                  : 'ui-glass-pill text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
              )}
            >
              <Heart className={cn('h-5 w-5', isPlaylistFav && 'fill-current')} />
            </button>
          </div>
        </div>

        {/* Ordered / Filtered Tracklist */}
        <div className="space-y-1 pt-2">
          {itemsDefault.length === 0 ? (
            <div className="rounded-[24px] bg-[var(--md-surface-container-low)] px-6 py-14 text-center">
              <p className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
                Esta playlist está vacía
              </p>
              <p className="mt-1 text-sm text-[var(--md-on-surface-variant)]">
                {selectedPlaylist.smartKind === 'favorites'
                  ? 'Pulsa el corazón en tus canciones preferidas para que aparezcan aquí.'
                  : 'Agrega canciones de tu biblioteca para empezar a escucharla.'}
              </p>
              {!selectedPlaylist.isSmart && (
                <button
                  type="button"
                  onClick={() => onOpenAddSongsModal(selectedPlaylist)}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Agregar canciones</span>
                </button>
              )}
            </div>
          ) : visibleTracks.length === 0 ? (
            <div className="rounded-[24px] bg-[var(--md-surface-container-low)] px-6 py-10 text-center">
              <p className="text-sm font-medium text-[var(--md-on-surface-variant)]">
                No se encontraron canciones en esta playlist para “{searchQuery.trim()}”.
              </p>
            </div>
          ) : (
            visibleTracks.map((song, idx) => {
              const active = currentSongId === song.id;
              return (
                <div
                  key={song.id}
                  onClick={() => onPlaySong(song, visibleTracks)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPlaySong(song, visibleTracks);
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
                        {idx + 1}
                      </span>
                    )}
                  </div>
                  <ArtworkImage
                    src={song.coverUrl}
                    alt={song.title}
                    palette={song.palette}
                    cropBorder={song.cropBorder}
                    className="h-11 w-11 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'truncate text-[15px] font-semibold',
                        active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                      )}
                    >
                      {song.title}
                    </p>
                    <p className="truncate text-xs text-[var(--md-on-surface-variant)]">
                      {song.artistName}
                      {selectedPlaylist.smartKind === 'most-played' && (
                        <>
                          <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                          <span className="tabular-nums">{playCounts[song.id] ?? 0} reprod.</span>
                        </>
                      )}
                    </p>
                  </div>
                  <span className="tabular-nums text-xs text-[var(--md-on-surface-variant)]">
                    {formatDuration(song.duration)}
                  </span>
                  <button
                    type="button"
                    aria-label={isFav(song.id) ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(song.id);
                    }}
                    className="hidden h-9 w-9 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] sm:flex"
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
                    onPlay={() => onPlaySong(song, visibleTracks)}
                    onPlayNext={() => onPlayNext(song)}
                    onToggleFavorite={() => onToggleFavorite(song.id)}
                    onAddToPlaylist={() => onAddToPlaylist(song)}
                    onGoToAlbum={() => onGoToAlbum(song.albumId)}
                    onGoToArtist={() => onGoToArtist(song.artistId)}
                    onRemoveFromPlaylist={
                      !selectedPlaylist.isSmart
                        ? () => onRemoveSongFromPlaylist(selectedPlaylist.id, song.id)
                        : undefined
                    }
                    onDeleteSong={() => onDeleteSong(song)}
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
      key="playlists-index"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 pb-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[38px]">
            Playlist
          </h1>
          <p className="mt-1 text-sm tabular-nums text-[var(--md-on-surface-variant)]">
            {playlists.length} listas de reproducción
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--md-primary)] px-4 py-2 text-sm font-semibold text-[var(--md-on-primary)] shadow-md shadow-black/10 transition-transform hover:brightness-105 active:scale-95"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span className="whitespace-nowrap">Nueva playlist</span>
          </button>

          <ViewModeToggle
            mode={viewMode}
            columns={gridColumns}
            onChangeMode={onViewModeChange}
            onChangeColumns={onGridColumnsChange}
            groupId="playlists"
          />
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className={cn('grid', getGridColsClass(gridColumns))}>
          {playlists.map((pl, idx) => {
            const items = getPlaylistSongs(pl);
            const compact = gridColumns === 4;
            return (
              <motion.div
                key={pl.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.04, duration: 0.24 }}
                onClick={() => onSelectPlaylist(pl.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPlaylist(pl.id);
                  }
                }}
                className={cn(
                  'group cursor-pointer bg-[var(--md-surface-container-low)] transition-colors hover:bg-[var(--md-surface-container)] focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
                  compact ? 'rounded-[20px] p-1.5 sm:rounded-[28px] sm:p-3' : 'rounded-[28px] p-2.5 sm:p-3'
                )}
              >
                <div className="relative">
                  <PlaylistCover
                    playlist={pl}
                    items={items}
                    sizeClass={cn(
                      'aspect-square w-full',
                      compact && 'rounded-[14px] sm:rounded-[22px]'
                    )}
                  />
                  {items.length > 0 && (
                    <button
                      type="button"
                      aria-label={`Reproducir ${pl.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlaySong(items[0], items);
                      }}
                      className={cn(
                        'absolute flex items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] opacity-0 shadow-md transition-all group-hover:opacity-100 group-hover:translate-y-0 translate-y-1',
                        compact
                          ? 'bottom-1.5 right-1.5 h-7 w-7 sm:bottom-2.5 sm:right-2.5 sm:h-11 sm:w-11'
                          : 'bottom-2.5 right-2.5 h-10 w-10 sm:h-11 sm:w-11'
                      )}
                    >
                      <Play className={cn(compact ? 'h-3 w-3 sm:h-4 sm:w-4' : 'h-4 w-4', 'translate-x-[1px] fill-current')} />
                    </button>
                  )}
                </div>

                <h2
                  className={cn(
                    'font-display truncate font-semibold text-[var(--md-on-surface)]',
                    compact ? 'mt-2 text-[12px] sm:mt-3 sm:text-[16px]' : 'mt-3 text-[15px] sm:text-[16px]'
                  )}
                >
                  {pl.name}
                </h2>
                <p
                  className={cn(
                    'mt-0.5 truncate text-[var(--md-on-surface-variant)]',
                    compact ? 'text-[10px] sm:text-xs' : 'text-xs'
                  )}
                >
                  {pl.isSmart && !compact ? 'Automática · ' : ''}
                  <span className="tabular-nums">
                    {items.length} {items.length === 1 ? 'canción' : 'canciones'}
                  </span>
                </p>
              </motion.div>
            );
          })}

          {/* Subtle tactile tile to create a new playlist */}
          <button
            type="button"
            onClick={onOpenCreateModal}
            className={cn(
              'group flex flex-col items-center justify-center border border-dashed border-[var(--md-outline-variant)] bg-transparent text-center transition-colors hover:border-[var(--md-primary)] hover:bg-[var(--md-surface-container-low)]',
              gridColumns === 4
                ? 'rounded-[20px] p-2.5 sm:rounded-[28px] sm:p-6'
                : 'rounded-[28px] p-4 sm:p-6'
            )}
          >
            <span
              className={cn(
                'flex items-center justify-center rounded-full bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] transition-transform group-hover:scale-105',
                gridColumns === 4 ? 'h-10 w-10 sm:h-14 sm:w-14' : 'h-12 w-12 sm:h-14 sm:w-14'
              )}
            >
              <Plus className={cn(gridColumns === 4 ? 'h-4 w-4 sm:h-6 sm:w-6' : 'h-6 w-6')} />
            </span>
            <span
              className={cn(
                'font-display font-semibold text-[var(--md-on-surface)]',
                gridColumns === 4 ? 'mt-2 text-[11px] sm:mt-3.5 sm:text-[15px]' : 'mt-3 text-[14px] sm:text-[15px]'
              )}
            >
              Crear playlist
            </span>
            <span
              className={cn(
                'mt-0.5 text-xs text-[var(--md-on-surface-variant)]',
                gridColumns === 4 && 'hidden sm:block'
              )}
            >
              Organiza tus temas
            </span>
          </button>
        </div>
      ) : (
        <div className="space-y-1.5">
          {playlists.map((pl, idx) => {
            const items = getPlaylistSongs(pl);
            return (
              <motion.div
                key={pl.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.22 }}
                onClick={() => onSelectPlaylist(pl.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPlaylist(pl.id);
                  }
                }}
                className="group flex cursor-pointer items-center gap-4 rounded-[24px] bg-[var(--md-surface-container-low)] p-3 transition-colors hover:bg-[var(--md-surface-container)] focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]"
              >
                <PlaylistCover
                  playlist={pl}
                  items={items}
                  sizeClass="h-16 w-16 shrink-0 rounded-[16px]"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display truncate text-[17px] font-semibold text-[var(--md-on-surface)]">
                    {pl.name}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-[var(--md-on-surface-variant)]">
                    {pl.isSmart ? 'Automática · ' : ''}
                    <span className="tabular-nums">
                      {items.length} {items.length === 1 ? 'canción' : 'canciones'}
                    </span>
                    {items.length > 0 && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                        <span className="tabular-nums">
                          {formatTotalDuration(items.map((t) => t.duration))}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                {items.length > 0 && (
                  <button
                    type="button"
                    aria-label={`Reproducir ${pl.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlaySong(items[0], items);
                    }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] transition-transform hover:brightness-95 active:scale-95"
                  >
                    <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                  </button>
                )}
              </motion.div>
            );
          })}

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="flex w-full items-center gap-4 rounded-[24px] border border-dashed border-[var(--md-outline-variant)] p-3 text-left transition-colors hover:border-[var(--md-primary)] hover:bg-[var(--md-surface-container-low)]"
          >
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[16px] bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]">
              <Plus className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[16px] font-semibold text-[var(--md-on-surface)]">
                Crear playlist
              </p>
              <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)]">
                Organiza tus temas a tu manera
              </p>
            </div>
          </button>
        </div>
      )}
    </motion.div>
  );
}
