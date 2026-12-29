import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  ListMusic,
  Pause,
  Play,
  Shuffle,
} from 'lucide-react';
import { Album, HomeSectionConfig, Playlist, Song } from '@/src/types/music';
import { generateMoodPlaylists, pickRandomSubtitle } from '@/src/data/homeContent';
import { PALETTES } from '@/src/data/palettes';
import { ArtworkImage } from '../ArtworkImage';
import { PlayingBars } from '../PlayingBars';
import { TrackMenu } from '../TrackMenu';
import { cn, formatDuration, getGreeting } from '@/src/utils/format';

interface HomeViewProps {
  songs: Song[];
  albums: Album[];
  playlists: Playlist[];
  homeSections: HomeSectionConfig[];
  currentSong: Song;
  isPlaying: boolean;
  recentSongs: Song[];
  mostPlayedSongs: Song[];
  recommendedSongs: Song[];
  playCounts: Record<string, number>;
  favoriteIds: string[];
  getPlaylistSongs: (playlist: Playlist) => Song[];
  onPlaySong: (song: Song, contextQueue?: Song[]) => void;
  onPlayNext: (song: Song) => void;
  onShuffleAll: () => void;
  onShuffleQueue: (queue: Song[]) => void;
  onToggleFavorite: (songId: string) => void;
  onAddToPlaylist: (song: Song) => void;
  onGoToAlbum: (albumId: string) => void;
  onGoToArtist: (artistId: string) => void;
  onGoToPlaylist: (playlistId: string) => void;
  onDeleteSong: (song: Song) => void;
  onSeeAllMusic: () => void;
  onSeeMostPlayed: () => void;
  onSeeAllPlaylists: () => void;
}

interface FeaturedSlide {
  id: string;
  kicker: string;
  title: string;
  meta: string;
  coverUrl?: string;
  cropBorder?: boolean;
  palette?: Song['palette'];
  gradient?: string;
  primaryLabel: string;
  onPrimary: () => void;
  onSecondary?: () => void;
  secondaryLabel?: string;
  onCoverClick?: () => void;
}

export function HomeView({
  songs,
  albums,
  playlists,
  homeSections,
  currentSong,
  isPlaying,
  recentSongs,
  mostPlayedSongs,
  recommendedSongs,
  playCounts,
  favoriteIds,
  getPlaylistSongs,
  onPlaySong,
  onPlayNext,
  onShuffleAll,
  onShuffleQueue,
  onToggleFavorite,
  onAddToPlaylist,
  onGoToAlbum,
  onGoToArtist,
  onGoToPlaylist,
  onDeleteSong,
  onSeeAllMusic,
  onSeeMostPlayed,
  onSeeAllPlaylists,
}: HomeViewProps) {
  const greeting = getGreeting();
  // Pick a fresh random subtitle sentence/question each time user enters Inicio
  const [subtitle] = useState<string>(() => pickRandomSubtitle());
  const [activeSlide, setActiveSlide] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const activeSlideRef = useRef(0);
  const isJumpingRef = useRef(false);
  const initializedRef = useRef(false);
  const settleTimerRef = useRef<number | null>(null);

  const isFav = (id: string) => favoriteIds.includes(id);

  const moodPlaylists = useMemo(() => generateMoodPlaylists(songs), [songs]);

  const recentlyAddedSongs = useMemo(
    () => [...songs].sort((a, b) => b.addedAt - a.addedAt).slice(0, 6),
    [songs]
  );

  // Build 5 stable random recommendation/playlist slides picked when entering Inicio
  const randomSlideSeeds = useMemo<FeaturedSlide[]>(() => {
    const candidates: FeaturedSlide[] = [];

    // Playlist candidates
    playlists.forEach((pl) => {
      const items = getPlaylistSongs(pl);
      if (items.length === 0) return;
      const swatch = PALETTES[pl.palette]?.swatch ?? '#9E4A2E';
      candidates.push({
        id: `feat-pl-${pl.id}`,
        kicker: pl.isSmart ? 'Playlist automática' : 'Playlist recomendada',
        title: pl.name,
        meta: `${items.length} ${items.length === 1 ? 'canción' : 'canciones'}`,
        coverUrl: pl.isSmart ? undefined : items[0]?.coverUrl,
        cropBorder: items[0]?.cropBorder,
        palette: pl.palette,
        gradient:
          pl.smartKind === 'favorites'
            ? 'linear-gradient(135deg, #B84A39 0%, #8C314E 100%)'
            : pl.smartKind === 'most-played'
              ? 'linear-gradient(135deg, #4B3C78 0%, #264F73 100%)'
              : `linear-gradient(135deg, ${swatch}DD, ${swatch}88)`,
        primaryLabel: 'Reproducir',
        onPrimary: () => onPlaySong(items[0], items),
        secondaryLabel: 'Abrir',
        onSecondary: () => onGoToPlaylist(pl.id),
        onCoverClick: () => onGoToPlaylist(pl.id),
      });
    });

    // Mood candidates
    moodPlaylists.slice(0, 4).forEach((m) => {
      if (m.songs.length === 0) return;
      candidates.push({
        id: `feat-mood-${m.id}`,
        kicker: 'Según tu ánimo',
        title: m.title,
        meta: `${m.subtitle} · ${m.songs.length} temas`,
        gradient: m.gradient,
        palette: m.songs[0]?.palette,
        primaryLabel: 'Escuchar mix',
        onPrimary: () => onShuffleQueue(m.songs),
        secondaryLabel: 'Reproducir',
        onSecondary: () => onPlaySong(m.songs[0], m.songs),
      });
    });

    // Album candidates
    albums.forEach((al) => {
      const tracks = songs.filter((s) => s.albumId === al.id);
      if (tracks.length === 0) return;
      candidates.push({
        id: `feat-album-${al.id}`,
        kicker: 'Álbum destacado',
        title: al.title,
        meta: `${al.artistName} · ${tracks.length} temas`,
        coverUrl: al.coverUrl,
        cropBorder: al.cropBorder,
        palette: al.palette,
        primaryLabel: 'Escuchar álbum',
        onPrimary: () => onPlaySong(tracks[0], tracks),
        secondaryLabel: 'Ver álbum',
        onSecondary: () => onGoToAlbum(al.id),
        onCoverClick: () => onGoToAlbum(al.id),
      });
    });

    // Fisher-Yates shuffle to choose 5 random slides
    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 5);
    // Intentionally compute once per mount of Inicio
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Total: strictly 6 slides (slide 0 is ALWAYS Sonando ahora / Destacado para ti)
  const slides: FeaturedSlide[] = [
    {
      id: 'feat-now-playing',
      kicker: isPlaying ? 'Sonando ahora' : 'Destacado para ti',
      title: currentSong.title,
      meta: `${currentSong.artistName} · ${currentSong.albumTitle} · ${currentSong.year}`,
      coverUrl: currentSong.coverUrl,
      cropBorder: currentSong.cropBorder,
      palette: currentSong.palette,
      primaryLabel: isPlaying ? 'Pausar' : 'Reproducir',
      onPrimary: () => onPlaySong(currentSong),
      secondaryLabel: 'Aleatorio',
      onSecondary: onShuffleAll,
      onCoverClick: () => onGoToAlbum(currentSong.albumId),
    },
    ...randomSlideSeeds,
  ];

  // Extended slides with boundary clones for seamless infinite swiping
  const extendedSlides = [
    {
      ...slides[slides.length - 1],
      renderKey: `clone-prev-${slides[slides.length - 1].id}`,
      isClone: true,
    },
    ...slides.map((s) => ({ ...s, renderKey: s.id, isClone: false })),
    {
      ...slides[0],
      renderKey: `clone-next-${slides[0].id}`,
      isClone: true,
    },
  ];

  const jumpToDomIndex = useCallback((domIdx: number) => {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0) return;
    isJumpingRef.current = true;
    const prevSnap = container.style.scrollSnapType;
    container.style.scrollSnapType = 'none';
    container.scrollLeft = domIdx * container.clientWidth;
    requestAnimationFrame(() => {
      if (carouselRef.current) {
        carouselRef.current.style.scrollSnapType = prevSnap;
      }
      isJumpingRef.current = false;
    });
  }, []);

  const settleInfiniteBoundary = useCallback(() => {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0 || isJumpingRef.current) return;
    const rawPos = container.scrollLeft / container.clientWidth;
    const domIdx = Math.round(rawPos);
    if (Math.abs(rawPos - domIdx) > 0.08) return;
    if (domIdx === 0) {
      activeSlideRef.current = slides.length - 1;
      setActiveSlide(slides.length - 1);
      jumpToDomIndex(slides.length);
    } else if (domIdx === slides.length + 1) {
      activeSlideRef.current = 0;
      setActiveSlide(0);
      jumpToDomIndex(1);
    }
  }, [jumpToDomIndex, slides.length]);

  useEffect(() => {
    const container = carouselRef.current;
    if (!container) return;

    const syncPosition = () => {
      if (container.clientWidth === 0) return;
      const targetDomIdx = initializedRef.current ? activeSlideRef.current + 1 : 1;
      jumpToDomIndex(targetDomIdx);
      initializedRef.current = true;
    };

    syncPosition();

    const ro = new ResizeObserver(syncPosition);
    ro.observe(container);
    container.addEventListener('scrollend', settleInfiniteBoundary, { passive: true });

    return () => {
      ro.disconnect();
      container.removeEventListener('scrollend', settleInfiniteBoundary);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, [jumpToDomIndex, settleInfiniteBoundary]);

  const scrollToSlide = (realIndex: number) => {
    const normalized = ((realIndex % slides.length) + slides.length) % slides.length;
    activeSlideRef.current = normalized;
    setActiveSlide(normalized);
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0) return;
    container.scrollTo({
      left: (normalized + 1) * container.clientWidth,
      behavior: 'smooth',
    });
  };

  const stepSlide = (delta: -1 | 1) => {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0 || isJumpingRef.current) return;
    const currentDomIdx = Math.round(container.scrollLeft / container.clientWidth);
    const nextDomIdx = Math.max(0, Math.min(slides.length + 1, currentDomIdx + delta));
    const nextReal =
      nextDomIdx === 0
        ? slides.length - 1
        : nextDomIdx === slides.length + 1
          ? 0
          : nextDomIdx - 1;
    activeSlideRef.current = nextReal;
    setActiveSlide(nextReal);
    container.scrollTo({
      left: nextDomIdx * container.clientWidth,
      behavior: 'smooth',
    });
  };

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0 || isJumpingRef.current) return;
    const domIdx = Math.round(container.scrollLeft / container.clientWidth);
    const realIdx =
      domIdx === 0
        ? slides.length - 1
        : domIdx === slides.length + 1
          ? 0
          : domIdx - 1;
    if (realIdx !== activeSlideRef.current && realIdx >= 0 && realIdx < slides.length) {
      activeSlideRef.current = realIdx;
      setActiveSlide(realIdx);
    }

    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(settleInfiniteBoundary, 140);
  };

  const renderSongCardGrid = (list: Song[]) => (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {list.slice(0, 6).map((song, idx) => {
        const active = currentSong.id === song.id;
        return (
          <motion.div
            key={song.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03, duration: 0.22 }}
            onClick={() => onPlaySong(song, list)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPlaySong(song, list);
              }
            }}
            className={cn(
              'group cursor-pointer rounded-[26px] p-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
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
                className="aspect-square w-full rounded-[18px]"
                imgClassName="group-hover:scale-105"
              />
              <span
                className={cn(
                  'absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] shadow-md transition-all duration-200',
                  active
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                )}
              >
                {active && isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                )}
              </span>
            </div>

            <p
              className={cn(
                'mt-3 truncate px-0.5 text-[14px] font-semibold leading-snug',
                active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
              )}
            >
              {song.title}
            </p>
            <p className="mt-0.5 truncate px-0.5 text-[12px] text-[var(--md-on-surface-variant)]">
              {song.artistName}
            </p>
          </motion.div>
        );
      })}
    </div>
  );

  const renderSection = (id: HomeSectionConfig['id']) => {
    switch (id) {
      case 'moods':
        return (
          <section key="home-moods" aria-labelledby="section-moods">
            <div className="mb-4">
              <h2
                id="section-moods"
                className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
              >
                Según tu ánimo o actividad
              </h2>
              <p className="mt-0.5 text-sm text-[var(--md-on-surface-variant)]">
                Playlists automáticas listas para cada momento
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {moodPlaylists.map((mood) => (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => mood.songs[0] && onShuffleQueue(mood.songs)}
                  className="group relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-[26px] p-4 text-left text-white shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  style={{ background: mood.gradient }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-[19px] font-bold leading-tight">
                      {mood.title}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-colors group-hover:bg-white/30">
                      <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                    </span>
                  </div>
                  <p className="text-[11px] font-medium leading-snug text-white/85">
                    {mood.subtitle} ·{' '}
                    <span className="tabular-nums">{mood.songs.length} temas</span>
                  </p>
                </button>
              ))}
            </div>
          </section>
        );

      case 'recommendations':
        return (
          <section key="home-recommendations" aria-labelledby="section-recomendaciones">
            <div className="mb-4">
              <h2
                id="section-recomendaciones"
                className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
              >
                Recomendaciones para ti
              </h2>
              <p className="mt-0.5 text-sm text-[var(--md-on-surface-variant)]">
                Basadas en tus artistas y géneros favoritos
              </p>
            </div>
            {renderSongCardGrid(recommendedSongs)}
          </section>
        );

      case 'recently-added':
        return (
          <section key="home-recently-added" aria-labelledby="section-agregados">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2
                id="section-agregados"
                className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
              >
                Agregados recientemente
              </h2>
              <button
                type="button"
                onClick={onSeeAllMusic}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[var(--md-primary)] transition-colors hover:bg-[var(--md-primary-container)]/45"
              >
                <span className="whitespace-nowrap">Ver todo</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-6 lg:overflow-visible">
              {recentlyAddedSongs.map((song) => {
                const active = currentSong.id === song.id;
                return (
                  <div
                    key={song.id}
                    onClick={() => onPlaySong(song, recentlyAddedSongs)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPlaySong(song, recentlyAddedSongs);
                      }
                    }}
                    className="group w-[152px] shrink-0 cursor-pointer rounded-[24px] p-2.5 transition-colors hover:bg-[var(--md-surface-container)] lg:w-auto"
                  >
                    <div className="relative">
                      <ArtworkImage
                        src={song.coverUrl}
                        alt={song.title}
                        palette={song.palette}
                        cropBorder={song.cropBorder}
                        className="aspect-square w-full rounded-[18px]"
                        imgClassName="group-hover:scale-105"
                      />
                      <span
                        className={cn(
                          'absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] shadow-md transition-all duration-200',
                          active
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                        )}
                      >
                        {active && isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                        )}
                      </span>
                    </div>
                    <p
                      className={cn(
                        'mt-3 truncate text-[14px] font-semibold',
                        active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                      )}
                    >
                      {song.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--md-on-surface-variant)]">
                      {song.artistName}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'recently-played':
        return (
          <section key="home-recently-played" aria-labelledby="section-escuchados">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2
                id="section-escuchados"
                className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
              >
                Escuchados recientemente
              </h2>
              <button
                type="button"
                onClick={onSeeAllMusic}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[var(--md-primary)] transition-colors hover:bg-[var(--md-primary-container)]/45"
              >
                <span className="whitespace-nowrap">Ver todo</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-6 lg:overflow-visible">
              {recentSongs.slice(0, 6).map((song) => {
                const active = currentSong.id === song.id;
                return (
                  <div
                    key={song.id}
                    onClick={() => onPlaySong(song, recentSongs)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPlaySong(song, recentSongs);
                      }
                    }}
                    className="group w-[152px] shrink-0 cursor-pointer rounded-[24px] p-2.5 transition-colors hover:bg-[var(--md-surface-container)] lg:w-auto"
                  >
                    <div className="relative">
                      <ArtworkImage
                        src={song.coverUrl}
                        alt={song.title}
                        palette={song.palette}
                        cropBorder={song.cropBorder}
                        className="aspect-square w-full rounded-[18px]"
                        imgClassName="group-hover:scale-105"
                      />
                      <span
                        className={cn(
                          'absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] shadow-md transition-all duration-200',
                          active
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                        )}
                      >
                        {active && isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                        )}
                      </span>
                    </div>
                    <p
                      className={cn(
                        'mt-3 truncate text-[14px] font-semibold',
                        active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                      )}
                    >
                      {song.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--md-on-surface-variant)]">
                      {song.artistName}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'my-playlists':
        return (
          <section key="home-my-playlists" aria-labelledby="section-mis-playlists">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2
                id="section-mis-playlists"
                className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
              >
                Mis Playlist
              </h2>
              <button
                type="button"
                onClick={onSeeAllPlaylists}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[var(--md-primary)] transition-colors hover:bg-[var(--md-primary-container)]/45"
              >
                <span className="whitespace-nowrap">Ver todas</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {playlists.slice(0, 4).map((pl) => {
                const items = getPlaylistSongs(pl);
                const swatch = PALETTES[pl.palette]?.swatch ?? '#9E4A2E';
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onGoToPlaylist(pl.id)}
                    className="group flex items-center gap-3.5 rounded-[24px] bg-[var(--md-surface-container-low)] p-3 text-left transition-colors hover:bg-[var(--md-surface-container)]"
                  >
                    <div
                      className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[16px]"
                      style={
                        pl.smartKind === 'favorites'
                          ? { background: 'linear-gradient(135deg, #B84A39 0%, #8C314E 100%)' }
                          : pl.smartKind === 'most-played'
                            ? { background: 'linear-gradient(135deg, #4B3C78 0%, #264F73 100%)' }
                            : items.length === 0
                              ? { background: `linear-gradient(135deg, ${swatch}DD, ${swatch}88)` }
                              : undefined
                      }
                    >
                      {pl.smartKind === 'favorites' ? (
                        <Heart className="h-6 w-6 fill-white/95 text-white/95" />
                      ) : pl.smartKind === 'most-played' ? (
                        <Flame className="h-6 w-6 text-white/95" />
                      ) : items[0] ? (
                        <ArtworkImage
                          src={items[0].coverUrl}
                          alt={pl.name}
                          palette={pl.palette}
                          cropBorder={items[0].cropBorder}
                          className="h-full w-full"
                        />
                      ) : (
                        <ListMusic className="h-6 w-6 text-white/90" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-[var(--md-on-surface)]">
                        {pl.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs tabular-nums text-[var(--md-on-surface-variant)]">
                        {items.length} {items.length === 1 ? 'canción' : 'canciones'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );

      case 'most-played':
        return (
          <section key="home-most-played" aria-labelledby="section-mas-escuchados">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2
                id="section-mas-escuchados"
                className="font-display text-[22px] font-bold tracking-tight text-[var(--md-on-surface)]"
              >
                Más escuchados
              </h2>
              <button
                type="button"
                onClick={onSeeMostPlayed}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[var(--md-primary)] transition-colors hover:bg-[var(--md-primary-container)]/45"
              >
                <span className="whitespace-nowrap">Playlist</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-2 lg:gap-x-6">
              {mostPlayedSongs.slice(0, 6).map((song, idx) => {
                const active = currentSong.id === song.id;
                const plays = playCounts[song.id] ?? 0;
                return (
                  <div
                    key={song.id}
                    onClick={() => onPlaySong(song, mostPlayedSongs)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPlaySong(song, mostPlayedSongs);
                      }
                    }}
                    className={cn(
                      'group flex cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--md-primary)]',
                      active
                        ? 'bg-[var(--md-secondary-container)]/80'
                        : 'hover:bg-[var(--md-surface-container)]'
                    )}
                  >
                    <div className="flex w-6 shrink-0 items-center justify-center">
                      {active ? (
                        <PlayingBars isPlaying={isPlaying} />
                      ) : (
                        <span className="tabular-nums text-sm font-semibold text-[var(--md-on-surface-variant)]">
                          {idx + 1}
                        </span>
                      )}
                    </div>

                    <ArtworkImage
                      src={song.coverUrl}
                      alt={song.title}
                      palette={song.palette}
                      cropBorder={song.cropBorder}
                      className="h-12 w-12 shrink-0 rounded-xl"
                    />

                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'truncate text-[14px] font-semibold',
                          active ? 'text-[var(--md-primary)]' : 'text-[var(--md-on-surface)]'
                        )}
                      >
                        {song.title}
                      </p>
                      <p className="truncate text-[12px] text-[var(--md-on-surface-variant)]">
                        <span>{song.artistName}</span>
                        <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                        <span className="tabular-nums">{plays} reprod.</span>
                        <span aria-hidden="true" className="mx-1.5 opacity-55">·</span>
                        <span className="tabular-nums">{formatDuration(song.duration)}</span>
                      </p>
                    </div>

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
                      onPlay={() => onPlaySong(song, mostPlayedSongs)}
                      onPlayNext={() => onPlayNext(song)}
                      onToggleFavorite={() => onToggleFavorite(song.id)}
                      onAddToPlaylist={() => onAddToPlaylist(song)}
                      onGoToAlbum={() => onGoToAlbum(song.albumId)}
                      onGoToArtist={() => onGoToArtist(song.artistId)}
                      onDeleteSong={() => onDeleteSong(song)}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-10 pb-8"
    >
      {/* Greeting & Swipeable 6-Slide Destacado para ti Carousel (always pinned first!) */}
      <section aria-labelledby="home-greeting">
        <h1
          id="home-greeting"
          className="font-display text-[32px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[40px]"
          style={{ textWrap: 'balance' }}
        >
          {greeting}
        </h1>
        <p className="mt-1 text-[15px] text-[var(--md-on-surface-variant)]">
          {subtitle}
        </p>

        <div className="relative mx-auto mt-6 w-full max-w-[460px]">
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[32px]"
          >
            {extendedSlides.map((slide) => {
              const isHeroPlaying = slide.id === 'feat-now-playing';
              return (
                <div
                  key={slide.renderKey}
                  aria-hidden={slide.isClone || undefined}
                  className={cn(
                    'flex w-full shrink-0 snap-start snap-always flex-col overflow-hidden md-theme-transition',
                    isHeroPlaying
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                      : 'bg-[var(--md-surface-container)] text-[var(--md-on-surface)]'
                  )}
                >
                  {/* Top Full-Bleed Artwork */}
                  <button
                    type="button"
                    onClick={slide.onCoverClick ?? slide.onPrimary}
                    aria-label={slide.title}
                    className="group relative aspect-square w-full shrink-0 overflow-hidden rounded-b-[28px]"
                  >
                    {slide.coverUrl ? (
                      <ArtworkImage
                        src={slide.coverUrl}
                        alt={slide.title}
                        palette={slide.palette}
                        cropBorder={slide.cropBorder}
                        className="h-full w-full"
                        imgClassName="group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center text-white"
                        style={{
                          background:
                            slide.gradient ??
                            'linear-gradient(135deg, var(--md-primary), var(--md-tertiary))',
                        }}
                      >
                        <ListMusic className="h-20 w-20 opacity-90" strokeWidth={1.5} />
                      </div>
                    )}
                  </button>

                  {/* Bottom Details & Actions */}
                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                    <div>
                      <p
                        className={cn(
                          'text-[13px] font-medium',
                          isHeroPlaying
                            ? 'text-[var(--md-on-primary-container)]/75'
                            : 'text-[var(--md-primary)]'
                        )}
                      >
                        {slide.kicker}
                      </p>
                      <h2 className="font-display mt-1 line-clamp-2 text-[26px] font-bold leading-[1.12] tracking-tight sm:text-[30px]">
                        {slide.title}
                      </h2>
                      <p
                        className={cn(
                          'mt-1.5 truncate text-[14px] font-medium',
                          isHeroPlaying
                            ? 'text-[var(--md-on-primary-container)]/80'
                            : 'text-[var(--md-on-surface-variant)]'
                        )}
                      >
                        {slide.meta}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={slide.onPrimary}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--md-primary)] px-5 py-2.5 text-[14px] font-semibold text-[var(--md-on-primary)] transition-transform hover:brightness-105"
                      >
                        {isHeroPlaying && isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                        )}
                        <span className="whitespace-nowrap">{slide.primaryLabel}</span>
                      </motion.button>

                      {slide.onSecondary && slide.secondaryLabel && (
                        <button
                          type="button"
                          onClick={slide.onSecondary}
                          className={cn(
                            'inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold transition-colors',
                            isHeroPlaying
                              ? 'bg-[var(--md-on-primary-container)]/12 text-[var(--md-on-primary-container)] hover:bg-[var(--md-on-primary-container)]/18'
                              : 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] hover:brightness-95'
                          )}
                        >
                          {isHeroPlaying && <Shuffle className="h-4 w-4" />}
                          <span className="whitespace-nowrap">{slide.secondaryLabel}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Centered Slide Dots + Subtle Desktop Prev/Next Buttons */}
          <div className="relative mt-3.5 flex min-h-[32px] items-center justify-center px-1">
            <div
              className="flex items-center justify-center gap-1.5"
              role="tablist"
              aria-label="Destacados"
            >
              {slides.map((s, idx) => {
                const active = idx === activeSlide;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Destacado ${idx + 1}: ${s.title}`}
                    onClick={() => scrollToSlide(idx)}
                    className={cn(
                      'h-2 rounded-full transition-all duration-300',
                      active
                        ? 'w-7 bg-[var(--md-primary)]'
                        : 'w-2 bg-[var(--md-outline-variant)] hover:bg-[var(--md-outline)]'
                    )}
                  />
                );
              })}
            </div>

            <div className="absolute right-0 hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => stepSlide(-1)}
                aria-label="Anterior destacado"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => stepSlide(1)}
                aria-label="Siguiente destacado"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)] active:scale-95"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Customizable Home Sections */}
      {homeSections.filter((s) => s.visible).map((s) => renderSection(s.id))}
    </motion.div>
  );
}
