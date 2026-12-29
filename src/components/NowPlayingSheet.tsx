import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Disc3,
  Heart,
  Info,
  ListEnd,
  ListMusic,
  ListPlus,
  MessageSquareQuote,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Speaker,
  Trash2,
  UserRound,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LyricLine, PlayerBgMode, RepeatMode, Song } from '@/src/types/music';
import { ArtworkImage } from './ArtworkImage';
import { AudioOutputModal } from './AudioOutputModal';
import { FloatingMenuPortal } from './FloatingMenuPortal';
import { PlayingBars } from './PlayingBars';
import { AboutSongModal } from './AboutSongModal';
import { LyricsEditorModal } from './LyricsEditorModal';
import { PALETTES } from '@/src/data/palettes';
import {
  buildVividCoverColors,
  CoverColorInfo,
  extractCoverColorInfo,
} from '@/src/utils/coverColor';
import { cn, formatDuration } from '@/src/utils/format';
import { DEFAULT_ARTIST_SEPARATORS, getSongArtistNames } from '@/src/utils/multiTag';

type ActivePanel = 'artwork' | 'lyrics' | 'queue';

interface PillBarSliderProps {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  ariaLabel: string;
}

/**
 * Thick Material You pill progress/volume bar with NO circular thumb.
 * Supports smooth click, pointer drag, and keyboard accessibility.
 */
function PillBarSlider({
  value,
  min = 0,
  max,
  onChange,
  ariaLabel,
}: PillBarSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const safeMax = Math.max(0.0001, max - min);
  const ratio = Math.max(0, Math.min(1, (value - min) / safeMax));

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const nextRatio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChange(min + nextRatio * safeMax);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(2))}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        const step = safeMax * 0.05;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onChange(Math.min(max, value + step));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onChange(Math.max(min, value - step));
        }
      }}
      className="group relative flex h-8 w-full cursor-pointer touch-none items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
    >
      <div
        className={cn(
          'relative h-3 w-full overflow-hidden rounded-full bg-black/[0.15] ring-1 ring-inset ring-black/[0.06] transition-transform duration-150 dark:bg-white/[0.20] dark:ring-white/[0.10]',
          dragging ? 'scale-y-[1.22]' : 'group-hover:scale-y-[1.12]'
        )}
      >
        <div
          className="h-full origin-left rounded-full bg-[var(--md-primary)] transition-[width] duration-75 ease-out"
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

interface NowPlayingSheetProps {
  open: boolean;
  song: Song;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  isFavorite: boolean;
  playCount: number;
  queue: Song[];
  lyrics: LyricLine[];
  hasCustomLyrics: boolean;
  playerBgMode?: PlayerBgMode;
  isDark?: boolean;
  hideVolumeBar?: boolean;
  multiArtistSupport?: boolean;
  artistSeparators?: string[];
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onSetMuteVolume: () => void;
  onSetMaxVolume: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onPlayNext: (song: Song) => void;
  onAddToQueue: (song: Song) => void;
  onAddToPlaylist: (song: Song) => void;
  onSaveLyrics: (songId: string, lines: LyricLine[]) => void;
  onClearLyrics: (songId: string) => void;
  onPlayFromQueue: (songId: string) => void;
  onGoToAlbum: (albumId: string) => void;
  onGoToArtist: (artistId: string) => void;
  onDeleteSong?: (song: Song) => void;
  selectedOutputDeviceId?: string;
  onSelectOutputDevice?: (deviceId: string, label: string) => void;
}

export function NowPlayingSheet({
  open,
  song,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isShuffle,
  repeatMode,
  isFavorite,
  playCount,
  queue,
  lyrics,
  hasCustomLyrics,
  playerBgMode = 'default',
  isDark = false,
  hideVolumeBar = false,
  multiArtistSupport = true,
  artistSeparators = DEFAULT_ARTIST_SEPARATORS,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onSetMuteVolume,
  onSetMaxVolume,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onSaveLyrics,
  onClearLyrics,
  onPlayFromQueue,
  onGoToAlbum,
  onGoToArtist,
  onDeleteSong,
  selectedOutputDeviceId = 'default',
  onSelectOutputDevice,
}: NowPlayingSheetProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>('artwork');
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [lyricsEditorOpen, setLyricsEditorOpen] = useState(false);
  const [outputOpen, setOutputOpen] = useState(false);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const [extractedCoverColor, setExtractedCoverColor] = useState<{
    coverUrl: string;
    info: CoverColorInfo;
  } | null>(null);

  const isNonDefaultBg = playerBgMode !== 'default';
  const hasCover = Boolean(song.coverUrl) && failedCoverUrl !== song.coverUrl;
  const hasBlurCover = playerBgMode === 'blur' && hasCover;

  useEffect(() => {
    if (!open || !isNonDefaultBg || !hasCover || !song.coverUrl) return;
    let cancelled = false;
    const targetUrl = song.coverUrl;
    extractCoverColorInfo(targetUrl).then((info) => {
      if (!cancelled && info) {
        setExtractedCoverColor({ coverUrl: targetUrl, info });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, isNonDefaultBg, hasCover, song.coverUrl]);

  const activeCoverInfo =
    extractedCoverColor?.coverUrl === song.coverUrl ? extractedCoverColor.info : null;

  const vividColors = useMemo(() => {
    const seedHex =
      activeCoverInfo?.hex ??
      song.accentHex ??
      PALETTES[song.palette]?.swatch ??
      '#9E4A2E';
    const isMono = activeCoverInfo?.isMonochrome ?? song.palette === 'monocromo';
    return buildVividCoverColors(seedHex, isMono);
  }, [activeCoverInfo, song.accentHex, song.palette]);

  const playerCssVars = useMemo<CSSProperties | undefined>(() => {
    if (playerBgMode === 'default') {
      if (!hasCover && isDark) {
        return { '--md-surface': '#000000' } as CSSProperties;
      }
      return undefined;
    }

    if (!hasCover) {
      return {
        '--md-surface': '#000000',
        '--md-surface-container-low': '#141416',
        '--md-surface-container': '#1C1C1F',
        '--md-surface-container-high': '#26262A',
        '--md-surface-container-highest': '#323238',
        '--md-on-surface': '#FFFFFF',
        '--md-on-surface-variant': 'rgba(255, 255, 255, 0.72)',
        '--md-primary': '#FFFFFF',
        '--md-on-primary': '#000000',
        '--md-primary-container': 'rgba(255, 255, 255, 0.2)',
        '--md-on-primary-container': '#FFFFFF',
        '--md-outline-variant': 'rgba(255, 255, 255, 0.16)',
      } as CSSProperties;
    }

    if (playerBgMode === 'colored') {
      return {
        '--md-surface': vividColors.vividBg,
        '--md-surface-container-low': vividColors.vividBgDeep,
        '--md-surface-container': vividColors.vividContainer,
        '--md-surface-container-high': 'rgba(255, 255, 255, 0.18)',
        '--md-surface-container-highest': 'rgba(255, 255, 255, 0.26)',
        '--md-on-surface': '#FFFFFF',
        '--md-on-surface-variant': 'rgba(255, 255, 255, 0.82)',
        '--md-primary': '#FFFFFF',
        '--md-on-primary': vividColors.vividBg,
        '--md-primary-container': 'rgba(255, 255, 255, 0.24)',
        '--md-on-primary-container': '#FFFFFF',
        '--md-outline-variant': vividColors.outlineVariant,
      } as CSSProperties;
    }

    // Gradient & Blur share crisp dark-independent contrast tokens
    return {
      '--md-surface': '#000000',
      '--md-surface-container-low': '#141418',
      '--md-surface-container': '#1C1C22',
      '--md-surface-container-high': 'rgba(255, 255, 255, 0.14)',
      '--md-surface-container-highest': 'rgba(255, 255, 255, 0.22)',
      '--md-on-surface': '#FFFFFF',
      '--md-on-surface-variant': 'rgba(255, 255, 255, 0.78)',
      '--md-primary': vividColors.accent,
      '--md-on-primary': vividColors.onAccent,
      '--md-primary-container': 'rgba(255, 255, 255, 0.2)',
      '--md-on-primary-container': '#FFFFFF',
      '--md-outline-variant': vividColors.outlineVariant,
    } as CSSProperties;
  }, [playerBgMode, hasCover, isDark, vividColors]);

  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const activeLyricRef = useRef<HTMLButtonElement | null>(null);

  const safeDuration = Math.max(1, duration || song.duration);
  const effectiveVolume = isMuted ? 0 : volume;

  const isSyncedLyrics = useMemo(
    () => lyrics.some((line) => typeof line.time === 'number' && Number.isFinite(line.time)),
    [lyrics]
  );

  const activeLyricIndex = useMemo(() => {
    if (!isSyncedLyrics) return -1;
    let currentIdx = -1;
    for (let i = 0; i < lyrics.length; i += 1) {
      const t = lyrics[i].time;
      if (typeof t === 'number' && currentTime >= t - 0.15) {
        currentIdx = i;
      }
    }
    return currentIdx;
  }, [lyrics, isSyncedLyrics, currentTime]);

  // Smooth auto-scroll active synced lyric into center view
  useEffect(() => {
    if (activePanel === 'lyrics' && isSyncedLyrics && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLyricIndex, activePanel, isSyncedLyrics, song.id]);

  // Reset popovers when player closes
  useEffect(() => {
    if (!open && menuOpen) setMenuOpen(false);
    if (!open && outputOpen) setOutputOpen(false);
  }, [open, menuOpen, outputOpen]);

  const togglePanel = (target: ActivePanel) => {
    setActivePanel((prev) => (prev === target ? 'artwork' : target));
  };

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Reproductor en pantalla completa"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          style={playerCssVars}
          className={cn(
            'fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[var(--md-surface)] md-theme-transition',
            isNonDefaultBg && 'dark'
          )}
        >
          {/* Ambient Material You Player Background */}
          {playerBgMode === 'default' && hasCover && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-90 transition-all duration-700"
              style={{
                background:
                  'radial-gradient(ellipse 90% 55% at 50% 8%, var(--md-glow), transparent 72%)',
              }}
            />
          )}
          {playerBgMode === 'colored' && hasCover && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-all duration-700"
              style={{
                backgroundColor: vividColors.vividBg,
              }}
            />
          )}
          {playerBgMode === 'gradient' && hasCover && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-all duration-700"
              style={{
                background: `linear-gradient(to bottom, ${vividColors.gradientTop} 0%, ${vividColors.gradientMid} 44%, #000000 88%, #000000 100%)`,
              }}
            />
          )}
          {hasBlurCover && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700"
            >
              <img
                src={song.coverUrl}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setFailedCoverUrl(song.coverUrl)}
                className="h-full w-full scale-110 object-cover blur-[18px] saturate-125 transition-all duration-700"
              />
              <div
                className="absolute inset-0 transition-colors duration-700"
                style={{
                  background:
                    'linear-gradient(to bottom, rgba(0, 0, 0, 0.22) 0%, rgba(0, 0, 0, 0.34) 48%, rgba(0, 0, 0, 0.68) 100%)',
                }}
              />
            </div>
          )}

          {/* Top Bar */}
          <header className="relative z-10 flex shrink-0 items-center justify-between px-4 py-3 sm:px-8 sm:py-4">
            <button
              type="button"
              onClick={onClose}
              aria-label="Minimizar reproductor"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--md-on-surface)] transition-colors hover:bg-black/[0.08] dark:hover:bg-white/[0.14]"
            >
              <ChevronDown className="h-6 w-6" />
            </button>

            <div className="min-w-0 text-center">
              <p className="text-[12px] font-medium text-[var(--md-on-surface-variant)]">
                Reproduciendo ahora
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToAlbum(song.albumId);
                }}
                className="max-w-[220px] truncate text-[13px] font-semibold text-[var(--md-on-surface)] hover:underline sm:max-w-xs"
              >
                {song.albumTitle}
              </button>
            </div>

            {/* Balance spacer keeping album title centered */}
            <div className="h-11 w-11 shrink-0" aria-hidden="true" />
          </header>

          {/* Body: Left Visual/Lyrics/Queue + Right Controls */}
          <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center justify-center overflow-y-auto px-6 pb-8 pt-2 sm:px-10 lg:flex-row lg:gap-14 lg:overflow-visible">
            {/* Left Panel: Artwork / Synced Lyrics / Queue */}
            <AnimatePresence mode="wait">
              {activePanel === 'artwork' && (
                <motion.div
                  key="artwork-panel"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.24 }}
                  className="flex w-full max-w-[320px] shrink-0 flex-col items-center sm:max-w-[340px] lg:max-w-[400px]"
                >
                  <motion.div
                    animate={{ scale: isPlaying ? 1 : 0.89 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    className="w-full"
                  >
                    <ArtworkImage
                      src={song.coverUrl}
                      alt={`Portada de ${song.albumTitle}`}
                      palette={song.palette}
                      cropBorder={song.cropBorder}
                      onError={() => setFailedCoverUrl(song.coverUrl)}
                      className="aspect-square w-full rounded-[32px] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.35)]"
                    />
                  </motion.div>
                </motion.div>
              )}

              {activePanel === 'lyrics' && (
                <motion.div
                  key="lyrics-panel"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 14 }}
                  transition={{ duration: 0.22 }}
                  className="ui-glass-player-btn flex h-[320px] w-full max-w-md shrink-0 flex-col overflow-hidden rounded-[28px] bg-black/[0.05] p-5 ring-1 ring-inset ring-black/[0.06] dark:bg-white/[0.07] dark:ring-white/[0.11] sm:h-[360px] lg:h-[460px]"
                >
                  <div className="mb-3 flex items-center justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
                        Letras
                      </h3>
                      {lyrics.length > 0 && (
                        <p className="text-[11px] text-[var(--md-on-surface-variant)]">
                          {isSyncedLyrics ? 'Sincronizadas · Pulsa una línea para saltar' : 'Texto plano'}
                        </p>
                      )}
                    </div>

                    {lyrics.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setLyricsEditorOpen(true)}
                        aria-label="Editar letras"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-black/[0.08] hover:text-[var(--md-on-surface)] dark:hover:bg-white/[0.14]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {lyrics.length === 0 ? (
                    /* Diálogo: Letras no disponibles */
                    <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/[0.08] text-[var(--md-on-surface-variant)] dark:bg-white/[0.12]">
                        <MessageSquareQuote className="h-6 w-6" />
                      </div>
                      <h4 className="font-display mt-4 text-lg font-bold text-[var(--md-on-surface)]">
                        Letras no disponibles
                      </h4>
                      <p className="mt-1.5 max-w-[260px] text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                        Esta canción aún no tiene letra guardada. Puedes añadirla manualmente en texto normal o formato sincronizado LRC.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLyricsEditorOpen(true)}
                        className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--md-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--md-on-primary)] transition-transform active:scale-95"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Añadir letras</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 space-y-3 overflow-y-auto px-1 py-8">
                      {lyrics.map((line, idx) => {
                        const isActive = isSyncedLyrics && idx === activeLyricIndex;
                        const isPast = isSyncedLyrics && activeLyricIndex > idx;
                        const clickable = typeof line.time === 'number';
                        return (
                          <button
                            key={`${idx}-${line.text.slice(0, 12)}`}
                            ref={isActive ? activeLyricRef : null}
                            type="button"
                            disabled={!clickable}
                            onClick={() => {
                              if (typeof line.time === 'number') onSeek(line.time);
                            }}
                            className={cn(
                              'block w-full origin-left rounded-xl px-2 py-1 text-left transition-all duration-300',
                              clickable ? 'cursor-pointer hover:opacity-100' : 'cursor-default',
                              isSyncedLyrics
                                ? isActive
                                  ? 'font-display scale-[1.03] text-[22px] font-bold leading-snug text-[var(--md-primary)] opacity-100 sm:text-[24px]'
                                  : isPast
                                    ? 'font-display text-[17px] font-semibold leading-snug text-[var(--md-on-surface)] opacity-45'
                                    : 'font-display text-[17px] font-semibold leading-snug text-[var(--md-on-surface)] opacity-60'
                                : 'text-[16px] font-medium leading-relaxed text-[var(--md-on-surface)]'
                            )}
                          >
                            {line.text}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {activePanel === 'queue' && (
                <motion.div
                  key="queue-panel"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 14 }}
                  transition={{ duration: 0.22 }}
                  className="ui-glass-player-btn flex h-[320px] w-full max-w-md shrink-0 flex-col overflow-hidden rounded-[28px] bg-black/[0.05] p-4 ring-1 ring-inset ring-black/[0.06] dark:bg-white/[0.07] dark:ring-white/[0.11] sm:h-[360px] lg:h-[460px]"
                >
                  <div className="mb-3 flex items-baseline justify-between px-1">
                    <h3 className="font-display text-lg font-semibold text-[var(--md-on-surface)]">
                      A continuación
                    </h3>
                    <span className="tabular-nums text-xs text-[var(--md-on-surface-variant)]">
                      {queue.length} {queue.length === 1 ? 'canción' : 'canciones'}
                    </span>
                  </div>
                  <div className="flex-1 space-y-1 overflow-y-auto pr-1">
                    {queue.map((item) => {
                      const active = item.id === song.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onPlayFromQueue(item.id)}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors',
                            active
                              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                              : 'text-[var(--md-on-surface)] hover:bg-black/[0.07] dark:hover:bg-white/[0.11]'
                          )}
                        >
                          <ArtworkImage
                            src={item.coverUrl}
                            alt={item.title}
                            palette={item.palette}
                            cropBorder={item.cropBorder}
                            className="h-11 w-11 shrink-0 rounded-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{item.title}</p>
                            <p
                              className={cn(
                                'truncate text-xs',
                                active
                                  ? 'text-[var(--md-on-primary-container)]/75'
                                  : 'text-[var(--md-on-surface-variant)]'
                              )}
                            >
                              {item.artistName}
                            </p>
                          </div>
                          {active ? (
                            <PlayingBars
                              isPlaying={isPlaying}
                              colorClass="bg-[var(--md-on-primary-container)]"
                            />
                          ) : (
                            <span className="pr-1 tabular-nums text-xs text-[var(--md-on-surface-variant)]">
                              {formatDuration(item.duration)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Right / Track Info & Controls */}
            <div className="mt-6 flex w-full max-w-[380px] flex-col lg:mt-0 lg:max-w-[420px]">
              {/* Title, Artist, Heart & 3-Dot Floating Menu */}
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-display truncate text-[26px] font-bold leading-tight tracking-tight text-[var(--md-on-surface)] sm:text-[32px]">
                    {song.title}
                  </h2>
                  {(() => {
                    const artistNames = getSongArtistNames(
                      song,
                      multiArtistSupport,
                      artistSeparators
                    );
                    if (artistNames.length > 1) {
                      return (
                        <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-base font-medium text-[var(--md-on-surface-variant)]">
                          {artistNames.map((artistName, idx) => (
                            <span key={artistName} className="inline-flex items-center">
                              {idx > 0 && (
                                <span aria-hidden="true" className="mr-1 opacity-60">
                                  ,
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onGoToArtist(artistName);
                                }}
                                className="hover:text-[var(--md-primary)] hover:underline"
                              >
                                {artistName}
                              </button>
                            </span>
                          ))}
                        </div>
                      );
                    }
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onGoToArtist(song.artistId);
                        }}
                        className="mt-1 truncate text-base font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-primary)] hover:underline"
                      >
                        {song.artistName}
                      </button>
                    );
                  })()}
                </div>

                <div className="flex shrink-0 items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={onToggleFavorite}
                    aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-black/[0.08] active:scale-90 dark:hover:bg-white/[0.14]"
                  >
                    <Heart
                      className={cn(
                        'h-6 w-6 transition-colors',
                        isFavorite && 'fill-[var(--md-primary)] text-[var(--md-primary)]'
                      )}
                    />
                  </button>

                  {/* 3-Dot Options Menu (replaces previous Add to Playlist button) */}
                  <div className="relative">
                    <button
                      ref={menuTriggerRef}
                      type="button"
                      onClick={() => setMenuOpen((prev) => !prev)}
                      aria-label="Más opciones"
                      aria-expanded={menuOpen}
                      className={cn(
                        'flex h-11 w-11 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] transition-colors hover:bg-black/[0.08] hover:text-[var(--md-on-surface)] active:scale-95 dark:hover:bg-white/[0.14]',
                        menuOpen &&
                          'bg-black/[0.10] text-[var(--md-on-surface)] dark:bg-white/[0.16]'
                      )}
                    >
                      <MoreVertical className="h-6 w-6" />
                    </button>

                    <FloatingMenuPortal
                      open={menuOpen}
                      triggerRef={menuTriggerRef}
                      onClose={() => setMenuOpen(false)}
                      respectBottomDock={false}
                      estimatedWidth={244}
                      className="w-60 rounded-[22px]"
                    >
                      <button
                        type="button"
                        onClick={() => runMenuAction(() => onPlayNext(song))}
                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
                      >
                        <SkipForward className="h-4 w-4 shrink-0 text-[var(--md-primary)]" />
                        <span className="whitespace-nowrap">Reproducir a continuación</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => runMenuAction(() => onAddToQueue(song))}
                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
                      >
                        <ListEnd className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
                        <span className="whitespace-nowrap">Añadir a la cola</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => runMenuAction(() => onAddToPlaylist(song))}
                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
                      >
                        <ListPlus className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
                        <span className="whitespace-nowrap">Añadir a playlist</span>
                      </button>

                      <div className="my-1 h-px bg-[var(--md-outline-variant)]/40" />

                      <button
                        type="button"
                        onClick={() =>
                          runMenuAction(() => {
                            onClose();
                            onGoToArtist(song.artistId);
                          })
                        }
                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]"
                      >
                        <UserRound className="h-4 w-4 shrink-0" />
                        <span className="whitespace-nowrap">Artista</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runMenuAction(() => {
                            onClose();
                            onGoToAlbum(song.albumId);
                          })
                        }
                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm text-[var(--md-on-surface-variant)] transition-colors hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)]"
                      >
                        <Disc3 className="h-4 w-4 shrink-0" />
                        <span className="whitespace-nowrap">Álbum</span>
                      </button>

                      <div className="my-1 h-px bg-[var(--md-outline-variant)]/40" />

                      <button
                        type="button"
                        onClick={() => runMenuAction(() => setAboutOpen(true))}
                        className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]"
                      >
                        <Info className="h-4 w-4 shrink-0 text-[var(--md-on-surface-variant)]" />
                        <span className="whitespace-nowrap">Acerca de esta canción</span>
                      </button>

                      {onDeleteSong && (
                        <>
                          <div className="my-1 h-px bg-[var(--md-outline-variant)]/40" />
                          <button
                            type="button"
                            onClick={() => runMenuAction(() => onDeleteSong(song))}
                            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
                          >
                            <Trash2 className="h-4 w-4 shrink-0" />
                            <span className="whitespace-nowrap">Eliminar canción</span>
                          </button>
                        </>
                      )}
                    </FloatingMenuPortal>
                  </div>
                </div>
              </div>

              {/* Thick Pill Progress Bar (no circle thumb) */}
              <div className="mt-5">
                <PillBarSlider
                  value={Math.min(currentTime, safeDuration)}
                  min={0}
                  max={safeDuration}
                  onChange={onSeek}
                  ariaLabel="Progreso de la canción"
                />
                <div className="mt-1 flex items-center justify-between tabular-nums text-[12px] font-medium text-[var(--md-on-surface-variant)]">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(safeDuration)}</span>
                </div>
              </div>

              {/* Main Transport Buttons */}
              <div className="mt-5 flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={onToggleShuffle}
                  aria-label="Modo aleatorio"
                  aria-pressed={isShuffle}
                  className={cn(
                    'relative flex h-12 w-12 items-center justify-center rounded-full transition-colors hover:bg-black/[0.08] dark:hover:bg-white/[0.14]',
                    isShuffle
                      ? 'text-[var(--md-primary)]'
                      : 'text-[var(--md-on-surface-variant)]'
                  )}
                >
                  <Shuffle
                    className={cn(
                      'h-5 w-5 transition-transform duration-200',
                      isShuffle && '-translate-y-0.5'
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--md-primary)] transition-all duration-200',
                      isShuffle ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                    )}
                  />
                </button>

                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Canción anterior"
                  className="ui-glass-player-btn flex h-14 w-14 items-center justify-center rounded-full bg-black/[0.09] text-[var(--md-on-surface)] ring-1 ring-inset ring-black/[0.08] transition-all hover:bg-black/[0.14] active:scale-95 dark:bg-white/[0.12] dark:ring-white/[0.16] dark:hover:bg-white/[0.20]"
                >
                  <SkipBack className="h-6 w-6 fill-current" />
                </button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  animate={{ borderRadius: isPlaying ? 28 : 9999 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
                  className="flex h-[74px] w-[74px] items-center justify-center bg-[var(--md-primary)] text-[var(--md-on-primary)]"
                >
                  {isPlaying ? (
                    <Pause className="h-8 w-8 fill-current" />
                  ) : (
                    <Play className="h-8 w-8 translate-x-[2px] fill-current" />
                  )}
                </motion.button>

                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Siguiente canción"
                  className="ui-glass-player-btn flex h-14 w-14 items-center justify-center rounded-full bg-black/[0.09] text-[var(--md-on-surface)] ring-1 ring-inset ring-black/[0.08] transition-all hover:bg-black/[0.14] active:scale-95 dark:bg-white/[0.12] dark:ring-white/[0.16] dark:hover:bg-white/[0.20]"
                >
                  <SkipForward className="h-6 w-6 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={onCycleRepeat}
                  aria-label={`Repetir: ${
                    repeatMode === 'off'
                      ? 'desactivado'
                      : repeatMode === 'all'
                        ? 'lista'
                        : 'canción'
                  }`}
                  aria-pressed={repeatMode !== 'off'}
                  className={cn(
                    'relative flex h-12 w-12 items-center justify-center rounded-full transition-colors hover:bg-black/[0.08] dark:hover:bg-white/[0.14]',
                    repeatMode !== 'off'
                      ? 'text-[var(--md-primary)]'
                      : 'text-[var(--md-on-surface-variant)]'
                  )}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="h-5 w-5 -translate-y-0.5 transition-transform duration-200" />
                  ) : (
                    <Repeat
                      className={cn(
                        'h-5 w-5 transition-transform duration-200',
                        repeatMode !== 'off' && '-translate-y-0.5'
                      )}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--md-primary)] transition-all duration-200',
                      repeatMode !== 'off' ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                    )}
                  />
                </button>
              </div>

              {/* Volume Panel: Mute (0%) left — Thick Pill Slider — Max (100%) right */}
              {!hideVolumeBar && (
                <div className="mt-6 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onSetMuteVolume}
                    aria-label="Volumen a cero"
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/[0.08] active:scale-90 dark:hover:bg-white/[0.14]',
                      effectiveVolume === 0
                        ? 'text-[var(--md-primary)]'
                        : 'text-[var(--md-on-surface-variant)]'
                    )}
                  >
                    <VolumeX className="h-5 w-5" />
                  </button>

                  <PillBarSlider
                    value={effectiveVolume}
                    min={0}
                    max={1}
                    onChange={onVolumeChange}
                    ariaLabel={`Volumen: ${Math.round(effectiveVolume * 100)}%`}
                  />

                  <button
                    type="button"
                    onClick={onSetMaxVolume}
                    aria-label="Volumen máximo"
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/[0.08] active:scale-90 dark:hover:bg-white/[0.14]',
                      effectiveVolume >= 0.99
                        ? 'text-[var(--md-primary)]'
                        : 'text-[var(--md-on-surface-variant)]'
                    )}
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>
              )}

              {/* Bottom Controls Row: Letras (left), Audio Output (center), Cola (right) */}
              <div
                className={cn(
                  'grid grid-cols-3 items-center justify-items-center',
                  hideVolumeBar ? 'mt-7' : 'mt-4'
                )}
              >
                <button
                  type="button"
                  onClick={() => togglePanel('lyrics')}
                  aria-label="Letras"
                  aria-pressed={activePanel === 'lyrics'}
                  title="Letras"
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-inset transition-colors active:scale-95',
                    activePanel === 'lyrics'
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] ring-black/[0.08] dark:ring-white/[0.18]'
                      : 'ui-glass-player-btn bg-black/[0.08] text-[var(--md-on-surface-variant)] ring-black/[0.07] hover:bg-black/[0.14] hover:text-[var(--md-on-surface)] dark:bg-white/[0.11] dark:ring-white/[0.14] dark:hover:bg-white/[0.18]'
                  )}
                >
                  <MessageSquareQuote className="h-[18px] w-[18px] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setOutputOpen(true)}
                  aria-label="Audio Output"
                  aria-pressed={outputOpen}
                  title="Audio Output"
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-inset transition-colors active:scale-95',
                    outputOpen
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] ring-black/[0.08] dark:ring-white/[0.18]'
                      : 'ui-glass-player-btn bg-black/[0.08] text-[var(--md-on-surface-variant)] ring-black/[0.07] hover:bg-black/[0.14] hover:text-[var(--md-on-surface)] dark:bg-white/[0.11] dark:ring-white/[0.14] dark:hover:bg-white/[0.18]'
                  )}
                >
                  <Speaker className="h-[18px] w-[18px]" />
                </button>

                <button
                  type="button"
                  onClick={() => togglePanel('queue')}
                  aria-label="Cola"
                  aria-pressed={activePanel === 'queue'}
                  title="Cola"
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 ring-inset transition-colors active:scale-95',
                    activePanel === 'queue'
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] ring-black/[0.08] dark:ring-white/[0.18]'
                      : 'ui-glass-player-btn bg-black/[0.08] text-[var(--md-on-surface-variant)] ring-black/[0.07] hover:bg-black/[0.14] hover:text-[var(--md-on-surface)] dark:bg-white/[0.11] dark:ring-white/[0.14] dark:hover:bg-white/[0.18]'
                  )}
                >
                  <ListMusic className="h-[18px] w-[18px] shrink-0" />
                </button>
              </div>
            </div>
          </div>

          {/* Audio Output & Pipeline Modal */}
          <AudioOutputModal
            open={outputOpen}
            song={song}
            isPlaying={isPlaying}
            volume={volume}
            isMuted={isMuted}
            selectedDeviceId={selectedOutputDeviceId}
            onClose={() => setOutputOpen(false)}
            onSelectDevice={(deviceId, label) => onSelectOutputDevice?.(deviceId, label)}
            onVolumeChange={onVolumeChange}
            onSetMuteVolume={onSetMuteVolume}
            onSetMaxVolume={onSetMaxVolume}
          />

          {/* Technical Info Modal */}
          <AboutSongModal
            open={aboutOpen}
            song={song}
            playCount={playCount}
            hasLyrics={lyrics.length > 0}
            isSyncedLyrics={isSyncedLyrics}
            onClose={() => setAboutOpen(false)}
          />

          {/* Manual Lyrics Editor Modal */}
          <LyricsEditorModal
            open={lyricsEditorOpen}
            song={song}
            initialLines={lyrics}
            hasCustomLyrics={hasCustomLyrics}
            onClose={() => setLyricsEditorOpen(false)}
            onSave={onSaveLyrics}
            onClear={onClearLyrics}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
