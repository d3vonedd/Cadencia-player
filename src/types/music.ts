export type TabId = 'inicio' | 'musica' | 'artistas' | 'albumes' | 'playlist';

export type ViewMode = 'grid' | 'list';

export type GridColumns = 2 | 3 | 4;

export type RepeatMode = 'off' | 'all' | 'one';

export type SongSortKey = 'title' | 'artist' | 'plays' | 'duration' | 'recent';

export type AlbumSortKey = 'alpha-asc' | 'alpha-desc' | 'date-desc' | 'date-asc';

export type PaletteKey =
  | 'solsticio'
  | 'marea'
  | 'jardin'
  | 'nocturno'
  | 'horizonte'
  | 'frecuencia'
  | 'monocromo';

export interface TonalColors {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  surface: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  glow: string;
}

export interface PalettePreset {
  id: PaletteKey;
  label: string;
  swatch: string;
  light: TonalColors;
  dark: TonalColors;
}

export interface SynthSpec {
  rootMidi: number;
  bpm: number;
  mode: 'major' | 'minor' | 'dorian' | 'lydian';
  timbre: 'warm-keys' | 'ambient-pad' | 'plucked' | 'lo-fi' | 'strings' | 'analog-synth';
  chordOffsets: number[];
}

export interface LyricLine {
  time?: number; // seconds for synced lyrics
  text: string;
}

export interface AudioMeta {
  format?: string;
  sampleRate?: number;
  bitrateKbps?: number;
  fileSizeBytes?: number;
  fileName?: string;
}

export interface Song {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  albumId: string;
  albumTitle: string;
  duration: number; // seconds
  trackNumber: number;
  genre: string;
  year: number;
  coverUrl: string;
  palette: PaletteKey;
  accentHex?: string;
  cropBorder?: boolean;
  synth?: SynthSpec;
  localAudioUrl?: string;
  isLocal?: boolean;
  audioMeta?: AudioMeta;
  addedAt: number;
}

export interface Album {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  releaseDate: string; // ISO YYYY-MM-DD
  genre: string;
  coverUrl: string;
  palette: PaletteKey;
  accentHex?: string;
  cropBorder?: boolean;
  description: string;
}

export interface Artist {
  id: string;
  name: string;
  genre: string;
  origin: string;
  monthlyListeners: string;
  imageUrl: string;
  palette: PaletteKey;
  accentHex?: string;
  cropBorder?: boolean;
  bio: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  songIds: string[];
  palette: PaletteKey;
  createdAt: number;
  isSmart?: boolean;
  smartKind?: 'favorites' | 'most-played';
  isSystem?: boolean;
}

export type DetailSelection =
  | { type: 'artist'; id: string }
  | { type: 'album'; id: string }
  | { type: 'playlist'; id: string }
  | null;

export type ThemeMode = 'system' | 'light' | 'dark';
export type AccentMode = 'dynamic' | PaletteKey;
export type PlayerBgMode = 'default' | 'colored' | 'gradient' | 'blur';
export type LanguageMode = 'auto' | 'es';

export type HomeSectionId =
  | 'moods'
  | 'recommendations'
  | 'recently-added'
  | 'recently-played'
  | 'my-playlists'
  | 'most-played';

export interface HomeSectionConfig {
  id: HomeSectionId;
  visible: boolean;
}

export interface NavItemConfig {
  id: TabId;
  visible: boolean;
}

export interface AppSettings {
  themeMode: ThemeMode;
  pureBlack: boolean;
  uiBlur: boolean;
  accentMode: AccentMode;
  reduceMotion: boolean;
  playerBgMode: PlayerBgMode;
  hideVolumeBar: boolean;
  autoplayNext: boolean;
  keyboardShortcuts: boolean;
  multiArtistSupport: boolean;
  artistSeparators: string[];
  navItems: NavItemConfig[];
  showNavLabels: boolean;
  homeSections: HomeSectionConfig[];
  language: LanguageMode;
}

export const DEFAULT_ARTIST_SEPARATORS: string[] = [',', '&', ';'];

export const DEFAULT_NAV_ITEMS: NavItemConfig[] = [
  { id: 'inicio', visible: true },
  { id: 'musica', visible: true },
  { id: 'artistas', visible: true },
  { id: 'albumes', visible: true },
  { id: 'playlist', visible: true },
];

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  { id: 'moods', visible: true },
  { id: 'recommendations', visible: true },
  { id: 'recently-added', visible: true },
  { id: 'recently-played', visible: true },
  { id: 'my-playlists', visible: true },
  { id: 'most-played', visible: true },
];

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'light',
  pureBlack: false,
  uiBlur: true,
  accentMode: 'dynamic',
  reduceMotion: false,
  playerBgMode: 'default',
  hideVolumeBar: false,
  autoplayNext: true,
  keyboardShortcuts: true,
  multiArtistSupport: true,
  artistSeparators: DEFAULT_ARTIST_SEPARATORS,
  navItems: DEFAULT_NAV_ITEMS,
  showNavLabels: true,
  homeSections: DEFAULT_HOME_SECTIONS,
  language: 'auto',
};

export interface UserProfile {
  name: string;
  avatarDataUrl: string | null;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Oyente Cadencia',
  avatarDataUrl: null,
};
