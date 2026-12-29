import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  ListEnd,
  ListPlus,
  MoreVertical,
  Play,
  Shuffle,
  SkipForward,
} from 'lucide-react';
import { Album, Artist, GridColumns, Song, ViewMode } from '@/src/types/music';
import { ArtworkImage } from '../ArtworkImage';
import { FloatingMenuPortal } from '../FloatingMenuPortal';
import { PlayingBars } from '../PlayingBars';
import { TrackMenu } from '../TrackMenu';
import { getGridColsClass, ViewModeToggle } from '../ViewModeToggle';
import { cn, formatDuration, formatReleaseDate } from '@/src/utils/format';
import { albumHasArtist, DEFAULT_ARTIST_SEPARATORS, songHasArtist } from '@/src/utils/multiTag';

interface ArtistsViewProps {
  artists: Artist[];
  albums: Album[];
  songs: Song[];
  selectedArtistId: string | null;
  currentSongId: string;
  isPlaying: boolean;
  favoriteIds: string[];
  favoriteArtistIds: string[];
  playCounts: Record<string, number>;
  viewMode: ViewMode;
  gridColumns: GridColumns;
  multiArtistSupport?: boolean;
  artistSeparators?: string[];
  onViewModeChange: (mode: ViewMode) => void;
  onGridColumnsChange: (cols: GridColumns) => void;
  onSelectArtist: (id: string | null) => void;
  onPlaySong: (song: Song, contextQueue?: Song[]) => void;
  onPlayNext: (song: Song) => void;
  onPlayArtistNext: (artistSongs: Song[], artistName: string) => void;
  onAddArtistToQueue: (artistSongs: Song[], artistName: string) => void;
  onAddArtistToPlaylist: (artist: Artist, artistSongs: Song[]) => void;
  onShuffleQueue: (queue: Song[]) => void;
  onToggleFavorite: (songId: string) => void;
  onToggleFavoriteArtist: (artistId: string) => void;
  onAddToPlaylist: (song: Song) => void;
  onGoToAlbum: (albumId: string) => void;
  onDeleteSong: (song: Song) => void;
}

export function ArtistsView({
  artists,
  albums,
  songs,
  selectedArtistId,
  currentSongId,
  isPlaying,
  favoriteIds,
  favoriteArtistIds,
  playCounts,
  viewMode,
  gridColumns,
  multiArtistSupport = true,
  artistSeparators = DEFAULT_ARTIST_SEPARATORS,
  onViewModeChange,
  onGridColumnsChange,
  onSelectArtist,
  onPlaySong,
  onPlayNext,
  onPlayArtistNext,
  onAddArtistToQueue,
  onAddArtistToPlaylist,
  onShuffleQueue,
  onToggleFavorite,
  onToggleFavoriteArtist,
  onAddToPlaylist,
  onGoToAlbum,
  onDeleteSong,
}: ArtistsViewProps) {
  const [optionsMenuOpen, setOptionsMenuOpen] = useState(false);

  const optionsTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isFav = (id: string) => favoriteIds.includes(id);

  useEffect(() => {
    setOptionsMenuOpen(false);
  }, [selectedArtistId]);

  const selectedArtist = selectedArtistId
    ? artists.find((a) => a.id === selectedArtistId) ?? null
    : null;

  if (selectedArtist) {
    const artistAlbums = albums
      .filter((al) =>
        albumHasArtist(
          al,
          selectedArtist.id,
          selectedArtist.name,
          multiArtistSupport,
          artistSeparators
        )
      )
      .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    const artistSongs = songs
      .filter((s) =>
        songHasArtist(
          s,
          selectedArtist.id,
          selectedArtist.name,
          multiArtistSupport,
          artistSeparators
        )
      )
      .sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0));

    const isArtistFav = favoriteArtistIds.includes(selectedArtist.id);

    return (
      <motion.div
        key={`artist-${selectedArtist.id}`}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -16 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-8 pb-8"
      >
        {/* Full-Bleed Edge-to-Edge Artist Hero */}
        <section className="relative overflow-hidden">
          {/* Backdrop Portrait Image */}
          <div className="relative h-[430px] w-full sm:h-[490px] lg:h-[520px]">
            <ArtworkImage
              src={selectedArtist.imageUrl}
              alt={selectedArtist.name}
              palette={selectedArtist.palette}
              cropBorder={selectedArtist.cropBorder}
              className="h-full w-full rounded-none"
              imgClassName="object-[50%_22%]"
            />

            {/* Top Subtle Scrim for Navigation Controls */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/50 via-black/20 to-transparent"
            />

            {/* Bottom Scrim Blending Smoothly Into Page Surface */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, var(--md-surface) 0%, color-mix(in srgb, var(--md-surface) 88%, transparent) 22%, color-mix(in srgb, var(--md-surface) 38%, transparent) 46%, transparent 74%)',
              }}
            />

            {/* Top Overlay Controls: Back (left) + Options (right) */}
            <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-3 sm:px-6 sm:pt-4 lg:px-10">
              <button
                type="button"
                onClick={() => onSelectArtist(null)}
                aria-label="Volver a artistas"
                className="ui-glass-hero ui-glass-hero-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-lg transition-colors active:scale-95"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                ref={optionsTriggerRef}
                type="button"
                onClick={() => setOptionsMenuOpen((prev) => !prev)}
                aria-label="Opciones del artista"
                aria-expanded={optionsMenuOpen}
                title="Opciones"
                className={cn(
                  'ui-glass-hero ui-glass-hero-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-lg transition-colors active:scale-95',
                  optionsMenuOpen && 'ring-2 ring-current/60'
                )}
              >
                <MoreVertical className="h-5 w-5" />
              </button>
            </div>

            {/* Centered Artist Name + 3 Action Buttons over lower hero */}
            <div className="absolute inset-x-0 bottom-2 z-10 flex flex-col items-center px-4 text-center sm:bottom-3 sm:px-6">
              <h1 className="font-display max-w-2xl text-balance text-[32px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[44px]">
                {selectedArtist.name}
              </h1>

              {/* 3 Circular Action Buttons: Shuffle (left), Play (center), Favorite (right) */}
              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled={artistSongs.length === 0}
                  onClick={() => onShuffleQueue(artistSongs)}
                  aria-label="Reproducir canciones del artista en aleatorio"
                  title="Aleatorio"
                  className="ui-glass-pill flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95 disabled:opacity-45"
                >
                  <Shuffle className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  disabled={artistSongs.length === 0}
                  onClick={() => artistSongs[0] && onPlaySong(artistSongs[0], artistSongs)}
                  aria-label={`Reproducir todas las canciones de ${selectedArtist.name}`}
                  title="Reproducir"
                  className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full bg-[var(--md-on-surface)] text-[var(--md-surface)] shadow-md transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-45"
                >
                  <Play className="h-7 w-7 translate-x-[1.5px] fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavoriteArtist(selectedArtist.id)}
                  aria-label={
                    isArtistFav
                      ? 'Quitar artista de favoritos'
                      : 'Añadir artista a favoritos'
                  }
                  aria-pressed={isArtistFav}
                  title={isArtistFav ? 'En favoritos' : 'Añadir a favoritos'}
                  className={cn(
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors active:scale-95',
                    isArtistFav
                      ? 'border border-[var(--md-primary)]/40 bg-[var(--md-primary-container)] text-[var(--md-primary)]'
                      : 'ui-glass-pill text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
                  )}
                >
                  <Heart className={cn('h-5 w-5', isArtistFav && 'fill-current')} />
                </button>
              </div>
            </div>
          </div>

          {/* Quiet Unboxed Artist Metadata & Bio */}
          <div className="mx-auto mt-3 max-w-2xl px-4 text-center sm:px-6">
            <p className="text-xs font-medium text-[var(--md-on-surface-variant)]">
              <span>{selectedArtist.genre}</span>
              <span aria-hidden="true" className="mx-2 opacity-50">·</span>
              <span>{selectedArtist.origin}</span>
              <span aria-hidden="true" className="mx-2 opacity-50">·</span>
              <span className="tabular-nums">
                {artistAlbums.length} {artistAlbums.length === 1 ? 'álbum' : 'álbumes'}
              </span>
              <span aria-hidden="true" className="mx-2 opacity-50">·</span>
              <span className="tabular-nums">{artistSongs.length} canciones</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
              {selectedArtist.bio}
            </p>
          </div>
        </section>

        {/* Three-Dots Artist Options Menu */}
        <FloatingMenuPortal
          open={optionsMenuOpen}
          triggerRef={optionsTriggerRef}
          onClose={() => setOptionsMenuOpen(false)}
          estimatedWidth={240}
          className="w-60 rounded-[22px]"
        >
          <button
            type="button"
            disabled={artistSongs.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onAddArtistToPlaylist(selectedArtist, artistSongs);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <ListPlus className="h-4 w-4 shrink-0 text-[var(--md-primary)]" />
            <span className="whitespace-nowrap">Añadir a playlist</span>
          </button>

          <button
            type="button"
            disabled={artistSongs.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onPlayArtistNext(artistSongs, selectedArtist.name);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <SkipForward className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
            <span className="whitespace-nowrap">Reproducir a continuación</span>
          </button>

          <button
            type="button"
            disabled={artistSongs.length === 0}
            onClick={() => {
              setOptionsMenuOpen(false);
              onAddArtistToQueue(artistSongs, selectedArtist.name);
            }}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] disabled:opacity-45"
          >
            <ListEnd className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
            <span className="whitespace-nowrap">Agregar a cola</span>
          </button>
        </FloatingMenuPortal>

        {/* Discografía & Canciones populares */}
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-10">
        <section>
          <h2 className="font-display mb-4 text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]">
            Discografía
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {artistAlbums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => onGoToAlbum(album.id)}
                className="group rounded-[26px] bg-[var(--md-surface-container-low)] p-3 text-left transition-colors hover:bg-[var(--md-surface-container)]"
              >
                <ArtworkImage
                  src={album.coverUrl}
                  alt={album.title}
                  palette={album.palette}
                  cropBorder={album.cropBorder}
                  className="aspect-square w-full rounded-[18px]"
                  imgClassName="group-hover:scale-105"
                />
                <p className="mt-3 truncate text-[15px] font-semibold text-[var(--md-on-surface)]">
                  {album.title}
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-[var(--md-on-surface-variant)]">
                  {formatReleaseDate(album.releaseDate)}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Canciones populares */}
        <section>
          <h2 className="font-display mb-4 text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]">
            Canciones populares
          </h2>
          <div className="space-y-1">
            {artistSongs.map((song, idx) => {
              const active = currentSongId === song.id;
              return (
                <div
                  key={song.id}
                  onClick={() => onPlaySong(song, artistSongs)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPlaySong(song, artistSongs);
                    }
                  }}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors',
                    active
                      ? 'bg-[var(--md-primary-container)]/65'
                      : 'hover:bg-[var(--md-surface-container)]'
                  )}
                >
                  <div className="flex w-6 shrink-0 items-center justify-center">
                    {active ? (
                      <PlayingBars isPlaying={isPlaying} />
                    ) : (
                      <span className="tabular-nums text-sm font-medium text-[var(--md-on-surface-variant)]">
                        {idx + 1}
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
                      {song.title}
                    </p>
                    <p className="truncate text-xs text-[var(--md-on-surface-variant)]">
                      {song.albumTitle} ·{' '}
                      <span className="tabular-nums">{playCounts[song.id] ?? 0} reprod.</span>
                    </p>
                  </div>
                  <span className="hidden tabular-nums text-xs text-[var(--md-on-surface-variant)] sm:block">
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
                    onPlay={() => onPlaySong(song, artistSongs)}
                    onPlayNext={() => onPlayNext(song)}
                    onToggleFavorite={() => onToggleFavorite(song.id)}
                    onAddToPlaylist={() => onAddToPlaylist(song)}
                    onGoToAlbum={() => onGoToAlbum(song.albumId)}
                    onDeleteSong={() => onDeleteSong(song)}
                  />
                </div>
              );
            })}
          </div>
        </section>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="artists-index"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 pb-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[38px]">
            Artistas
          </h1>
          <p className="mt-1 text-sm tabular-nums text-[var(--md-on-surface-variant)]">
            {artists.length} artistas y sus discografías
          </p>
        </div>

        <ViewModeToggle
          mode={viewMode}
          columns={gridColumns}
          onChangeMode={onViewModeChange}
          onChangeColumns={onGridColumnsChange}
          groupId="artists"
        />
      </div>

      {viewMode === 'grid' ? (
        <div className={cn('grid', getGridColsClass(gridColumns))}>
          {artists.map((artist, idx) => {
            const albumCount = albums.filter((a) =>
              albumHasArtist(a, artist.id, artist.name, multiArtistSupport, artistSeparators)
            ).length;
            const songCount = songs.filter((s) =>
              songHasArtist(s, artist.id, artist.name, multiArtistSupport, artistSeparators)
            ).length;
            const compact = gridColumns === 4;
            return (
              <motion.button
                key={artist.id}
                type="button"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.04, duration: 0.24 }}
                onClick={() => onSelectArtist(artist.id)}
                className={cn(
                  'group flex flex-col items-center bg-[var(--md-surface-container-low)] text-center transition-colors hover:bg-[var(--md-surface-container)]',
                  compact ? 'rounded-[20px] p-2 sm:rounded-[28px] sm:p-4' : 'rounded-[28px] p-3.5 sm:p-4'
                )}
              >
                <ArtworkImage
                  src={artist.imageUrl}
                  alt={artist.name}
                  palette={artist.palette}
                  cropBorder={artist.cropBorder}
                  className="aspect-square w-full max-w-[180px] rounded-full shadow-md"
                  imgClassName="group-hover:scale-105"
                />
                <h2
                  className={cn(
                    'font-display w-full truncate font-semibold text-[var(--md-on-surface)]',
                    compact ? 'mt-2 text-[12px] sm:mt-3.5 sm:text-[16px]' : 'mt-3.5 text-[15px] sm:text-[16px]'
                  )}
                >
                  {artist.name}
                </h2>
                <p
                  className={cn(
                    'mt-0.5 w-full truncate text-[var(--md-on-surface-variant)]',
                    compact ? 'text-[10px] sm:text-xs' : 'text-xs'
                  )}
                >
                  {artist.genre}
                </p>
                <p
                  className={cn(
                    'mt-1 truncate tabular-nums text-[var(--md-on-surface-variant)]/80',
                    compact ? 'hidden sm:block text-[11px]' : 'text-[11px]'
                  )}
                >
                  {albumCount} {albumCount === 1 ? 'álbum' : 'álbumes'} · {songCount} temas
                </p>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-1.5">
          {artists.map((artist, idx) => {
            const artistAlbums = albums.filter((a) =>
              albumHasArtist(a, artist.id, artist.name, multiArtistSupport, artistSeparators)
            );
            const songCount = songs.filter((s) =>
              songHasArtist(s, artist.id, artist.name, multiArtistSupport, artistSeparators)
            ).length;
            return (
              <motion.button
                key={artist.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03, duration: 0.22 }}
                onClick={() => onSelectArtist(artist.id)}
                className="group flex w-full items-center gap-4 rounded-[24px] bg-[var(--md-surface-container-low)] p-3 text-left transition-colors hover:bg-[var(--md-surface-container)]"
              >
                <ArtworkImage
                  src={artist.imageUrl}
                  alt={artist.name}
                  palette={artist.palette}
                  cropBorder={artist.cropBorder}
                  className="h-16 w-16 shrink-0 rounded-full"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display truncate text-[17px] font-semibold text-[var(--md-on-surface)]">
                    {artist.name}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-[var(--md-on-surface-variant)]">
                    <span>{artist.genre}</span>
                    <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                    <span>{artist.origin}</span>
                    <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                    <span className="tabular-nums">
                      {artistAlbums.map((a) => a.title).join(', ')}
                    </span>
                  </p>
                </div>
                <span className="hidden tabular-nums text-xs text-[var(--md-on-surface-variant)] sm:block">
                  {songCount} canciones
                </span>
                <ChevronRight className="mr-1 h-5 w-5 shrink-0 text-[var(--md-on-surface-variant)] transition-transform group-hover:translate-x-0.5" />
              </motion.button>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
