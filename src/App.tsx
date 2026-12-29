import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Settings, Trash2, UserRound } from 'lucide-react';
import {
  INITIAL_ALBUMS,
  INITIAL_ARTISTS,
  INITIAL_FAVORITE_IDS,
  INITIAL_PLAY_COUNTS,
  INITIAL_PLAYLISTS,
  INITIAL_RECENT_IDS,
  INITIAL_SONGS,
} from '@/src/data/library';
import { applyPaletteToRoot, PALETTES } from '@/src/data/palettes';
import { DEFAULT_LYRICS, parseLyricsInput } from '@/src/data/lyrics';
import { extractAudioMetadata } from '@/src/utils/audioMetadata';
import { CoverColorInfo, extractCoverColorInfo } from '@/src/utils/coverColor';
import { getSongAlbumNames, getSongArtistNames, toTagKey } from '@/src/utils/multiTag';
import {
  deleteLocalTrack,
  loadAllLocalTracks,
  saveLocalTrack,
} from '@/src/utils/localLibraryDb';
import { synthEngine } from '@/src/audio/synthEngine';
import {
  Album,
  AppSettings,
  Artist,
  DEFAULT_ARTIST_SEPARATORS,
  DEFAULT_HOME_SECTIONS,
  DEFAULT_NAV_ITEMS,
  DEFAULT_SETTINGS,
  DEFAULT_USER_PROFILE,
  GridColumns,
  LyricLine,
  PaletteKey,
  Playlist,
  RepeatMode,
  Song,
  TabId,
  UserProfile,
  ViewMode,
} from '@/src/types/music';
import { FloatingMenuPortal } from '@/src/components/FloatingMenuPortal';
import { FloatingNav } from '@/src/components/FloatingNav';
import { GlobalSearchBar } from '@/src/components/GlobalSearchBar';
import { MiniPlayer } from '@/src/components/MiniPlayer';
import { NowPlayingSheet } from '@/src/components/NowPlayingSheet';
import {
  AddSongsToPlaylistModal,
  AddToPlaylistModal,
  CreatePlaylistModal,
} from '@/src/components/PlaylistModals';
import { HomeView } from '@/src/components/Views/HomeView';
import { MusicView } from '@/src/components/Views/MusicView';
import { ArtistsView } from '@/src/components/Views/ArtistsView';
import { AlbumsView } from '@/src/components/Views/AlbumsView';
import { PlaylistsView } from '@/src/components/Views/PlaylistsView';
import { ProfileView } from '@/src/components/Views/ProfileView';
import { SettingsView } from '@/src/components/Views/SettingsView';

const STORAGE_KEY = 'cadencia_state_v1';
const EMPTY_LYRICS: LyricLine[] = [];

interface PersistedState {
  isDark?: boolean;
  settings?: Partial<AppSettings>;
  profile?: Partial<UserProfile>;
  favoriteIds?: string[];
  favoriteAlbumIds?: string[];
  favoriteArtistIds?: string[];
  favoritePlaylistIds?: string[];
  playCounts?: Record<string, number>;
  recentIds?: string[];
  playlists?: Playlist[];
  customLyrics?: Record<string, LyricLine[]>;
  deletedSongIds?: string[];
  volume?: number;
  viewModes?: {
    music: ViewMode;
    artists: ViewMode;
    albums: ViewMode;
    playlists?: ViewMode;
  };
  gridColumns?: {
    music: GridColumns;
    artists: GridColumns;
    albums: GridColumns;
    playlists: GridColumns;
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedState;
  } catch {
    return {};
  }
}

export default function App() {
  const persisted = useMemo(() => loadState(), []);

  // Settings, Theme & Navigation
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = persisted.settings ?? {};
    const validNav =
      Array.isArray(saved.navItems) && saved.navItems.length === DEFAULT_NAV_ITEMS.length
        ? saved.navItems
        : DEFAULT_NAV_ITEMS;
    const validHomeSections =
      Array.isArray(saved.homeSections) &&
      saved.homeSections.length === DEFAULT_HOME_SECTIONS.length
        ? saved.homeSections
        : DEFAULT_HOME_SECTIONS;
    const validArtistSeparators = Array.isArray(saved.artistSeparators)
      ? Array.from(
          new Set(
            saved.artistSeparators
              .filter((sep): sep is string => typeof sep === 'string')
              .map((sep) => sep.trim())
              .filter(Boolean)
          )
        )
      : DEFAULT_ARTIST_SEPARATORS;
    return {
      ...DEFAULT_SETTINGS,
      themeMode:
        saved.themeMode ??
        (typeof persisted.isDark === 'boolean'
          ? persisted.isDark
            ? 'dark'
            : 'light'
          : DEFAULT_SETTINGS.themeMode),
      ...saved,
      pureBlack:
        typeof saved.pureBlack === 'boolean'
          ? saved.pureBlack
          : DEFAULT_SETTINGS.pureBlack,
      uiBlur:
        typeof saved.uiBlur === 'boolean'
          ? saved.uiBlur
          : DEFAULT_SETTINGS.uiBlur,
      multiArtistSupport:
        typeof saved.multiArtistSupport === 'boolean'
          ? saved.multiArtistSupport
          : DEFAULT_SETTINGS.multiArtistSupport,
      artistSeparators: validArtistSeparators,
      navItems: validNav,
      homeSections: validHomeSections,
    };
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );
  const [profile, setProfile] = useState<UserProfile>(() => ({
    ...DEFAULT_USER_PROFILE,
    ...(persisted.profile ?? {}),
    name:
      typeof persisted.profile?.name === 'string' && persisted.profile.name.trim()
        ? persisted.profile.name.trim()
        : DEFAULT_USER_PROFILE.name,
  }));
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('inicio');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);

  // View modes & grid columns per tab
  const [viewModes, setViewModes] = useState<{
    music: ViewMode;
    artists: ViewMode;
    albums: ViewMode;
    playlists: ViewMode;
  }>(() => ({
    music: persisted.viewModes?.music ?? 'list',
    artists: persisted.viewModes?.artists ?? 'grid',
    albums: persisted.viewModes?.albums ?? 'grid',
    playlists: persisted.viewModes?.playlists ?? 'grid',
  }));
  const [gridColumns, setGridColumns] = useState<{
    music: GridColumns;
    artists: GridColumns;
    albums: GridColumns;
    playlists: GridColumns;
  }>(() => ({
    music: persisted.gridColumns?.music ?? 2,
    artists: persisted.gridColumns?.artists ?? 3,
    albums: persisted.gridColumns?.albums ?? 3,
    playlists: persisted.gridColumns?.playlists ?? 2,
  }));

  // Library & User State
  const [deletedSongIds, setDeletedSongIds] = useState<string[]>(
    () => (Array.isArray(persisted.deletedSongIds) ? persisted.deletedSongIds : [])
  );
  const [songs, setSongs] = useState<Song[]>(() => {
    const deleted = new Set(
      Array.isArray(persisted.deletedSongIds) ? persisted.deletedSongIds : []
    );
    const filtered = INITIAL_SONGS.filter((s) => !deleted.has(s.id));
    return filtered.length > 0 ? filtered : INITIAL_SONGS;
  });
  const [albums] = useState(INITIAL_ALBUMS);
  const [artists] = useState(INITIAL_ARTISTS);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(
    () => persisted.favoriteIds ?? INITIAL_FAVORITE_IDS
  );
  const [favoriteAlbumIds, setFavoriteAlbumIds] = useState<string[]>(
    () => (Array.isArray(persisted.favoriteAlbumIds) ? persisted.favoriteAlbumIds : [])
  );
  const [favoriteArtistIds, setFavoriteArtistIds] = useState<string[]>(
    () => (Array.isArray(persisted.favoriteArtistIds) ? persisted.favoriteArtistIds : [])
  );
  const [favoritePlaylistIds, setFavoritePlaylistIds] = useState<string[]>(
    () => (Array.isArray(persisted.favoritePlaylistIds) ? persisted.favoritePlaylistIds : [])
  );
  const [playCounts, setPlayCounts] = useState<Record<string, number>>(
    () => persisted.playCounts ?? INITIAL_PLAY_COUNTS
  );
  const [recentIds, setRecentIds] = useState<string[]>(
    () => persisted.recentIds ?? INITIAL_RECENT_IDS
  );
  const [playlists, setPlaylists] = useState<Playlist[]>(() =>
    persisted.playlists && persisted.playlists.length > 0
      ? persisted.playlists
      : INITIAL_PLAYLISTS
  );
  const [customLyrics, setCustomLyrics] = useState<Record<string, LyricLine[]>>(
    () => persisted.customLyrics ?? {}
  );

  // Playback State
  const [queueIds, setQueueIds] = useState<string[]>(() => {
    const deleted = new Set(
      Array.isArray(persisted.deletedSongIds) ? persisted.deletedSongIds : []
    );
    const filtered = INITIAL_SONGS.filter((s) => !deleted.has(s.id));
    return (filtered.length > 0 ? filtered : INITIAL_SONGS).map((s) => s.id);
  });
  const [currentSongId, setCurrentSongId] = useState<string>(() => {
    const deleted = new Set(
      Array.isArray(persisted.deletedSongIds) ? persisted.deletedSongIds : []
    );
    const available = INITIAL_SONGS.filter((s) => !deleted.has(s.id));
    const list = available.length > 0 ? available : INITIAL_SONGS;
    return persisted.recentIds?.[0] && list.some((s) => s.id === persisted.recentIds?.[0])
      ? persisted.recentIds[0]
      : list[0].id;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState<number>(() => persisted.volume ?? 0.72);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [audioOutputDeviceId, setAudioOutputDeviceId] = useState<string>('default');

  // Modals & Toast
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [songForPlaylistModal, setSongForPlaylistModal] = useState<Song | null>(null);
  const [albumForPlaylistModal, setAlbumForPlaylistModal] = useState<{
    title: string;
    subtitle: string;
    heading?: string;
    songs: Song[];
  } | null>(null);
  const [playlistForAddSongs, setPlaylistForAddSongs] = useState<Playlist | null>(null);
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const profileTriggerRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastScrollYRef = useRef(0);
  const currentTimeRef = useRef(0);
  currentTimeRef.current = currentTime;
  const userChangedTrackRef = useRef(false);

  const songMap = useMemo(() => {
    const map = new Map<string, Song>();
    songs.forEach((s) => map.set(s.id, s));
    return map;
  }, [songs]);

  // Dynamically include artists & albums discovered from imported audio metadata and split multi-tag labels
  const allArtists = useMemo<Artist[]>(() => {
    const map = new Map<string, Artist>();
    const keyToId = new Map<string, string>();
    artists.forEach((a) => {
      map.set(a.id, a);
      keyToId.set(toTagKey(a.name), a.id);
    });
    songs.forEach((s) => {
      const names = getSongArtistNames(
        s,
        settings.multiArtistSupport,
        settings.artistSeparators
      );
      const effectiveNames = names.length > 0 ? names : [s.artistName];
      effectiveNames.forEach((name) => {
        const key = toTagKey(name);
        if (!key || keyToId.has(key)) return;
        const canReuseSongArtistId =
          effectiveNames.length === 1 && !map.has(s.artistId);
        const artistId = canReuseSongArtistId
          ? s.artistId
          : `local-artist-${key.replace(/\s+/g, '-')}`;
        if (!map.has(artistId)) {
          map.set(artistId, {
            id: artistId,
            name,
            genre: s.genre,
            origin: s.isLocal ? 'Biblioteca local' : 'Colaboración',
            monthlyListeners: s.isLocal ? 'Local' : 'Biblioteca',
            imageUrl: s.coverUrl,
            palette: s.palette,
            accentHex: s.accentHex,
            bio: `Canciones de ${name} en tu biblioteca.`,
          });
        }
        keyToId.set(key, artistId);
      });
    });
    return Array.from(map.values());
  }, [artists, songs, settings.multiArtistSupport, settings.artistSeparators]);

  const allAlbums = useMemo<Album[]>(() => {
    const map = new Map<string, Album>();
    const keyToId = new Map<string, string>();
    albums.forEach((a) => {
      map.set(a.id, a);
      keyToId.set(toTagKey(a.title), a.id);
    });
    const artistKeyToId = new Map<string, string>();
    allArtists.forEach((a) => artistKeyToId.set(toTagKey(a.name), a.id));

    songs.forEach((s) => {
      const titles = getSongAlbumNames(s, settings.multiArtistSupport);
      const effectiveTitles = titles.length > 0 ? titles : [s.albumTitle];
      const primaryArtist =
        getSongArtistNames(
          s,
          settings.multiArtistSupport,
          settings.artistSeparators
        )[0] ?? s.artistName;
      const resolvedArtistId =
        artistKeyToId.get(toTagKey(primaryArtist)) ?? s.artistId;

      effectiveTitles.forEach((title) => {
        const key = toTagKey(title);
        if (!key || keyToId.has(key)) return;
        const canReuseSongAlbumId =
          effectiveTitles.length === 1 && !map.has(s.albumId);
        const albumId = canReuseSongAlbumId
          ? s.albumId
          : `local-album-${key.replace(/\s+/g, '-')}`;
        if (!map.has(albumId)) {
          map.set(albumId, {
            id: albumId,
            title,
            artistId: resolvedArtistId,
            artistName: s.artistName,
            releaseDate: `${s.year}-01-01`,
            genre: s.genre,
            coverUrl: s.coverUrl,
            palette: s.palette,
            accentHex: s.accentHex,
            description: 'Álbum organizado a partir de tus archivos y etiquetas.',
          });
        }
        keyToId.set(key, albumId);
      });
    });
    return Array.from(map.values());
  }, [
    albums,
    songs,
    allArtists,
    settings.multiArtistSupport,
    settings.artistSeparators,
  ]);

  const currentSong = songMap.get(currentSongId) ?? songs[0];

  const queue = useMemo(
    () => queueIds.map((id) => songMap.get(id)).filter((s): s is Song => Boolean(s)),
    [queueIds, songMap]
  );

  // Listen to OS dark mode changes when themeMode === 'system'
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Hide top header when scrolling down, show on scroll up or near top
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 48 || searchFocused || settingsOpen || profileOpen || profileMenuOpen) {
        setHeaderHidden(false);
        lastScrollYRef.current = y;
        return;
      }
      const delta = y - lastScrollYRef.current;
      if (Math.abs(delta) < 6) return;
      if (delta > 0 && y > 60) {
        setHeaderHidden(true);
      } else if (delta < 0) {
        setHeaderHidden(false);
      }
      lastScrollYRef.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [searchFocused, settingsOpen, profileOpen, profileMenuOpen]);

  const isDark =
    settings.themeMode === 'system'
      ? systemPrefersDark
      : settings.themeMode === 'dark';

  // Ensure activeTab stays valid if the user hides it from the nav bar
  useEffect(() => {
    const isVisible = settings.navItems.some((item) => item.id === activeTab && item.visible);
    if (!isVisible) {
      const firstVisible = settings.navItems.find((item) => item.visible);
      if (firstVisible) setActiveTab(firstVisible.id);
    }
  }, [settings.navItems, activeTab]);

  const selectedAlbumObj = useMemo(
    () =>
      activeTab === 'albumes' && selectedAlbumId
        ? allAlbums.find((a) => a.id === selectedAlbumId) ?? null
        : null,
    [activeTab, selectedAlbumId, allAlbums]
  );

  const selectedArtistObj = useMemo(
    () =>
      activeTab === 'artistas' && selectedArtistId
        ? allArtists.find((a) => a.id === selectedArtistId) ?? null
        : null,
    [activeTab, selectedArtistId, allArtists]
  );

  const selectedPlaylistObj = useMemo(
    () =>
      activeTab === 'playlist' && selectedPlaylistId
        ? playlists.find((p) => p.id === selectedPlaylistId) ?? null
        : null,
    [activeTab, selectedPlaylistId, playlists]
  );

  const isArtistDetail = !settingsOpen && !profileOpen && Boolean(selectedArtistObj);
  const isAlbumDetail = !settingsOpen && !profileOpen && Boolean(selectedAlbumObj);
  const isPlaylistDetail = !settingsOpen && !profileOpen && Boolean(selectedPlaylistObj);
  const isImmersiveDetail =
    !nowPlayingOpen && (isArtistDetail || isAlbumDetail || isPlaylistDetail);

  // Determine active cover artwork & fallback palette for dynamic accent & immersive detail views
  const dynamicAccentTarget = useMemo<{
    coverUrl: string;
    palette: PaletteKey;
    accentHex?: string;
  }>(() => {
    if (!settingsOpen && !profileOpen && !nowPlayingOpen) {
      if (selectedAlbumObj) {
        return {
          coverUrl: selectedAlbumObj.coverUrl,
          palette: selectedAlbumObj.palette,
          accentHex:
            selectedAlbumObj.accentHex ?? PALETTES[selectedAlbumObj.palette]?.swatch,
        };
      }
      if (selectedArtistObj) {
        return {
          coverUrl: selectedArtistObj.imageUrl,
          palette: selectedArtistObj.palette,
          accentHex:
            selectedArtistObj.accentHex ?? PALETTES[selectedArtistObj.palette]?.swatch,
        };
      }
      if (selectedPlaylistObj) {
        if (selectedPlaylistObj.smartKind === 'favorites') {
          return { coverUrl: '', palette: 'solsticio', accentHex: '#B84A39' };
        }
        if (selectedPlaylistObj.smartKind === 'most-played') {
          return { coverUrl: '', palette: 'nocturno', accentHex: '#4B3C78' };
        }
        const firstSongWithCover = selectedPlaylistObj.songIds
          .map((id) => songMap.get(id))
          .find((s): s is Song => Boolean(s?.coverUrl));
        if (firstSongWithCover) {
          return {
            coverUrl: firstSongWithCover.coverUrl,
            palette: firstSongWithCover.palette,
            accentHex:
              firstSongWithCover.accentHex ??
              PALETTES[firstSongWithCover.palette]?.swatch,
          };
        }
        return {
          coverUrl: '',
          palette: selectedPlaylistObj.palette,
          accentHex: PALETTES[selectedPlaylistObj.palette]?.swatch,
        };
      }
    }

    return {
      coverUrl: currentSong.coverUrl,
      palette: currentSong.palette,
      accentHex: currentSong.accentHex,
    };
  }, [
    settingsOpen,
    profileOpen,
    nowPlayingOpen,
    selectedAlbumObj,
    selectedArtistObj,
    selectedPlaylistObj,
    songMap,
    currentSong.coverUrl,
    currentSong.palette,
    currentSong.accentHex,
  ]);

  const [extractedDynamicColor, setExtractedDynamicColor] = useState<{
    coverUrl: string;
    info: CoverColorInfo;
  } | null>(null);

  const shouldExtractCover =
    (settings.accentMode === 'dynamic' || isImmersiveDetail) &&
    Boolean(dynamicAccentTarget.coverUrl);

  useEffect(() => {
    if (!shouldExtractCover || !dynamicAccentTarget.coverUrl) {
      return;
    }
    let cancelled = false;
    const targetUrl = dynamicAccentTarget.coverUrl;
    extractCoverColorInfo(targetUrl).then((info) => {
      if (!cancelled && info) {
        setExtractedDynamicColor({ coverUrl: targetUrl, info });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [shouldExtractCover, dynamicAccentTarget.coverUrl]);

  const activeDynamicInfo =
    shouldExtractCover &&
    extractedDynamicColor?.coverUrl === dynamicAccentTarget.coverUrl
      ? extractedDynamicColor.info
      : null;

  // Determine active Material You palette (fixed accent, dynamic cover, or immersive detail)
  const activePalette: PaletteKey = useMemo(() => {
    if (isImmersiveDetail) {
      return activeDynamicInfo?.palette ?? dynamicAccentTarget.palette;
    }
    if (settings.accentMode !== 'dynamic') {
      return settings.accentMode;
    }
    return activeDynamicInfo?.palette ?? dynamicAccentTarget.palette;
  }, [
    isImmersiveDetail,
    settings.accentMode,
    activeDynamicInfo,
    dynamicAccentTarget.palette,
  ]);

  // Apply Tailwind dark class and Material You dynamic / immersive cover CSS tokens
  useEffect(() => {
    if (isImmersiveDetail) {
      document.documentElement.classList.toggle('dark', true);
      const immersiveHex =
        activeDynamicInfo?.hex ??
        dynamicAccentTarget.accentHex ??
        PALETTES[dynamicAccentTarget.palette]?.swatch ??
        '#9E4A2E';
      const immersiveMono =
        activeDynamicInfo?.isMonochrome ??
        dynamicAccentTarget.palette === 'monocromo';
      applyPaletteToRoot(activePalette, true, {
        immersiveSeedHex: immersiveHex,
        immersiveMonochrome: immersiveMono,
      });
      return;
    }

    document.documentElement.classList.toggle('dark', isDark);
    const isDynamic = settings.accentMode === 'dynamic';
    applyPaletteToRoot(activePalette, isDark, {
      customSeedHex: isDynamic
        ? activeDynamicInfo?.hex ?? dynamicAccentTarget.accentHex ?? null
        : null,
      customMonochrome: isDynamic ? activeDynamicInfo?.isMonochrome : false,
      pureBlack: isDark && settings.pureBlack,
    });
  }, [
    isImmersiveDetail,
    isDark,
    activePalette,
    settings.accentMode,
    settings.pureBlack,
    activeDynamicInfo,
    dynamicAccentTarget.accentHex,
    dynamicAccentTarget.palette,
  ]);

  // Sync smart UI blur attribute for glass vs solid mode
  useEffect(() => {
    document.documentElement.setAttribute('data-ui-blur', settings.uiBlur ? 'true' : 'false');
  }, [settings.uiBlur]);

  // Apply document lang attribute based on language setting
  useEffect(() => {
    const browserLang = navigator.language?.slice(0, 2) || 'es';
    document.documentElement.lang = settings.language === 'auto' ? browserLang : 'es';
  }, [settings.language]);

  // Persist user data & settings to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        isDark,
        settings,
        profile,
        favoriteIds,
        favoriteAlbumIds,
        favoriteArtistIds,
        favoritePlaylistIds,
        playCounts,
        recentIds: recentIds.slice(0, 20),
        playlists,
        customLyrics,
        deletedSongIds,
        volume,
        viewModes,
        gridColumns,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isDark,
    settings,
    profile,
    favoriteIds,
    favoriteAlbumIds,
    favoriteArtistIds,
    favoritePlaylistIds,
    playCounts,
    recentIds,
    playlists,
    customLyrics,
    deletedSongIds,
    volume,
    viewModes,
    gridColumns,
  ]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const handleSelectOutputDevice = useCallback(
    async (deviceId: string, label: string) => {
      setAudioOutputDeviceId(deviceId);
      await synthEngine.setOutputDevice(deviceId);
      const audioEl = htmlAudioRef.current as
        | (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> })
        | null;
      if (audioEl && typeof audioEl.setSinkId === 'function') {
        try {
          await audioEl.setSinkId(deviceId === 'default' ? '' : deviceId);
        } catch {
          // Ignore browsers rejecting setSinkId without permissions
        }
      }
      showToast(`Salida: ${label}`);
    },
    [showToast]
  );

  // Computed song collections
  const recentSongs = useMemo(() => {
    const resolved = recentIds
      .map((id) => songMap.get(id))
      .filter((s): s is Song => Boolean(s));
    if (resolved.length >= 6) return resolved;
    const extras = songs.filter((s) => !recentIds.includes(s.id));
    return [...resolved, ...extras].slice(0, 6);
  }, [recentIds, songMap, songs]);

  const mostPlayedSongs = useMemo(() => {
    return [...songs].sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0));
  }, [songs, playCounts]);

  const recommendedSongs = useMemo(() => {
    // Score based on favorite genres/artists while avoiding top recent repeat
    const favGenres = new Set<string>();
    const favArtists = new Set<string>();
    favoriteIds.forEach((id) => {
      const s = songMap.get(id);
      if (s) {
        favGenres.add(s.genre);
        favArtists.add(s.artistId);
      }
    });

    return [...songs]
      .filter((s) => s.id !== currentSong.id)
      .sort((a, b) => {
        const scoreA =
          (favGenres.has(a.genre) ? 3 : 0) +
          (favArtists.has(a.artistId) ? 2 : 0) +
          (favoriteIds.includes(a.id) ? 1 : 0) +
          ((playCounts[a.id] ?? 0) < 10 ? 2 : 0);
        const scoreB =
          (favGenres.has(b.genre) ? 3 : 0) +
          (favArtists.has(b.artistId) ? 2 : 0) +
          (favoriteIds.includes(b.id) ? 1 : 0) +
          ((playCounts[b.id] ?? 0) < 10 ? 2 : 0);
        return scoreB - scoreA || (playCounts[a.id] ?? 0) - (playCounts[b.id] ?? 0);
      })
      .slice(0, 6);
  }, [songs, favoriteIds, songMap, currentSong.id, playCounts]);

  const getPlaylistSongs = useCallback(
    (playlist: Playlist): Song[] => {
      if (playlist.smartKind === 'favorites') {
        return favoriteIds
          .map((id) => songMap.get(id))
          .filter((s): s is Song => Boolean(s));
      }
      if (playlist.smartKind === 'most-played') {
        return [...songs]
          .filter((s) => (playCounts[s.id] ?? 0) > 0)
          .sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0));
      }
      return playlist.songIds
        .map((id) => songMap.get(id))
        .filter((s): s is Song => Boolean(s));
    },
    [favoriteIds, songMap, songs, playCounts]
  );

  // Sync volume with both engines
  useEffect(() => {
    const effective = isMuted ? 0 : volume;
    synthEngine.setVolume(effective);
    if (htmlAudioRef.current) {
      htmlAudioRef.current.volume = effective;
    }
  }, [volume, isMuted]);

  const handleTrackCompleteRef = useRef<() => void>(() => {});

  // Start / stop audio engines cleanly when song or play state changes
  useEffect(() => {
    const audioEl = htmlAudioRef.current;

    if (!isPlaying) {
      synthEngine.stopSynth();
      audioEl?.pause();
      return;
    }

    if (currentSong.isLocal && currentSong.localAudioUrl && audioEl) {
      synthEngine.stopSynth();
      if (audioEl.src !== currentSong.localAudioUrl) {
        audioEl.src = currentSong.localAudioUrl;
        audioEl.currentTime = currentTimeRef.current;
      }
      audioEl.play().catch(() => {});
    } else {
      audioEl?.pause();
      synthEngine.startSynth(currentSong, currentTimeRef.current);
    }

    return () => {
      synthEngine.stopSynth();
    };
  }, [isPlaying, currentSong]);

  // Smooth playback timer for synthesized tracks
  useEffect(() => {
    if (!isPlaying || currentSong.isLocal) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25;
        if (next >= currentSong.duration) {
          handleTrackCompleteRef.current();
          return 0;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying, currentSong]);

  // Hydrate previously imported local songs from IndexedDB on boot (survives reloads & app updates)
  useEffect(() => {
    let cancelled = false;
    loadAllLocalTracks().then((hydrated) => {
      if (cancelled || hydrated.length === 0) return;
      const localSongs = hydrated.map((item) => item.song);
      const localIds = new Set(localSongs.map((s) => s.id));

      setSongs((prev) => {
        const existing = new Set(prev.map((s) => s.id));
        const toAdd = localSongs.filter((s) => !existing.has(s.id));
        return toAdd.length > 0 ? [...toAdd, ...prev] : prev;
      });

      setQueueIds((prev) => {
        const existing = new Set(prev);
        const toAdd = localSongs.map((s) => s.id).filter((id) => !existing.has(id));
        return toAdd.length > 0 ? [...toAdd, ...prev] : prev;
      });

      const lastRecentId = persisted.recentIds?.[0];
      if (!userChangedTrackRef.current && lastRecentId && localIds.has(lastRecentId)) {
        setCurrentSongId(lastRecentId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [persisted.recentIds]);

  // Cleanup audio resources on unmount
  useEffect(() => {
    return () => {
      synthEngine.dispose();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const recordPlay = useCallback((songId: string) => {
    setPlayCounts((prev) => ({ ...prev, [songId]: (prev[songId] ?? 0) + 1 }));
    setRecentIds((prev) => [songId, ...prev.filter((id) => id !== songId)].slice(0, 20));
  }, []);

  const playSong = useCallback(
    (song: Song, contextQueue?: Song[]) => {
      if (contextQueue && contextQueue.length > 0) {
        setQueueIds(contextQueue.map((s) => s.id));
      } else if (!queueIds.includes(song.id)) {
        setQueueIds((prev) => [song.id, ...prev]);
      }

      if (song.id === currentSongId) {
        setIsPlaying((prev) => !prev);
        return;
      }

      setCurrentSongId(song.id);
      userChangedTrackRef.current = true;
      setCurrentTime(0);
      setIsPlaying(true);
      recordPlay(song.id);

      if (htmlAudioRef.current) {
        htmlAudioRef.current.currentTime = 0;
      }
    },
    [currentSongId, queueIds, recordPlay]
  );

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next && currentTimeRef.current === 0) {
        recordPlay(currentSongId);
      }
      return next;
    });
  }, [currentSongId, recordPlay]);

  const handleNext = useCallback(() => {
    const activeList = queue.length > 0 ? queue : songs;
    if (activeList.length === 0) return;

    if (isShuffle && activeList.length > 1) {
      const candidates = activeList.filter((s) => s.id !== currentSongId);
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      setCurrentSongId(picked.id);
      setCurrentTime(0);
      setIsPlaying(true);
      recordPlay(picked.id);
      return;
    }

    const idx = activeList.findIndex((s) => s.id === currentSongId);
    const nextIdx = (idx + 1) % activeList.length;
    const nextSong = activeList[nextIdx];
    setCurrentSongId(nextSong.id);
    setCurrentTime(0);
    setIsPlaying(true);
    recordPlay(nextSong.id);
  }, [queue, songs, isShuffle, currentSongId, recordPlay]);

  const handlePrev = useCallback(() => {
    if (currentTimeRef.current > 3) {
      setCurrentTime(0);
      if (currentSong.isLocal && htmlAudioRef.current) {
        htmlAudioRef.current.currentTime = 0;
      } else if (isPlaying) {
        synthEngine.startSynth(currentSong, 0);
      }
      return;
    }
    const activeList = queue.length > 0 ? queue : songs;
    if (activeList.length === 0) return;
    const idx = activeList.findIndex((s) => s.id === currentSongId);
    const prevIdx = (idx - 1 + activeList.length) % activeList.length;
    const prevSong = activeList[prevIdx];
    setCurrentSongId(prevSong.id);
    setCurrentTime(0);
    setIsPlaying(true);
    recordPlay(prevSong.id);
  }, [queue, songs, currentSongId, currentSong, isPlaying, recordPlay]);

  handleTrackCompleteRef.current = () => {
    if (repeatMode === 'one') {
      setCurrentTime(0);
      if (currentSong.isLocal && htmlAudioRef.current) {
        htmlAudioRef.current.currentTime = 0;
        htmlAudioRef.current.play().catch(() => {});
      } else {
        synthEngine.startSynth(currentSong, 0);
      }
      recordPlay(currentSong.id);
      return;
    }

    if (!settings.autoplayNext) {
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }

    const activeList = queue.length > 0 ? queue : songs;
    const idx = activeList.findIndex((s) => s.id === currentSongId);
    if (repeatMode === 'off' && idx === activeList.length - 1) {
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }
    handleNext();
  };

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(currentSong.duration, time));
      setCurrentTime(clamped);
      if (currentSong.isLocal && htmlAudioRef.current) {
        htmlAudioRef.current.currentTime = clamped;
      } else if (isPlaying) {
        synthEngine.startSynth(currentSong, clamped);
      }
    },
    [currentSong, isPlaying]
  );

  const handleShuffleQueue = useCallback(
    (list: Song[]) => {
      if (list.length === 0) return;
      const shuffled = [...list];
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      setIsShuffle(true);
      setQueueIds(shuffled.map((s) => s.id));
      setCurrentSongId(shuffled[0].id);
      setCurrentTime(0);
      setIsPlaying(true);
      recordPlay(shuffled[0].id);
      showToast('Reproducción aleatoria activada');
    },
    [recordPlay, showToast]
  );

  const handlePlayNext = useCallback(
    (song: Song) => {
      setQueueIds((prev) => {
        const without = prev.filter((id) => id !== song.id);
        const curIdx = without.indexOf(currentSongId);
        if (curIdx === -1) return [song.id, ...without];
        return [...without.slice(0, curIdx + 1), song.id, ...without.slice(curIdx + 1)];
      });
      showToast(`“${song.title}” sonará a continuación`);
    },
    [currentSongId, showToast]
  );

  const handleAddToQueue = useCallback(
    (song: Song) => {
      setQueueIds((prev) => [...prev.filter((id) => id !== song.id), song.id]);
      showToast(`“${song.title}” añadida a la cola`);
    },
    [showToast]
  );

  const handlePlayAlbumNext = useCallback(
    (albumSongs: Song[], albumTitle: string) => {
      if (albumSongs.length === 0) return;
      const incomingIds = albumSongs.map((s) => s.id);
      const incomingSet = new Set(incomingIds);
      setQueueIds((prev) => {
        const without = prev.filter((id) => !incomingSet.has(id));
        const curIdx = without.indexOf(currentSongId);
        if (curIdx === -1) return [...incomingIds, ...without];
        return [...without.slice(0, curIdx + 1), ...incomingIds, ...without.slice(curIdx + 1)];
      });
      showToast(`“${albumTitle}” sonará a continuación`);
    },
    [currentSongId, showToast]
  );

  const handleAddAlbumToQueue = useCallback(
    (albumSongs: Song[], albumTitle: string) => {
      if (albumSongs.length === 0) return;
      const incomingIds = albumSongs.map((s) => s.id);
      const incomingSet = new Set(incomingIds);
      setQueueIds((prev) => [...prev.filter((id) => !incomingSet.has(id)), ...incomingIds]);
      showToast(`“${albumTitle}” añadido a la cola`);
    },
    [showToast]
  );

  const handlePlayArtistNext = useCallback(
    (artistSongs: Song[], artistName: string) => {
      if (artistSongs.length === 0) return;
      const incomingIds = artistSongs.map((s) => s.id);
      const incomingSet = new Set(incomingIds);
      setQueueIds((prev) => {
        const without = prev.filter((id) => !incomingSet.has(id));
        const curIdx = without.indexOf(currentSongId);
        if (curIdx === -1) return [...incomingIds, ...without];
        return [...without.slice(0, curIdx + 1), ...incomingIds, ...without.slice(curIdx + 1)];
      });
      showToast(`Canciones de ${artistName} sonarán a continuación`);
    },
    [currentSongId, showToast]
  );

  const handleAddArtistToQueue = useCallback(
    (artistSongs: Song[], artistName: string) => {
      if (artistSongs.length === 0) return;
      const incomingIds = artistSongs.map((s) => s.id);
      const incomingSet = new Set(incomingIds);
      setQueueIds((prev) => [...prev.filter((id) => !incomingSet.has(id)), ...incomingIds]);
      showToast(`Canciones de ${artistName} añadidas a la cola`);
    },
    [showToast]
  );

  const handlePlayPlaylistNext = useCallback(
    (playlistSongs: Song[], playlistName: string) => {
      if (playlistSongs.length === 0) return;
      const incomingIds = playlistSongs.map((s) => s.id);
      const incomingSet = new Set(incomingIds);
      setQueueIds((prev) => {
        const without = prev.filter((id) => !incomingSet.has(id));
        const curIdx = without.indexOf(currentSongId);
        if (curIdx === -1) return [...incomingIds, ...without];
        return [...without.slice(0, curIdx + 1), ...incomingIds, ...without.slice(curIdx + 1)];
      });
      showToast(`“${playlistName}” sonará a continuación`);
    },
    [currentSongId, showToast]
  );

  const handleAddPlaylistToQueue = useCallback(
    (playlistSongs: Song[], playlistName: string) => {
      if (playlistSongs.length === 0) return;
      const incomingIds = playlistSongs.map((s) => s.id);
      const incomingSet = new Set(incomingIds);
      setQueueIds((prev) => [...prev.filter((id) => !incomingSet.has(id)), ...incomingIds]);
      showToast(`“${playlistName}” añadida a la cola`);
    },
    [showToast]
  );

  const handleSaveLyrics = useCallback(
    (songId: string, lines: LyricLine[]) => {
      setCustomLyrics((prev) => {
        const next = { ...prev };
        if (lines.length === 0) {
          delete next[songId];
        } else {
          next[songId] = lines;
        }
        return next;
      });
      showToast(lines.length > 0 ? 'Letras guardadas' : 'Letras eliminadas');
    },
    [showToast]
  );

  const handleClearLyrics = useCallback(
    (songId: string) => {
      setCustomLyrics((prev) => {
        const next = { ...prev };
        delete next[songId];
        return next;
      });
      showToast('Letras eliminadas');
    },
    [showToast]
  );

  const handleToggleFavorite = useCallback(
    (songId: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(songId);
        const title = songMap.get(songId)?.title ?? 'Canción';
        showToast(exists ? `Quitada de Favoritos: ${title}` : `Añadida a Favoritos: ${title}`);
        return exists ? prev.filter((id) => id !== songId) : [songId, ...prev];
      });
    },
    [songMap, showToast]
  );

  const handleToggleFavoriteAlbum = useCallback(
    (albumId: string) => {
      setFavoriteAlbumIds((prev) => {
        const exists = prev.includes(albumId);
        const title = allAlbums.find((a) => a.id === albumId)?.title ?? 'Álbum';
        showToast(
          exists
            ? `Álbum quitado de favoritos: ${title}`
            : `Álbum añadido a favoritos: ${title}`
        );
        return exists ? prev.filter((id) => id !== albumId) : [albumId, ...prev];
      });
    },
    [allAlbums, showToast]
  );

  const handleToggleFavoriteArtist = useCallback(
    (artistId: string) => {
      setFavoriteArtistIds((prev) => {
        const exists = prev.includes(artistId);
        const name = allArtists.find((a) => a.id === artistId)?.name ?? 'Artista';
        showToast(
          exists
            ? `Artista quitado de favoritos: ${name}`
            : `Artista añadido a favoritos: ${name}`
        );
        return exists ? prev.filter((id) => id !== artistId) : [artistId, ...prev];
      });
    },
    [allArtists, showToast]
  );

  const handleToggleFavoritePlaylist = useCallback(
    (playlistId: string) => {
      setFavoritePlaylistIds((prev) => {
        const exists = prev.includes(playlistId);
        const name = playlists.find((p) => p.id === playlistId)?.name ?? 'Playlist';
        showToast(
          exists
            ? `Playlist quitada de favoritos: ${name}`
            : `Playlist añadida a favoritos: ${name}`
        );
        return exists ? prev.filter((id) => id !== playlistId) : [playlistId, ...prev];
      });
    },
    [playlists, showToast]
  );

  const handleCreateOrEditPlaylist = useCallback(
    (data: { name: string; description: string; palette: PaletteKey }) => {
      if (editingPlaylist) {
        setPlaylists((prev) =>
          prev.map((p) =>
            p.id === editingPlaylist.id
              ? { ...p, name: data.name, description: data.description, palette: data.palette }
              : p
          )
        );
        showToast(`Playlist “${data.name}” actualizada`);
        setEditingPlaylist(null);
      } else {
        const newPl: Playlist = {
          id: `pl-${Date.now()}`,
          name: data.name,
          description: data.description,
          songIds: [],
          palette: data.palette,
          createdAt: Date.now(),
        };
        setPlaylists((prev) => [...prev, newPl]);
        setSelectedPlaylistId(newPl.id);
        setActiveTab('playlist');
        showToast(`Playlist “${data.name}” creada`);
      }
    },
    [editingPlaylist, showToast]
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      const target = playlists.find((p) => p.id === playlistId);
      if (!target || target.isSmart) return;
      setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      setSelectedPlaylistId(null);
      showToast(`Playlist “${target.name}” eliminada`);
    },
    [playlists, showToast]
  );

  const handleToggleSongInPlaylist = useCallback(
    (playlistId: string, songId: string) => {
      setPlaylists((prev) =>
        prev.map((p) => {
          if (p.id !== playlistId || p.isSmart) return p;
          const exists = p.songIds.includes(songId);
          return {
            ...p,
            songIds: exists
              ? p.songIds.filter((id) => id !== songId)
              : [...p.songIds, songId],
          };
        })
      );
      if (playlistForAddSongs?.id === playlistId) {
        setPlaylistForAddSongs((prev) => {
          if (!prev) return null;
          const exists = prev.songIds.includes(songId);
          return {
            ...prev,
            songIds: exists
              ? prev.songIds.filter((id) => id !== songId)
              : [...prev.songIds, songId],
          };
        });
      }
    },
    [playlistForAddSongs]
  );

  const handleAddBatchToPlaylist = useCallback(
    (playlistId: string, songIds: string[]) => {
      const targetPl = playlists.find((p) => p.id === playlistId);
      if (!targetPl || targetPl.isSmart || songIds.length === 0) return;
      const missing = songIds.filter((id) => !targetPl.songIds.includes(id));
      if (missing.length === 0) {
        showToast(`Todas esas canciones ya están en “${targetPl.name}”`);
        return;
      }
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId ? { ...p, songIds: [...p.songIds, ...missing] } : p
        )
      );
      showToast(
        missing.length === 1
          ? `Se añadió 1 canción a “${targetPl.name}”`
          : `Se añadieron ${missing.length} canciones a “${targetPl.name}”`
      );
    },
    [playlists, showToast]
  );

  const handleRemoveSongFromPlaylist = useCallback(
    (playlistId: string, songId: string) => {
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId ? { ...p, songIds: p.songIds.filter((id) => id !== songId) } : p
        )
      );
      showToast('Canción quitada de la playlist');
    },
    [showToast]
  );

  const handleConfirmDeleteSong = useCallback(async () => {
    const target = songToDelete;
    if (!target) return;
    setSongToDelete(null);

    if (songs.length <= 1) {
      showToast('Debe quedar al menos una canción en la biblioteca');
      return;
    }

    const remainingSongs = songs.filter((s) => s.id !== target.id);
    const remainingQueueIds = queueIds.filter((id) => id !== target.id);

    if (currentSongId === target.id) {
      const fallbackId =
        remainingQueueIds.find((id) => remainingSongs.some((s) => s.id === id)) ??
        remainingSongs[0].id;
      if (target.isLocal && htmlAudioRef.current) {
        htmlAudioRef.current.pause();
        htmlAudioRef.current.removeAttribute('src');
        try {
          htmlAudioRef.current.load();
        } catch {
          // Ignore cleanup errors
        }
      }
      setCurrentSongId(fallbackId);
      setCurrentTime(0);
      setIsPlaying(false);
    }

    setSongs(remainingSongs);
    setQueueIds(remainingQueueIds);
    setFavoriteIds((prev) => prev.filter((id) => id !== target.id));
    setRecentIds((prev) => prev.filter((id) => id !== target.id));
    setPlayCounts((prev) => {
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    setCustomLyrics((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, target.id)) return prev;
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.songIds.includes(target.id)
          ? { ...pl, songIds: pl.songIds.filter((id) => id !== target.id) }
          : pl
      )
    );

    if (target.isLocal) {
      await deleteLocalTrack(target.id);
      const audioUrl = target.localAudioUrl;
      const coverUrl = target.coverUrl;
      window.setTimeout(() => {
        if (audioUrl?.startsWith('blob:')) URL.revokeObjectURL(audioUrl);
        if (coverUrl?.startsWith('blob:')) URL.revokeObjectURL(coverUrl);
      }, 600);
    } else {
      setDeletedSongIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
    }

    showToast(`Se eliminó “${target.title}”`);
  }, [songToDelete, songs, queueIds, currentSongId, showToast]);

  const handleUploadLocalFiles = useCallback(
    async (fileList: FileList) => {
      const files = Array.from(fileList);
      const audioFiles = files.filter(
        (f) =>
          f.type.startsWith('audio/') ||
          /\.(mp3|m4a|aac|flac|ogg|opus|wav|aiff|webm)$/i.test(f.name)
      );
      const lrcFiles = files.filter((f) => /\.(lrc|txt)$/i.test(f.name));

      if (audioFiles.length === 0) {
        showToast('Selecciona un archivo de audio válido');
        return;
      }

      setIsImporting(true);
      try {
        // Optional sidecar .lrc/.txt lyrics mapped by base filename
        const lrcMap = new Map<string, string>();
        for (const lrc of lrcFiles) {
          try {
            const base = lrc.name.replace(/\.[^/.]+$/, '').toLowerCase();
            const text = (await lrc.text()).slice(0, 30_000).trim();
            if (text) lrcMap.set(base, text);
          } catch {
            // Skip unreadable lyrics file
          }
        }

        const now = Date.now();
        const newSongs: Song[] = [];
        const newLyricsEntries: [string, LyricLine[]][] = [];

        for (let i = 0; i < audioFiles.length; i += 1) {
          const file = audioFiles[i];
          try {
            const objectUrl = URL.createObjectURL(file);
            const extracted = await extractAudioMetadata(file, objectUrl);
            const base = file.name.replace(/\.[^/.]+$/, '').toLowerCase();
            const sidecar = lrcMap.get(base);
            const finalLyricsLines = sidecar ? parseLyricsInput(sidecar) : extracted.lyricsLines;

            const safeKey = (s: string) =>
              s
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '') || 'local';

            const coverColorInfo = extracted.coverUrl
              ? await extractCoverColorInfo(extracted.coverUrl)
              : null;

            const songId = `local-${now}-${i}-${Math.random().toString(36).slice(2, 6)}`;
            const song: Song = {
              id: songId,
              title: extracted.title,
              artistId: `local-artist-${safeKey(extracted.artist)}`,
              artistName: extracted.artist,
              albumId: `local-album-${safeKey(extracted.album)}`,
              albumTitle: extracted.album,
              duration: extracted.duration,
              trackNumber: extracted.trackNumber,
              genre: extracted.genre,
              year: extracted.year,
              coverUrl: extracted.coverUrl,
              palette: coverColorInfo?.palette ?? activePalette,
              accentHex: coverColorInfo?.hex,
              localAudioUrl: objectUrl,
              isLocal: true,
              audioMeta: extracted.audioMeta,
              addedAt: now + i,
            };

            newSongs.push(song);
            if (finalLyricsLines.length > 0) {
              newLyricsEntries.push([songId, finalLyricsLines]);
            }

            // Persist binary audio & cover art in IndexedDB so imported tracks survive reloads and updates
            await saveLocalTrack(song, file, extracted.coverBlob);
          } catch {
            // Skip corrupt file without crashing app
          }
        }

        if (newSongs.length === 0) {
          showToast('No se pudieron importar los archivos');
          return;
        }

        setSongs((prev) => [...newSongs, ...prev]);

        if (newLyricsEntries.length > 0) {
          setCustomLyrics((prev) => {
            const next = { ...prev };
            for (const [id, lines] of newLyricsEntries) {
              next[id] = lines;
            }
            return next;
          });
        }

        setQueueIds((prev) => [...newSongs.map((s) => s.id), ...prev]);

        showToast(
          newSongs.length === 1
            ? `Se importó “${newSongs[0].title}”`
            : `Se importaron ${newSongs.length} canciones`
        );
      } catch {
        showToast('Error al leer los metadatos del archivo');
      } finally {
        setIsImporting(false);
      }
    },
    [activePalette, showToast]
  );

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    showToast('Ajustes restablecidos');
  }, [showToast]);

  // Navigation helpers
  const goToTab = useCallback((tab: TabId) => {
    setSettingsOpen(false);
    setProfileOpen(false);
    setProfileMenuOpen(false);
    setActiveTab(tab);
    if (tab === 'artistas') setSelectedArtistId(null);
    if (tab === 'albumes') setSelectedAlbumId(null);
    if (tab === 'playlist') setSelectedPlaylistId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goToAlbum = useCallback(
    (albumIdOrTitle: string) => {
      let targetId = albumIdOrTitle;
      if (!allAlbums.some((a) => a.id === targetId)) {
        const directKey = toTagKey(albumIdOrTitle);
        const byTitle = allAlbums.find((a) => toTagKey(a.title) === directKey);
        if (byTitle) {
          targetId = byTitle.id;
        } else {
          const matchingSong = songs.find((s) => s.albumId === albumIdOrTitle);
          if (matchingSong) {
            const firstTitle = getSongAlbumNames(
              matchingSong,
              settings.multiArtistSupport
            )[0];
            const resolved = firstTitle
              ? allAlbums.find((a) => toTagKey(a.title) === toTagKey(firstTitle))
              : undefined;
            if (resolved) targetId = resolved.id;
          }
        }
      }
      setSettingsOpen(false);
      setProfileOpen(false);
      setProfileMenuOpen(false);
      setActiveTab('albumes');
      setSelectedAlbumId(targetId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [allAlbums, songs, settings.multiArtistSupport]
  );

  const goToArtist = useCallback(
    (artistIdOrName: string) => {
      let targetId = artistIdOrName;
      if (!allArtists.some((a) => a.id === targetId)) {
        const directKey = toTagKey(artistIdOrName);
        const byName = allArtists.find((a) => toTagKey(a.name) === directKey);
        if (byName) {
          targetId = byName.id;
        } else {
          const matchingSong = songs.find((s) => s.artistId === artistIdOrName);
          if (matchingSong) {
            const firstArtist = getSongArtistNames(
              matchingSong,
              settings.multiArtistSupport,
              settings.artistSeparators
            )[0];
            const resolved = firstArtist
              ? allArtists.find((a) => toTagKey(a.name) === toTagKey(firstArtist))
              : undefined;
            if (resolved) targetId = resolved.id;
          } else {
            const matchingAlbum = allAlbums.find(
              (a) => a.artistId === artistIdOrName
            );
            if (matchingAlbum) {
              const firstArtist = getSongArtistNames(
                { artistName: matchingAlbum.artistName },
                settings.multiArtistSupport,
                settings.artistSeparators
              )[0];
              const resolved = firstArtist
                ? allArtists.find(
                    (a) => toTagKey(a.name) === toTagKey(firstArtist)
                  )
                : undefined;
              if (resolved) targetId = resolved.id;
            }
          }
        }
      }
      setSettingsOpen(false);
      setProfileOpen(false);
      setProfileMenuOpen(false);
      setActiveTab('artistas');
      setSelectedArtistId(targetId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [allArtists, allAlbums, songs, settings.multiArtistSupport, settings.artistSeparators]
  );

  const goToPlaylist = useCallback((playlistId: string) => {
    setSettingsOpen(false);
    setProfileOpen(false);
    setProfileMenuOpen(false);
    setActiveTab('playlist');
    setSelectedPlaylistId(playlistId);
    setHeaderHidden(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goToMostPlayed = useCallback(() => {
    setSettingsOpen(false);
    setProfileOpen(false);
    setProfileMenuOpen(false);
    setActiveTab('playlist');
    setSelectedPlaylistId('pl-mas-escuchadas');
    setHeaderHidden(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Keyboard shortcuts (Space = Play/Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isTyping) return;

      if (e.code === 'Space' && settings.keyboardShortcuts) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'Escape' && songToDelete) {
        setSongToDelete(null);
      } else if (e.code === 'Escape' && profileMenuOpen) {
        setProfileMenuOpen(false);
      } else if (e.code === 'Escape' && nowPlayingOpen) {
        setNowPlayingOpen(false);
      } else if (e.code === 'Escape' && settingsOpen) {
        setSettingsOpen(false);
      } else if (e.code === 'Escape' && profileOpen) {
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleTogglePlay,
    songToDelete,
    profileMenuOpen,
    nowPlayingOpen,
    settingsOpen,
    profileOpen,
    settings.keyboardShortcuts,
  ]);

  const profileInitials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const totalPlays = useMemo(
    () => songs.reduce((sum, s) => sum + (playCounts[s.id] ?? 0), 0),
    [songs, playCounts]
  );

  const hideTopBar = isArtistDetail || isAlbumDetail || isPlaylistDetail || settingsOpen;

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <div className="relative min-h-screen bg-[var(--md-surface)] text-[var(--md-on-surface)] md-theme-transition">
        {/* Subtle Material You / Immersive Cover ambient top radial wash */}
        <div
          aria-hidden="true"
          className={
            isImmersiveDetail
              ? 'pointer-events-none fixed inset-x-0 top-0 h-[520px] opacity-95 transition-all duration-700'
              : 'pointer-events-none fixed inset-x-0 top-0 h-[420px] opacity-80 transition-all duration-700'
          }
          style={{
            background: isImmersiveDetail
              ? 'radial-gradient(ellipse 95% 78% at 50% -6%, var(--md-glow), transparent 76%)'
              : 'radial-gradient(ellipse 75% 65% at 50% -12%, var(--md-glow), transparent 72%)',
          }}
        />

        {/* Hidden native audio element for user-uploaded local files */}
        <audio
          ref={htmlAudioRef}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => handleTrackCompleteRef.current()}
          className="hidden"
        />

        {/* Floating Top Pill Bar: Wide Search + Profile Button */}
        {!hideTopBar && (
        <motion.header
          data-app-header="true"
          initial={false}
          animate={{
            y:
              headerHidden && !searchFocused && !settingsOpen && !profileOpen && !profileMenuOpen
                ? -92
                : 0,
            opacity:
              headerHidden && !searchFocused && !settingsOpen && !profileOpen && !profileMenuOpen
                ? 0
                : 1,
            scale:
              headerHidden && !searchFocused && !settingsOpen && !profileOpen && !profileMenuOpen
                ? 0.95
                : 1,
          }}
          transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.9 }}
          className="pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-3 sm:px-4 sm:pt-4"
        >
          <div className="ui-glass-bar pointer-events-auto mx-auto flex w-full max-w-[600px] items-center gap-2 rounded-full border p-1.5 md-theme-transition">
            <GlobalSearchBar
              songs={songs}
              artists={allArtists}
              albums={allAlbums}
              playlists={playlists}
              getPlaylistCount={(pl) => getPlaylistSongs(pl).length}
              onPlaySong={(song) => playSong(song)}
              onGoToArtist={goToArtist}
              onGoToAlbum={goToAlbum}
              onGoToPlaylist={goToPlaylist}
              onFocusChange={setSearchFocused}
            />

            <button
              ref={profileTriggerRef}
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              aria-label="Menú de perfil"
              aria-expanded={profileMenuOpen}
              className={
                profileMenuOpen || profileOpen || settingsOpen
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] ring-2 ring-[var(--md-primary)] ring-offset-2 ring-offset-[var(--md-surface)] transition-all active:scale-95'
                  : 'ui-glass-pill flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-[var(--md-on-surface)] transition-all hover:bg-[var(--md-surface-container-highest)] active:scale-95'
              }
            >
              {profile.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                />
              ) : profileInitials ? (
                <span className="font-display text-xs font-bold">{profileInitials}</span>
              ) : (
                <UserRound className="h-[19px] w-[19px]" />
              )}
            </button>

            <FloatingMenuPortal
              open={profileMenuOpen}
              triggerRef={profileTriggerRef}
              onClose={() => setProfileMenuOpen(false)}
              estimatedWidth={256}
              className="w-64 rounded-[26px] p-2"
            >
              <div className="flex items-center gap-3 rounded-2xl px-3 py-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]">
                  {profile.avatarDataUrl ? (
                    <img
                      src={profile.avatarDataUrl}
                      alt={profile.name}
                      className="h-full w-full object-cover"
                    />
                  ) : profileInitials ? (
                    <span className="font-display text-sm font-bold">{profileInitials}</span>
                  ) : (
                    <UserRound className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-[15px] font-bold text-[var(--md-on-surface)]">
                    {profile.name}
                  </p>
                  <p className="truncate text-xs tabular-nums text-[var(--md-on-surface-variant)]">
                    {totalPlays} reproducciones
                  </p>
                </div>
              </div>

              <div className="my-1.5 h-px bg-[var(--md-outline-variant)]/40" />

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setSettingsOpen(false);
                  setProfileOpen(true);
                  setHeaderHidden(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={
                  profileOpen
                    ? 'flex w-full items-center gap-3 rounded-2xl bg-[var(--md-primary-container)] px-3.5 py-2.5 text-left text-sm font-semibold text-[var(--md-on-primary-container)] transition-colors'
                    : 'flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]'
                }
              >
                <UserRound className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">Perfil</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setProfileOpen(false);
                  setSettingsOpen(true);
                  setHeaderHidden(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={
                  settingsOpen
                    ? 'mt-0.5 flex w-full items-center gap-3 rounded-2xl bg-[var(--md-primary-container)] px-3.5 py-2.5 text-left text-sm font-semibold text-[var(--md-on-primary-container)] transition-colors'
                    : 'mt-0.5 flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)]'
                }
              >
                <Settings className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">Ajustes</span>
              </button>
            </FloatingMenuPortal>
          </div>
        </motion.header>
        )}

        {/* Main Content Viewport */}
        <main
          className={
            isArtistDetail
              ? 'relative z-10 w-full pb-44 pt-0'
              : hideTopBar
                ? 'relative z-10 mx-auto max-w-7xl px-4 pb-44 pt-4 sm:px-6 sm:pt-6 lg:px-10'
                : 'relative z-10 mx-auto max-w-7xl px-4 pb-44 pt-20 sm:px-6 sm:pt-[88px] lg:px-10'
          }
        >
          <AnimatePresence mode="wait">
            {settingsOpen && (
              <SettingsView
                key="view-settings"
                settings={settings}
                isDark={isDark}
                onUpdate={handleUpdateSettings}
                onResetAll={handleResetSettings}
                onClose={() => setSettingsOpen(false)}
              />
            )}

            {!settingsOpen && profileOpen && (
              <ProfileView
                key="view-profile"
                profile={profile}
                songs={songs}
                artists={allArtists}
                albums={allAlbums}
                playCounts={playCounts}
                favoriteIds={favoriteIds}
                currentSongId={currentSong.id}
                isPlaying={isPlaying}
                multiArtistSupport={settings.multiArtistSupport}
                artistSeparators={settings.artistSeparators}
                onUpdateProfile={handleUpdateProfile}
                onClose={() => setProfileOpen(false)}
                onPlaySong={playSong}
                onPlayNext={handlePlayNext}
                onToggleFavorite={handleToggleFavorite}
                onAddToPlaylist={(song) => setSongForPlaylistModal(song)}
                onGoToArtist={goToArtist}
                onGoToAlbum={goToAlbum}
                onDeleteSong={setSongToDelete}
                onNotify={showToast}
              />
            )}

            {!settingsOpen && !profileOpen && activeTab === 'inicio' && (
              <HomeView
                key="tab-inicio"
                songs={songs}
                albums={allAlbums}
                playlists={playlists}
                homeSections={settings.homeSections}
                currentSong={currentSong}
                isPlaying={isPlaying}
                recentSongs={recentSongs}
                mostPlayedSongs={mostPlayedSongs}
                recommendedSongs={recommendedSongs}
                playCounts={playCounts}
                favoriteIds={favoriteIds}
                getPlaylistSongs={getPlaylistSongs}
                onPlaySong={playSong}
                onPlayNext={handlePlayNext}
                onShuffleAll={() => handleShuffleQueue(songs)}
                onShuffleQueue={handleShuffleQueue}
                onToggleFavorite={handleToggleFavorite}
                onAddToPlaylist={(song) => setSongForPlaylistModal(song)}
                onGoToAlbum={goToAlbum}
                onGoToArtist={goToArtist}
                onGoToPlaylist={goToPlaylist}
                onDeleteSong={setSongToDelete}
                onSeeAllMusic={() => goToTab('musica')}
                onSeeMostPlayed={goToMostPlayed}
                onSeeAllPlaylists={() => goToTab('playlist')}
              />
            )}

            {!settingsOpen && !profileOpen && activeTab === 'musica' && (
              <MusicView
                key="tab-musica"
                songs={songs}
                currentSongId={currentSong.id}
                isPlaying={isPlaying}
                playCounts={playCounts}
                favoriteIds={favoriteIds}
                viewMode={viewModes.music}
                gridColumns={gridColumns.music}
                onViewModeChange={(mode) => setViewModes((prev) => ({ ...prev, music: mode }))}
                onGridColumnsChange={(cols) =>
                  setGridColumns((prev) => ({ ...prev, music: cols }))
                }
                onPlaySong={playSong}
                onPlayNext={handlePlayNext}
                onToggleFavorite={handleToggleFavorite}
                onAddToPlaylist={(song) => setSongForPlaylistModal(song)}
                onGoToAlbum={goToAlbum}
                onGoToArtist={goToArtist}
                onDeleteSong={setSongToDelete}
                onUploadLocalFiles={handleUploadLocalFiles}
                isImporting={isImporting}
              />
            )}

            {!settingsOpen && !profileOpen && activeTab === 'artistas' && (
              <ArtistsView
                key="tab-artistas"
                artists={allArtists}
                albums={allAlbums}
                songs={songs}
                selectedArtistId={selectedArtistId}
                currentSongId={currentSong.id}
                isPlaying={isPlaying}
                favoriteIds={favoriteIds}
                favoriteArtistIds={favoriteArtistIds}
                playCounts={playCounts}
                viewMode={viewModes.artists}
                gridColumns={gridColumns.artists}
                multiArtistSupport={settings.multiArtistSupport}
                artistSeparators={settings.artistSeparators}
                onViewModeChange={(mode) => setViewModes((prev) => ({ ...prev, artists: mode }))}
                onGridColumnsChange={(cols) =>
                  setGridColumns((prev) => ({ ...prev, artists: cols }))
                }
                onSelectArtist={setSelectedArtistId}
                onPlaySong={playSong}
                onPlayNext={handlePlayNext}
                onPlayArtistNext={handlePlayArtistNext}
                onAddArtistToQueue={handleAddArtistToQueue}
                onAddArtistToPlaylist={(artist, artistSongs) =>
                  setAlbumForPlaylistModal({
                    title: artist.name,
                    subtitle: `${artistSongs.length} canciones`,
                    heading: 'Añadir canciones del artista a playlist',
                    songs: artistSongs,
                  })
                }
                onShuffleQueue={handleShuffleQueue}
                onToggleFavorite={handleToggleFavorite}
                onToggleFavoriteArtist={handleToggleFavoriteArtist}
                onAddToPlaylist={(song) => setSongForPlaylistModal(song)}
                onGoToAlbum={goToAlbum}
                onDeleteSong={setSongToDelete}
              />
            )}

            {!settingsOpen && !profileOpen && activeTab === 'albumes' && (
              <AlbumsView
                key="tab-albumes"
                albums={allAlbums}
                songs={songs}
                selectedAlbumId={selectedAlbumId}
                currentSongId={currentSong.id}
                isPlaying={isPlaying}
                favoriteIds={favoriteIds}
                favoriteAlbumIds={favoriteAlbumIds}
                viewMode={viewModes.albums}
                gridColumns={gridColumns.albums}
                multiArtistSupport={settings.multiArtistSupport}
                artistSeparators={settings.artistSeparators}
                onViewModeChange={(mode) => setViewModes((prev) => ({ ...prev, albums: mode }))}
                onGridColumnsChange={(cols) =>
                  setGridColumns((prev) => ({ ...prev, albums: cols }))
                }
                onSelectAlbum={setSelectedAlbumId}
                onPlaySong={playSong}
                onPlayNext={handlePlayNext}
                onPlayAlbumNext={handlePlayAlbumNext}
                onAddAlbumToQueue={handleAddAlbumToQueue}
                onAddAlbumToPlaylist={(album, albumSongs) =>
                  setAlbumForPlaylistModal({
                    title: album.title,
                    subtitle: album.artistName,
                    songs: albumSongs,
                  })
                }
                onShuffleQueue={handleShuffleQueue}
                onToggleFavorite={handleToggleFavorite}
                onToggleFavoriteAlbum={handleToggleFavoriteAlbum}
                onAddToPlaylist={(song) => setSongForPlaylistModal(song)}
                onGoToArtist={goToArtist}
                onDeleteSong={setSongToDelete}
              />
            )}

            {!settingsOpen && !profileOpen && activeTab === 'playlist' && (
              <PlaylistsView
                key="tab-playlist"
                playlists={playlists}
                songs={songs}
                selectedPlaylistId={selectedPlaylistId}
                currentSongId={currentSong.id}
                isPlaying={isPlaying}
                favoriteIds={favoriteIds}
                favoritePlaylistIds={favoritePlaylistIds}
                playCounts={playCounts}
                viewMode={viewModes.playlists}
                gridColumns={gridColumns.playlists}
                onViewModeChange={(mode) =>
                  setViewModes((prev) => ({ ...prev, playlists: mode }))
                }
                onGridColumnsChange={(cols) =>
                  setGridColumns((prev) => ({ ...prev, playlists: cols }))
                }
                getPlaylistSongs={getPlaylistSongs}
                onSelectPlaylist={setSelectedPlaylistId}
                onOpenCreateModal={() => {
                  setEditingPlaylist(null);
                  setCreateModalOpen(true);
                }}
                onOpenEditModal={(pl) => {
                  setEditingPlaylist(pl);
                  setCreateModalOpen(true);
                }}
                onOpenAddSongsModal={(pl) => setPlaylistForAddSongs(pl)}
                onDeletePlaylist={handleDeletePlaylist}
                onRemoveSongFromPlaylist={handleRemoveSongFromPlaylist}
                onPlaySong={playSong}
                onPlayNext={handlePlayNext}
                onPlayPlaylistNext={handlePlayPlaylistNext}
                onAddPlaylistToQueue={handleAddPlaylistToQueue}
                onShuffleQueue={handleShuffleQueue}
                onToggleFavorite={handleToggleFavorite}
                onToggleFavoritePlaylist={handleToggleFavoritePlaylist}
                onAddToPlaylist={(song) => setSongForPlaylistModal(song)}
                onGoToAlbum={goToAlbum}
                onGoToArtist={goToArtist}
                onDeleteSong={setSongToDelete}
              />
            )}
          </AnimatePresence>
        </main>

        {/* Floating Mini-Player + Floating Bottom Navigation Dock */}
        <div
          data-bottom-dock="true"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 px-3 pb-3 pt-4 sm:px-4 sm:pb-4"
        >
          <AnimatePresence>
            {!nowPlayingOpen && (
              <MiniPlayer
                song={currentSong}
                isPlaying={isPlaying}
                isFavorite={favoriteIds.includes(currentSong.id)}
                onExpand={() => setNowPlayingOpen(true)}
                onTogglePlay={handleTogglePlay}
                onNext={handleNext}
                onToggleFavorite={() => handleToggleFavorite(currentSong.id)}
              />
            )}
          </AnimatePresence>

          <FloatingNav
            activeTab={activeTab}
            navItems={settings.navItems}
            showLabels={settings.showNavLabels}
            onSelectTab={goToTab}
          />
        </div>

        {/* Full-Screen Material You Now Playing Sheet */}
        <NowPlayingSheet
          open={nowPlayingOpen}
          song={currentSong}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={currentSong.duration}
          volume={volume}
          isMuted={isMuted}
          isShuffle={isShuffle}
          repeatMode={repeatMode}
          isFavorite={favoriteIds.includes(currentSong.id)}
          playCount={playCounts[currentSong.id] ?? 0}
          queue={queue}
          lyrics={customLyrics[currentSong.id] ?? DEFAULT_LYRICS[currentSong.id] ?? EMPTY_LYRICS}
          hasCustomLyrics={Object.prototype.hasOwnProperty.call(customLyrics, currentSong.id)}
          playerBgMode={settings.playerBgMode}
          isDark={isDark}
          hideVolumeBar={settings.hideVolumeBar}
          multiArtistSupport={settings.multiArtistSupport}
          artistSeparators={settings.artistSeparators}
          onClose={() => setNowPlayingOpen(false)}
          onTogglePlay={handleTogglePlay}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={handleSeek}
          onVolumeChange={(val) => {
            setVolume(val);
            if (val > 0 && isMuted) setIsMuted(false);
            if (val === 0 && !isMuted) setIsMuted(true);
          }}
          onSetMuteVolume={() => {
            setIsMuted(true);
            setVolume(0);
          }}
          onSetMaxVolume={() => {
            setIsMuted(false);
            setVolume(1);
          }}
          onToggleShuffle={() => setIsShuffle((prev) => !prev)}
          onCycleRepeat={() =>
            setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'))
          }
          onToggleFavorite={() => handleToggleFavorite(currentSong.id)}
          onPlayNext={handlePlayNext}
          onAddToQueue={handleAddToQueue}
          onAddToPlaylist={(song) => setSongForPlaylistModal(song)}
          onSaveLyrics={handleSaveLyrics}
          onClearLyrics={handleClearLyrics}
          onPlayFromQueue={(songId) => {
            const target = songMap.get(songId);
            if (target) playSong(target);
          }}
          onGoToAlbum={goToAlbum}
          onGoToArtist={goToArtist}
          onDeleteSong={setSongToDelete}
          selectedOutputDeviceId={audioOutputDeviceId}
          onSelectOutputDevice={handleSelectOutputDevice}
        />

        {/* Playlist Modals */}
        <CreatePlaylistModal
          open={createModalOpen}
          editing={editingPlaylist}
          onClose={() => {
            setCreateModalOpen(false);
            setEditingPlaylist(null);
          }}
          onSubmit={handleCreateOrEditPlaylist}
        />

        <AddToPlaylistModal
          song={songForPlaylistModal}
          batch={albumForPlaylistModal}
          playlists={playlists}
          onClose={() => {
            setSongForPlaylistModal(null);
            setAlbumForPlaylistModal(null);
          }}
          onToggleSongInPlaylist={(plId, songId) => {
            const pl = playlists.find((p) => p.id === plId);
            const already = pl?.songIds.includes(songId);
            handleToggleSongInPlaylist(plId, songId);
            if (pl) {
              showToast(
                already
                  ? `Quitada de “${pl.name}”`
                  : `Añadida a “${pl.name}”`
              );
            }
          }}
          onAddBatchToPlaylist={handleAddBatchToPlaylist}
          onCreateNew={() => {
            setEditingPlaylist(null);
            setCreateModalOpen(true);
          }}
        />

        <AddSongsToPlaylistModal
          playlist={playlistForAddSongs}
          songs={songs}
          onClose={() => setPlaylistForAddSongs(null)}
          onToggleSong={handleToggleSongInPlaylist}
        />

        {/* Delete Song Confirmation Dialog */}
        <AnimatePresence>
          {songToDelete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-[85] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
              onClick={() => setSongToDelete(null)}
            >
              <motion.div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-song-title"
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-[28px] bg-[var(--md-surface-container-low)] p-6 shadow-2xl"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-red-400">
                  <Trash2 className="h-5 w-5" />
                </div>
                <h2
                  id="delete-song-title"
                  className="font-display mt-4 text-xl font-bold text-[var(--md-on-surface)]"
                >
                  ¿Eliminar “{songToDelete.title}”?
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                  Se quitará de tu biblioteca, la cola de reproducción y tus playlists.
                  {songToDelete.isLocal
                    ? ' También se borrará el archivo guardado en este navegador.'
                    : ''}
                </p>
                <div className="mt-6 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSongToDelete(null)}
                    className="min-h-[42px] rounded-full bg-[var(--md-surface-container-high)] px-5 py-2 text-sm font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-highest)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeleteSong}
                    className="min-h-[42px] rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 active:scale-95"
                  >
                    Eliminar
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toast Feedback */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              role="status"
              aria-live="polite"
              className="pointer-events-none fixed left-1/2 top-20 z-[90] -translate-x-1/2 rounded-full bg-[var(--md-on-surface)] px-5 py-2.5 text-sm font-medium text-[var(--md-surface)] shadow-xl"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
