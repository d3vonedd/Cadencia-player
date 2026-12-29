import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Disc3, ListMusic, Play, Search, UserRound, X } from 'lucide-react';
import { Album, Artist, Playlist, Song } from '@/src/types/music';
import { ArtworkImage } from './ArtworkImage';
import { cn, formatDuration } from '@/src/utils/format';

interface GlobalSearchBarProps {
  songs: Song[];
  artists: Artist[];
  albums: Album[];
  playlists: Playlist[];
  getPlaylistCount: (pl: Playlist) => number;
  onPlaySong: (song: Song) => void;
  onGoToArtist: (id: string) => void;
  onGoToAlbum: (id: string) => void;
  onGoToPlaylist: (id: string) => void;
  onFocusChange?: (focused: boolean) => void;
}

export function GlobalSearchBar({
  songs,
  artists,
  albums,
  playlists,
  getPlaylistCount,
  onPlaySong,
  onGoToArtist,
  onGoToAlbum,
  onGoToPlaylist,
  onFocusChange,
}: GlobalSearchBarProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const setFocusState = (next: boolean) => {
    setFocused(next);
    onFocusChange?.(next);
  };

  useEffect(() => {
    if (!focused) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocusState(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFocusState(false);
        (document.activeElement as HTMLElement | null)?.blur?.();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [focused]);

  const normalized = query.trim().toLowerCase();
  const showDropdown = focused && normalized.length > 0;

  const results = useMemo(() => {
    if (!normalized) {
      return { songs: [], artists: [], albums: [], playlists: [] };
    }
    return {
      songs: songs
        .filter(
          (s) =>
            s.title.toLowerCase().includes(normalized) ||
            s.artistName.toLowerCase().includes(normalized) ||
            s.albumTitle.toLowerCase().includes(normalized) ||
            s.genre.toLowerCase().includes(normalized)
        )
        .slice(0, 4),
      artists: artists
        .filter(
          (a) =>
            a.name.toLowerCase().includes(normalized) ||
            a.genre.toLowerCase().includes(normalized)
        )
        .slice(0, 3),
      albums: albums
        .filter(
          (al) =>
            al.title.toLowerCase().includes(normalized) ||
            al.artistName.toLowerCase().includes(normalized)
        )
        .slice(0, 3),
      playlists: playlists
        .filter(
          (p) =>
            p.name.toLowerCase().includes(normalized) ||
            p.description.toLowerCase().includes(normalized)
        )
        .slice(0, 3),
    };
  }, [normalized, songs, artists, albums, playlists]);

  const hasAny =
    results.songs.length > 0 ||
    results.artists.length > 0 ||
    results.albums.length > 0 ||
    results.playlists.length > 0;

  const finishAction = (fn: () => void) => {
    setQuery('');
    setFocusState(false);
    fn();
  };

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--md-on-surface-variant)]" />
        <input
          type="search"
          value={query}
          onFocus={() => setFocusState(true)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar canciones, artistas, álbumes..."
          aria-label="Buscar canciones, artistas, álbumes y playlist"
          className="h-10 w-full rounded-full bg-black/[0.04] pl-10 pr-9 text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/70 transition-colors hover:bg-black/[0.06] focus:bg-black/[0.07] focus:outline-2 focus:outline-[var(--md-primary)] dark:bg-white/[0.06] dark:hover:bg-white/[0.09] dark:focus:bg-white/[0.11]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-black/[0.07] dark:hover:bg-white/[0.12]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="ui-glass-menu fixed inset-x-3 top-[74px] z-50 max-h-[68vh] overflow-y-auto rounded-[28px] border p-3 sm:absolute sm:inset-x-0 sm:top-[52px] sm:w-full"
          >
            {!hasAny ? (
              <p className="py-8 text-center text-sm text-[var(--md-on-surface-variant)]">
                Sin resultados para “{query}”
              </p>
            ) : (
              <div className="space-y-4">
                {results.songs.length > 0 && (
                  <div>
                    <p className="mb-1.5 px-2.5 text-xs font-semibold text-[var(--md-primary)]">
                      Canciones
                    </p>
                    <div className="space-y-0.5">
                      {results.songs.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => finishAction(() => onPlaySong(s))}
                          className="group flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-[var(--md-surface-container-high)]"
                        >
                          <ArtworkImage
                            src={s.coverUrl}
                            alt={s.title}
                            palette={s.palette}
                            cropBorder={s.cropBorder}
                            className="h-10 w-10 shrink-0 rounded-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--md-on-surface)]">
                              {s.title}
                            </p>
                            <p className="truncate text-xs text-[var(--md-on-surface-variant)]">
                              {s.artistName} · {formatDuration(s.duration)}
                            </p>
                          </div>
                          <Play className="mr-1 h-4 w-4 shrink-0 text-[var(--md-primary)] opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {results.artists.length > 0 && (
                  <div>
                    <p className="mb-1.5 px-2.5 text-xs font-semibold text-[var(--md-primary)]">
                      Artistas
                    </p>
                    <div className="space-y-0.5">
                      {results.artists.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => finishAction(() => onGoToArtist(a.id))}
                          className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-[var(--md-surface-container-high)]"
                        >
                          <ArtworkImage
                            src={a.imageUrl}
                            alt={a.name}
                            palette={a.palette}
                            cropBorder={a.cropBorder}
                            className="h-10 w-10 shrink-0 rounded-full"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--md-on-surface)]">
                              {a.name}
                            </p>
                            <p className="truncate text-xs text-[var(--md-on-surface-variant)]">
                              Artista · {a.genre}
                            </p>
                          </div>
                          <UserRound className="mr-1 h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {results.albums.length > 0 && (
                  <div>
                    <p className="mb-1.5 px-2.5 text-xs font-semibold text-[var(--md-primary)]">
                      Álbumes
                    </p>
                    <div className="space-y-0.5">
                      {results.albums.map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => finishAction(() => onGoToAlbum(al.id))}
                          className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-[var(--md-surface-container-high)]"
                        >
                          <ArtworkImage
                            src={al.coverUrl}
                            alt={al.title}
                            palette={al.palette}
                            cropBorder={al.cropBorder}
                            className="h-10 w-10 shrink-0 rounded-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--md-on-surface)]">
                              {al.title}
                            </p>
                            <p className="truncate text-xs text-[var(--md-on-surface-variant)]">
                              Álbum · {al.artistName}
                            </p>
                          </div>
                          <Disc3 className="mr-1 h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {results.playlists.length > 0 && (
                  <div>
                    <p className="mb-1.5 px-2.5 text-xs font-semibold text-[var(--md-primary)]">
                      Playlists
                    </p>
                    <div className="space-y-0.5">
                      {results.playlists.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => finishAction(() => onGoToPlaylist(pl.id))}
                          className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-[var(--md-surface-container-high)]"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
                            <ListMusic className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[var(--md-on-surface)]">
                              {pl.name}
                            </p>
                            <p className={cn('truncate text-xs tabular-nums text-[var(--md-on-surface-variant)]')}>
                              {getPlaylistCount(pl)}{' '}
                              {getPlaylistCount(pl) === 1 ? 'canción' : 'canciones'}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
