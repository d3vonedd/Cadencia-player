import { PaletteKey, PalettePreset, TonalColors } from '@/src/types/music';
import { buildImmersiveCoverPalette, buildTonalPaletteFromHex } from '@/src/utils/coverColor';

export const PALETTES: Record<PaletteKey, PalettePreset> = {
  solsticio: {
    id: 'solsticio',
    label: 'Terracota',
    swatch: '#9E4A2E',
    light: {
      primary: '#9E4A2E',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFDBD0',
      onPrimaryContainer: '#390C00',
      secondaryContainer: '#F5DFD7',
      onSecondaryContainer: '#2B160F',
      tertiary: '#6C5D2E',
      surface: '#FCF8F6',
      surfaceContainerLow: '#F6F0EC',
      surfaceContainer: '#EFE8E3',
      surfaceContainerHigh: '#E9E0DA',
      surfaceContainerHighest: '#E2D7D0',
      onSurface: '#201A18',
      onSurfaceVariant: '#53433E',
      outline: '#85736D',
      outlineVariant: '#D8C2BA',
      glow: 'rgba(158, 74, 46, 0.22)',
    },
    dark: {
      primary: '#FFB59C',
      onPrimary: '#5D1903',
      primaryContainer: '#7C3118',
      onPrimaryContainer: '#FFDBD0',
      secondaryContainer: '#45312A',
      onSecondaryContainer: '#F5DFD7',
      tertiary: '#DAC58C',
      surface: '#171210',
      surfaceContainerLow: '#201A18',
      surfaceContainer: '#251E1B',
      surfaceContainerHigh: '#2F2825',
      surfaceContainerHighest: '#3B322F',
      onSurface: '#EDE0DC',
      onSurfaceVariant: '#D8C2BA',
      outline: '#A08D86',
      outlineVariant: '#53433E',
      glow: 'rgba(255, 181, 156, 0.16)',
    },
  },
  marea: {
    id: 'marea',
    label: 'Marea',
    swatch: '#1F6372',
    light: {
      primary: '#1F6372',
      onPrimary: '#FFFFFF',
      primaryContainer: '#B7ECFA',
      onPrimaryContainer: '#001F26',
      secondaryContainer: '#D4E6EC',
      onSecondaryContainer: '#0E242A',
      tertiary: '#4B5E82',
      surface: '#F5F9FA',
      surfaceContainerLow: '#EDF3F5',
      surfaceContainer: '#E5ECEF',
      surfaceContainerHigh: '#DEE6EA',
      surfaceContainerHighest: '#D6E0E5',
      onSurface: '#171C1E',
      onSurfaceVariant: '#3F484C',
      outline: '#70787C',
      outlineVariant: '#BFC8CC',
      glow: 'rgba(31, 99, 114, 0.2)',
    },
    dark: {
      primary: '#8CD1E1',
      onPrimary: '#003640',
      primaryContainer: '#004E5C',
      onPrimaryContainer: '#B7ECFA',
      secondaryContainer: '#2A3F45',
      onSecondaryContainer: '#D4E6EC',
      tertiary: '#B3C7F0',
      surface: '#0F1416',
      surfaceContainerLow: '#171C1E',
      surfaceContainer: '#1B2123',
      surfaceContainerHigh: '#252B2E',
      surfaceContainerHighest: '#30373A',
      onSurface: '#DFE3E5',
      onSurfaceVariant: '#BFC8CC',
      outline: '#899296',
      outlineVariant: '#3F484C',
      glow: 'rgba(140, 209, 225, 0.15)',
    },
  },
  jardin: {
    id: 'jardin',
    label: 'Olivo',
    swatch: '#3E694C',
    light: {
      primary: '#3E694C',
      onPrimary: '#FFFFFF',
      primaryContainer: '#C1EECA',
      onPrimaryContainer: '#00210E',
      secondaryContainer: '#DCE8DD',
      onSecondaryContainer: '#142419',
      tertiary: '#446373',
      surface: '#F7FAF6',
      surfaceContainerLow: '#F0F4EE',
      surfaceContainer: '#E8EDE7',
      surfaceContainerHigh: '#E2E7E0',
      surfaceContainerHighest: '#DBE1DA',
      onSurface: '#181D19',
      onSurfaceVariant: '#414942',
      outline: '#717972',
      outlineVariant: '#C1C9C0',
      glow: 'rgba(62, 105, 76, 0.2)',
    },
    dark: {
      primary: '#A4D3AE',
      onPrimary: '#0F381E',
      primaryContainer: '#275035',
      onPrimaryContainer: '#C1EECA',
      secondaryContainer: '#2E3D31',
      onSecondaryContainer: '#DCE8DD',
      tertiary: '#ABCBE0',
      surface: '#101511',
      surfaceContainerLow: '#181D19',
      surfaceContainer: '#1C221D',
      surfaceContainerHigh: '#262C27',
      surfaceContainerHighest: '#313832',
      onSurface: '#E0E4DF',
      onSurfaceVariant: '#C1C9C0',
      outline: '#8B938B',
      outlineVariant: '#414942',
      glow: 'rgba(164, 211, 174, 0.15)',
    },
  },
  nocturno: {
    id: 'nocturno',
    label: 'Ciruela',
    swatch: '#6B4E7F',
    light: {
      primary: '#6B4E7F',
      onPrimary: '#FFFFFF',
      primaryContainer: '#F0DAFF',
      onPrimaryContainer: '#250D38',
      secondaryContainer: '#EAE0F0',
      onSecondaryContainer: '#231A29',
      tertiary: '#825264',
      surface: '#FAF7FC',
      surfaceContainerLow: '#F3EEF6',
      surfaceContainer: '#ECE6F0',
      surfaceContainerHigh: '#E6DFEB',
      surfaceContainerHighest: '#DFD8E5',
      onSurface: '#1D1A1F',
      onSurfaceVariant: '#49444D',
      outline: '#7A747E',
      outlineVariant: '#CAC3CE',
      glow: 'rgba(107, 78, 127, 0.22)',
    },
    dark: {
      primary: '#D7B7ED',
      onPrimary: '#3B204E',
      primaryContainer: '#533766',
      onPrimaryContainer: '#F0DAFF',
      secondaryContainer: '#3B3242',
      onSecondaryContainer: '#EAE0F0',
      tertiary: '#F3B7CB',
      surface: '#141216',
      surfaceContainerLow: '#1D1A1F',
      surfaceContainer: '#211E23',
      surfaceContainerHigh: '#2C282E',
      surfaceContainerHighest: '#373339',
      onSurface: '#E7E0E8',
      onSurfaceVariant: '#CAC3CE',
      outline: '#948E98',
      outlineVariant: '#49444D',
      glow: 'rgba(215, 183, 237, 0.16)',
    },
  },
  horizonte: {
    id: 'horizonte',
    label: 'Ocre',
    swatch: '#8B621A',
    light: {
      primary: '#8B621A',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFDEAE',
      onPrimaryContainer: '#2B1B00',
      secondaryContainer: '#F1E3CC',
      onSecondaryContainer: '#271E0F',
      tertiary: '#5C633A',
      surface: '#FCF9F3',
      surfaceContainerLow: '#F6F1E9',
      surfaceContainer: '#EFE9E0',
      surfaceContainerHigh: '#E8E2D8',
      surfaceContainerHighest: '#E1DBD0',
      onSurface: '#1F1B15',
      onSurfaceVariant: '#4E4639',
      outline: '#807668',
      outlineVariant: '#D2C5B4',
      glow: 'rgba(139, 98, 26, 0.22)',
    },
    dark: {
      primary: '#F3C674',
      onPrimary: '#473000',
      primaryContainer: '#694800',
      onPrimaryContainer: '#FFDEAE',
      secondaryContainer: '#413726',
      onSecondaryContainer: '#F1E3CC',
      tertiary: '#C4CD9B',
      surface: '#16130E',
      surfaceContainerLow: '#1F1B15',
      surfaceContainer: '#231F19',
      surfaceContainerHigh: '#2E2922',
      surfaceContainerHighest: '#39342C',
      onSurface: '#EAE1D5',
      onSurfaceVariant: '#D2C5B4',
      outline: '#9B8F80',
      outlineVariant: '#4E4639',
      glow: 'rgba(243, 198, 116, 0.15)',
    },
  },
  frecuencia: {
    id: 'frecuencia',
    label: 'Cobalto',
    swatch: '#3D5793',
    light: {
      primary: '#3D5793',
      onPrimary: '#FFFFFF',
      primaryContainer: '#D8E2FF',
      onPrimaryContainer: '#001944',
      secondaryContainer: '#DDE3F1',
      onSecondaryContainer: '#151E30',
      tertiary: '#8B4A65',
      surface: '#F7F8FC',
      surfaceContainerLow: '#EFF1F7',
      surfaceContainer: '#E8EBF2',
      surfaceContainerHigh: '#E1E5ED',
      surfaceContainerHighest: '#DAE0E9',
      onSurface: '#1A1C21',
      onSurfaceVariant: '#44464F',
      outline: '#747780',
      outlineVariant: '#C4C6D0',
      glow: 'rgba(61, 87, 147, 0.22)',
    },
    dark: {
      primary: '#AEC6FF',
      onPrimary: '#082E6D',
      primaryContainer: '#24407A',
      onPrimaryContainer: '#D8E2FF',
      secondaryContainer: '#2E3648',
      onSecondaryContainer: '#DDE3F1',
      tertiary: '#FFB0CC',
      surface: '#111318',
      surfaceContainerLow: '#1A1C21',
      surfaceContainer: '#1E2026',
      surfaceContainerHigh: '#282B31',
      surfaceContainerHighest: '#33363C',
      onSurface: '#E2E2E9',
      onSurfaceVariant: '#C4C6D0',
      outline: '#8E909A',
      outlineVariant: '#44464F',
      glow: 'rgba(174, 198, 255, 0.16)',
    },
  },
  monocromo: {
    id: 'monocromo',
    label: 'Monocromático',
    swatch: '#3F3F46',
    light: {
      primary: '#18181B',
      onPrimary: '#FFFFFF',
      primaryContainer: '#E4E4E7',
      onPrimaryContainer: '#18181B',
      secondaryContainer: '#EBEBEE',
      onSecondaryContainer: '#27272A',
      tertiary: '#52525B',
      surface: '#FAFAFA',
      surfaceContainerLow: '#F4F4F5',
      surfaceContainer: '#ECECEE',
      surfaceContainerHigh: '#E4E4E7',
      surfaceContainerHighest: '#DCDCE0',
      onSurface: '#18181B',
      onSurfaceVariant: '#52525B',
      outline: '#71717A',
      outlineVariant: '#D4D4D8',
      glow: 'rgba(24, 24, 27, 0.14)',
    },
    dark: {
      primary: '#F4F4F5',
      onPrimary: '#18181B',
      primaryContainer: '#323236',
      onPrimaryContainer: '#FAFAFA',
      secondaryContainer: '#27272B',
      onSecondaryContainer: '#E4E4E7',
      tertiary: '#A1A1AA',
      surface: '#111113',
      surfaceContainerLow: '#18181B',
      surfaceContainer: '#1E1E22',
      surfaceContainerHigh: '#27272C',
      surfaceContainerHighest: '#323238',
      onSurface: '#F4F4F5',
      onSurfaceVariant: '#B4B4BC',
      outline: '#8B8B94',
      outlineVariant: '#3A3A42',
      glow: 'rgba(255, 255, 255, 0.12)',
    },
  },
};

export const PALETTE_LIST: PalettePreset[] = Object.values(PALETTES);

export interface ApplyPaletteOptions {
  customSeedHex?: string | null;
  customMonochrome?: boolean;
  immersiveSeedHex?: string | null;
  immersiveMonochrome?: boolean;
  pureBlack?: boolean;
}

export function applyPaletteToRoot(
  paletteKey: PaletteKey,
  isDark: boolean,
  options?: ApplyPaletteOptions
) {
  const preset = PALETTES[paletteKey] ?? PALETTES.solsticio;

  let colors: TonalColors;
  if (options?.immersiveSeedHex) {
    colors = buildImmersiveCoverPalette(
      options.immersiveSeedHex,
      Boolean(options.immersiveMonochrome)
    );
  } else {
    if (options?.customMonochrome) {
      colors = isDark ? PALETTES.monocromo.dark : PALETTES.monocromo.light;
    } else if (options?.customSeedHex) {
      colors = buildTonalPaletteFromHex(options.customSeedHex, isDark);
    } else {
      colors = isDark ? preset.dark : preset.light;
    }

    if (isDark && options?.pureBlack) {
      colors = {
        ...colors,
        surface: '#000000',
        surfaceContainerLow: '#0A0A0A',
        surfaceContainer: '#111111',
        surfaceContainerHigh: '#191919',
        surfaceContainerHighest: '#232323',
        onSurface: '#F4F4F5',
        onSurfaceVariant: '#B8B8C0',
        outlineVariant: '#2D2D2D',
      };
    }
  }

  const root = document.documentElement;

  root.style.setProperty('--md-primary', colors.primary);
  root.style.setProperty('--md-on-primary', colors.onPrimary);
  root.style.setProperty('--md-primary-container', colors.primaryContainer);
  root.style.setProperty('--md-on-primary-container', colors.onPrimaryContainer);
  root.style.setProperty('--md-secondary-container', colors.secondaryContainer);
  root.style.setProperty('--md-on-secondary-container', colors.onSecondaryContainer);
  root.style.setProperty('--md-tertiary', colors.tertiary);
  root.style.setProperty('--md-surface', colors.surface);
  root.style.setProperty('--md-surface-container-low', colors.surfaceContainerLow);
  root.style.setProperty('--md-surface-container', colors.surfaceContainer);
  root.style.setProperty('--md-surface-container-high', colors.surfaceContainerHigh);
  root.style.setProperty('--md-surface-container-highest', colors.surfaceContainerHighest);
  root.style.setProperty('--md-on-surface', colors.onSurface);
  root.style.setProperty('--md-on-surface-variant', colors.onSurfaceVariant);
  root.style.setProperty('--md-outline', colors.outline);
  root.style.setProperty('--md-outline-variant', colors.outlineVariant);
  root.style.setProperty('--md-glow', colors.glow);
}
