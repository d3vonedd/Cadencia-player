import { PaletteKey, TonalColors } from '@/src/types/music';

export interface CoverColorInfo {
  hex: string;
  palette: PaletteKey;
  isMonochrome: boolean;
}

const extractionCache = new Map<string, Promise<CoverColorInfo | null>>();

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) return null;
  const num = Number.parseInt(cleaned, 16);
  if (Number.isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  switch (max) {
    case rn:
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
      break;
    case gn:
      h = (bn - rn) / d + 2;
      break;
    default:
      h = (rn - gn) / d + 4;
      break;
  }
  h *= 60;

  return { h, s, l };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const light = clamp(l, 0, 1);

  if (sat === 0) {
    const val = Math.round(light * 255);
    return { r: val, g: val, b: val };
  }

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let rp = 0;
  let gp = 0;
  let bp = 0;

  if (hue < 60) {
    rp = c;
    gp = x;
  } else if (hue < 120) {
    rp = x;
    gp = c;
  } else if (hue < 180) {
    gp = c;
    bp = x;
  } else if (hue < 240) {
    gp = x;
    bp = c;
  } else if (hue < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
): number {
  const l1 = relativeLuminance(a.r, a.g, a.b);
  const l2 = relativeLuminance(b.r, b.g, b.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function mapHslToPaletteKey(h: number, s: number): PaletteKey {
  if (s < 0.1) return 'monocromo';
  const hue = ((h % 360) + 360) % 360;
  if (hue < 24 || hue >= 332) return 'solsticio';
  if (hue < 65) return 'horizonte';
  if (hue < 162) return 'jardin';
  if (hue < 210) return 'marea';
  if (hue < 258) return 'frecuencia';
  return 'nocturno';
}

export function buildTonalPaletteFromHex(seedHex: string, isDark: boolean): TonalColors {
  const parsed = hexToRgb(seedHex);
  if (!parsed) {
    // Fallback to neutral dark/light if hex is invalid
    return buildTonalPaletteFromHex('#9E4A2E', isDark);
  }

  const { h, s } = rgbToHsl(parsed.r, parsed.g, parsed.b);
  const accentS = clamp(s, 0.36, 0.82);
  const surfaceS = clamp(s * 0.22, 0.05, 0.16);
  const tertiaryHue = (h + 36) % 360;
  const tertiaryS = clamp(s * 0.56, 0.24, 0.58);

  if (!isDark) {
    // Ensure light primary achieves WCAG AA contrast against crisp white (#FFFFFF)
    const white = { r: 255, g: 255, b: 255 };
    let primaryL = 0.38;
    let primaryRgb = hslToRgb(h, accentS, primaryL);
    while (contrastRatio(primaryRgb, white) < 4.7 && primaryL > 0.18) {
      primaryL -= 0.02;
      primaryRgb = hslToRgb(h, accentS, primaryL);
    }

    const tertiaryRgb = hslToRgb(tertiaryHue, tertiaryS, 0.35);
    const tertiaryFinalHex =
      contrastRatio(tertiaryRgb, white) >= 4.5
        ? rgbToHex(tertiaryRgb.r, tertiaryRgb.g, tertiaryRgb.b)
        : hslToHex(tertiaryHue, tertiaryS, 0.28);

    return {
      primary: rgbToHex(primaryRgb.r, primaryRgb.g, primaryRgb.b),
      onPrimary: '#FFFFFF',
      primaryContainer: hslToHex(h, clamp(s * 0.85, 0.38, 0.86), 0.9),
      onPrimaryContainer: hslToHex(h, clamp(s * 0.78, 0.36, 0.84), 0.14),
      secondaryContainer: hslToHex(h, clamp(s * 0.34, 0.14, 0.38), 0.89),
      onSecondaryContainer: hslToHex(h, clamp(s * 0.45, 0.2, 0.5), 0.15),
      tertiary: tertiaryFinalHex,
      surface: hslToHex(h, surfaceS * 0.6, 0.978),
      surfaceContainerLow: hslToHex(h, surfaceS * 0.75, 0.955),
      surfaceContainer: hslToHex(h, surfaceS * 0.85, 0.93),
      surfaceContainerHigh: hslToHex(h, surfaceS * 0.95, 0.905),
      surfaceContainerHighest: hslToHex(h, surfaceS, 0.88),
      onSurface: hslToHex(h, surfaceS * 0.55, 0.11),
      onSurfaceVariant: hslToHex(h, surfaceS * 0.65, 0.29),
      outline: hslToHex(h, surfaceS * 0.5, 0.47),
      outlineVariant: hslToHex(h, surfaceS * 0.7, 0.8),
      glow: `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.22)`,
    };
  }

  // Dark mode tonal palette
  const primaryRgb = hslToRgb(h, clamp(s, 0.45, 0.86), 0.78);
  const surfaceRgb = hslToRgb(h, surfaceS * 0.9, 0.08);
  let darkPrimaryL = 0.78;
  let adjustedDarkPrimary = primaryRgb;
  while (contrastRatio(adjustedDarkPrimary, surfaceRgb) < 5.2 && darkPrimaryL < 0.88) {
    darkPrimaryL += 0.02;
    adjustedDarkPrimary = hslToRgb(h, clamp(s, 0.45, 0.86), darkPrimaryL);
  }

  return {
    primary: rgbToHex(adjustedDarkPrimary.r, adjustedDarkPrimary.g, adjustedDarkPrimary.b),
    onPrimary: hslToHex(h, clamp(s * 0.75, 0.35, 0.85), 0.14),
    primaryContainer: hslToHex(h, clamp(s * 0.65, 0.3, 0.72), 0.27),
    onPrimaryContainer: hslToHex(h, clamp(s * 0.85, 0.45, 0.9), 0.92),
    secondaryContainer: hslToHex(h, clamp(s * 0.3, 0.14, 0.36), 0.23),
    onSecondaryContainer: hslToHex(h, clamp(s * 0.45, 0.2, 0.5), 0.9),
    tertiary: hslToHex(tertiaryHue, clamp(s * 0.56, 0.28, 0.64), 0.76),
    surface: rgbToHex(surfaceRgb.r, surfaceRgb.g, surfaceRgb.b),
    surfaceContainerLow: hslToHex(h, surfaceS, 0.11),
    surfaceContainer: hslToHex(h, surfaceS, 0.135),
    surfaceContainerHigh: hslToHex(h, surfaceS * 0.95, 0.175),
    surfaceContainerHighest: hslToHex(h, surfaceS * 0.9, 0.22),
    onSurface: hslToHex(h, surfaceS * 0.45, 0.91),
    onSurfaceVariant: hslToHex(h, surfaceS * 0.55, 0.78),
    outline: hslToHex(h, surfaceS * 0.4, 0.57),
    outlineVariant: hslToHex(h, surfaceS * 0.6, 0.29),
    glow: `rgba(${adjustedDarkPrimary.r}, ${adjustedDarkPrimary.g}, ${adjustedDarkPrimary.b}, 0.18)`,
  };
}

/**
 * Generates an immersive, theme-independent palette directly from a cover's dominant color
 * so Album, Playlist, and Artist detail pages stay visually consistent regardless of Light/Dark mode.
 */
export function buildImmersiveCoverPalette(
  seedHex: string,
  isMonochrome = false
): TonalColors {
  const parsed = hexToRgb(seedHex);
  if (!parsed) {
    return buildImmersiveCoverPalette('#9E4A2E', false);
  }

  const { h, s, l } = rgbToHsl(parsed.r, parsed.g, parsed.b);

  if (isMonochrome || s < 0.08) {
    return {
      primary: '#F4F4F5',
      onPrimary: '#161618',
      primaryContainer: '#36363C',
      onPrimaryContainer: '#FAFAFA',
      secondaryContainer: '#2B2B30',
      onSecondaryContainer: '#ECECEE',
      tertiary: '#B8B8C2',
      surface: '#161618',
      surfaceContainerLow: '#1E1E22',
      surfaceContainer: '#242429',
      surfaceContainerHigh: '#2E2E34',
      surfaceContainerHighest: '#393941',
      onSurface: '#F5F5F7',
      onSurfaceVariant: '#C6C6CF',
      outline: '#8F8F98',
      outlineVariant: '#44444D',
      glow: 'rgba(255, 255, 255, 0.16)',
    };
  }

  const bgS = clamp(s * 0.82, 0.28, 0.68);
  const bgL = clamp(0.11 + l * 0.13, 0.12, 0.21);
  const surfaceRgb = hslToRgb(h, bgS, bgL);

  const glowRgb = hslToRgb(h, clamp(s, 0.45, 0.9), clamp(l, 0.38, 0.56));
  const tertiaryHue = (h + 34) % 360;

  let primaryL = 0.78;
  let primaryRgb = hslToRgb(h, clamp(s, 0.48, 0.88), primaryL);
  while (contrastRatio(primaryRgb, surfaceRgb) < 5.5 && primaryL < 0.9) {
    primaryL += 0.02;
    primaryRgb = hslToRgb(h, clamp(s, 0.48, 0.88), primaryL);
  }

  return {
    primary: rgbToHex(primaryRgb.r, primaryRgb.g, primaryRgb.b),
    onPrimary: hslToHex(h, clamp(s * 0.8, 0.36, 0.85), 0.13),
    primaryContainer: hslToHex(h, clamp(s * 0.72, 0.34, 0.76), clamp(bgL + 0.14, 0.26, 0.34)),
    onPrimaryContainer: hslToHex(h, clamp(s * 0.82, 0.4, 0.9), 0.94),
    secondaryContainer: hslToHex(h, clamp(bgS * 0.78, 0.22, 0.54), clamp(bgL + 0.09, 0.21, 0.3)),
    onSecondaryContainer: hslToHex(h, 0.3, 0.94),
    tertiary: hslToHex(tertiaryHue, clamp(s * 0.6, 0.3, 0.68), 0.78),
    surface: rgbToHex(surfaceRgb.r, surfaceRgb.g, surfaceRgb.b),
    surfaceContainerLow: hslToHex(h, bgS * 0.96, bgL + 0.035),
    surfaceContainer: hslToHex(h, bgS * 0.94, bgL + 0.06),
    surfaceContainerHigh: hslToHex(h, bgS * 0.9, bgL + 0.095),
    surfaceContainerHighest: hslToHex(h, bgS * 0.86, bgL + 0.135),
    onSurface: hslToHex(h, 0.2, 0.96),
    onSurfaceVariant: hslToHex(h, 0.22, 0.8),
    outline: hslToHex(h, bgS * 0.55, 0.62),
    outlineVariant: hslToHex(h, clamp(bgS * 0.65, 0.16, 0.42), 0.32),
    glow: `rgba(${glowRgb.r}, ${glowRgb.g}, ${glowRgb.b}, 0.46)`,
  };
}

export interface VividCoverColors {
  vividBg: string;
  vividBgDeep: string;
  vividContainer: string;
  gradientTop: string;
  gradientMid: string;
  accent: string;
  onAccent: string;
  container: string;
  onContainer: string;
  outlineVariant: string;
}

/**
 * Generates vivid, theme-independent colors from a song's cover for the
 * NowPlayingSheet "Coloreado", "Degradado", and "Desenfoque" modes.
 */
export function buildVividCoverColors(
  seedHex: string,
  isMonochrome = false
): VividCoverColors {
  const parsed = hexToRgb(seedHex);
  if (!parsed) {
    return buildVividCoverColors('#9E4A2E', false);
  }

  const { h, s, l } = rgbToHsl(parsed.r, parsed.g, parsed.b);
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };

  if (isMonochrome || s < 0.08) {
    return {
      vividBg: '#2C2C32',
      vividBgDeep: '#1E1E24',
      vividContainer: '#3B3B44',
      gradientTop: '#4A4A54',
      gradientMid: '#24242A',
      accent: '#FFFFFF',
      onAccent: '#141416',
      container: '#383840',
      onContainer: '#FFFFFF',
      outlineVariant: 'rgba(255, 255, 255, 0.18)',
    };
  }

  // Vivid solid color for "Coloreado" — rich saturation, never pale/pastel, WCAG AA with white text
  const vividS = clamp(Math.max(s * 1.18, 0.58), 0.54, 0.88);
  let vividL = clamp(l, 0.28, 0.42);
  let vividRgb = hslToRgb(h, vividS, vividL);
  while (contrastRatio(vividRgb, white) < 4.6 && vividL > 0.2) {
    vividL -= 0.02;
    vividRgb = hslToRgb(h, vividS, vividL);
  }
  const vividBg = rgbToHex(vividRgb.r, vividRgb.g, vividRgb.b);
  const vividBgDeep = hslToHex(h, clamp(vividS * 0.96, 0.48, 0.86), Math.max(0.14, vividL - 0.09));
  const vividContainer = hslToHex(
    h,
    clamp(vividS * 0.9, 0.45, 0.84),
    clamp(vividL + 0.09, 0.3, 0.48)
  );

  // Vivid top color for "Degradado" (top = cover color -> bottom = pure black)
  const gradS = clamp(Math.max(s * 1.15, 0.56), 0.52, 0.88);
  let gradTopL = clamp(l, 0.34, 0.48);
  let gradTopRgb = hslToRgb(h, gradS, gradTopL);
  while (contrastRatio(gradTopRgb, white) < 4.1 && gradTopL > 0.24) {
    gradTopL -= 0.02;
    gradTopRgb = hslToRgb(h, gradS, gradTopL);
  }
  const gradientTop = rgbToHex(gradTopRgb.r, gradTopRgb.g, gradTopRgb.b);
  const gradientMid = hslToHex(h, clamp(gradS * 0.95, 0.46, 0.86), Math.max(0.12, gradTopL * 0.5));

  // Bright luminous accent for controls over dark gradient/blur surfaces
  let accentL = 0.76;
  const accentS = clamp(Math.max(s * 1.05, 0.52), 0.48, 0.88);
  let accentRgb = hslToRgb(h, accentS, accentL);
  while (contrastRatio(accentRgb, black) < 7.2 && accentL < 0.88) {
    accentL += 0.02;
    accentRgb = hslToRgb(h, accentS, accentL);
  }
  const accent = rgbToHex(accentRgb.r, accentRgb.g, accentRgb.b);
  const onAccent = hslToHex(h, clamp(s * 0.8, 0.36, 0.82), 0.11);

  return {
    vividBg,
    vividBgDeep,
    vividContainer,
    gradientTop,
    gradientMid,
    accent,
    onAccent,
    container: hslToHex(h, clamp(s * 0.65, 0.32, 0.72), 0.24),
    onContainer: '#FFFFFF',
    outlineVariant: 'rgba(255, 255, 255, 0.18)',
  };
}

function analyzeImagePixels(img: HTMLImageElement): CoverColorInfo | null {
  const size = 40;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, size, size).data;
  } catch {
    return null;
  }

  interface Bucket {
    weight: number;
    rSum: number;
    gSum: number;
    bSum: number;
    sSum: number;
    lSum: number;
  }

  const hueBins = 24;
  const buckets = new Map<number, Bucket>();
  let totalWeight = 0;
  let totalSatWeight = 0;
  let fallbackR = 0;
  let fallbackG = 0;
  let fallbackB = 0;
  let fallbackW = 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const a = data[idx + 3];
      if (a < 128) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const { h, s, l } = rgbToHsl(r, g, b);

      // Slightly emphasize central region of cover artwork over edge borders
      const dx = (x / (size - 1)) * 2 - 1;
      const dy = (y / (size - 1)) * 2 - 1;
      const centerFactor = 1.25 - 0.35 * Math.min(1, Math.hypot(dx, dy));

      fallbackR += r * centerFactor;
      fallbackG += g * centerFactor;
      fallbackB += b * centerFactor;
      fallbackW += centerFactor;

      // Ignore near-pure black/white pixels unless no vibrant pixels exist
      if (l < 0.06 || l > 0.94) continue;

      const lightnessScore = 1 - Math.abs(l - 0.48) * 1.15;
      const chromaScore = s >= 0.14 ? 0.55 + Math.pow(s, 1.35) * 3.8 : 0.12;
      const weight = centerFactor * Math.max(0.1, lightnessScore) * chromaScore;

      totalWeight += weight;
      totalSatWeight += s * centerFactor;

      const bin = s < 0.11 ? -1 : Math.floor((((h % 360) + 360) % 360) / (360 / hueBins));
      const existing = buckets.get(bin);
      if (existing) {
        existing.weight += weight;
        existing.rSum += r * weight;
        existing.gSum += g * weight;
        existing.bSum += b * weight;
        existing.sSum += s * weight;
        existing.lSum += l * weight;
      } else {
        buckets.set(bin, {
          weight,
          rSum: r * weight,
          gSum: g * weight,
          bSum: b * weight,
          sSum: s * weight,
          lSum: l * weight,
        });
      }
    }
  }

  if (fallbackW === 0) return null;

  const avgSat = totalSatWeight / fallbackW;

  // Prefer the strongest chromatic bucket; fall back to neutral/average if cover is grayscale
  let bestVibrant: Bucket | null = null;
  for (const [bin, bucket] of buckets.entries()) {
    if (bin === -1) continue;
    if (!bestVibrant || bucket.weight > bestVibrant.weight) {
      bestVibrant = bucket;
    }
  }

  const neutralBucket = buckets.get(-1);
  const isMonochromeCover =
    !bestVibrant ||
    (avgSat < 0.085 && (!neutralBucket || neutralBucket.weight > bestVibrant.weight * 0.8));

  if (isMonochromeCover) {
    const r = Math.round(fallbackR / fallbackW);
    const g = Math.round(fallbackG / fallbackW);
    const b = Math.round(fallbackB / fallbackW);
    return {
      hex: rgbToHex(r, g, b),
      palette: 'monocromo',
      isMonochrome: true,
    };
  }

  const chosen = bestVibrant!;
  const r = chosen.rSum / chosen.weight;
  const g = chosen.gSum / chosen.weight;
  const b = chosen.bSum / chosen.weight;
  const { h, s } = rgbToHsl(r, g, b);
  const palette = mapHslToPaletteKey(h, s);

  // If best bucket still had almost zero saturation or total weight was negligible, mark monochrome
  if (totalWeight === 0 || s < 0.1) {
    return {
      hex: rgbToHex(r, g, b),
      palette: 'monocromo',
      isMonochrome: true,
    };
  }

  return {
    hex: rgbToHex(r, g, b),
    palette,
    isMonochrome: false,
  };
}

export function extractCoverColorInfo(src: string): Promise<CoverColorInfo | null> {
  if (typeof window === 'undefined' || !src) {
    return Promise.resolve(null);
  }

  const cached = extractionCache.get(src);
  if (cached) return cached;

  const promise = new Promise<CoverColorInfo | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        resolve(analyzeImagePixels(img));
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      resolve(null);
    };

    img.src = src;
  });

  extractionCache.set(src, promise);
  return promise;
}
