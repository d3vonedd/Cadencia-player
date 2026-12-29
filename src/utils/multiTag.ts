import { Album, Song } from '../types/music';

export const DEFAULT_ARTIST_SEPARATORS = [',', '&', ';'];
export const DEFAULT_ALBUM_SEPARATORS = [',', '&', ';'];

export function toTagKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function splitTagList(
  raw: string,
  enabled: boolean,
  separators: string[]
): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (!enabled || separators.length === 0) return [trimmed];

  const validSeparators = Array.from(
    new Set(separators.map((sep) => sep.trim()).filter(Boolean))
  ).sort((a, b) => b.length - a.length);

  if (validSeparators.length === 0) return [trimmed];

  const patterns = validSeparators.map((sep) => {
    const escaped = escapeRegExp(sep);
    // Word-like separators (e.g. "feat.", "ft.", "vs", "x") require surrounding spaces
    // so letters inside normal artist names are never split accidentally.
    if (/[a-zA-Z0-9\u00C0-\u024F]/.test(sep)) {
      return `\\s+${escaped}\\s+`;
    }
    return `\\s*${escaped}\\s*`;
  });

  const regex = new RegExp(patterns.join('|'), 'gi');
  const rawParts = trimmed
    .split(regex)
    .map((part) => part.trim())
    .filter(Boolean);

  if (rawParts.length === 0) return [trimmed];

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of rawParts) {
    const key = toTagKey(part);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
  }

  return unique.length > 0 ? unique : [trimmed];
}

export function getSongArtistNames(
  song: Pick<Song, 'artistName'>,
  multiArtistSupport = true,
  artistSeparators: string[] = DEFAULT_ARTIST_SEPARATORS
): string[] {
  return splitTagList(song.artistName, multiArtistSupport, artistSeparators);
}

export function getSongAlbumNames(
  song: Pick<Song, 'albumTitle'>,
  multiArtistSupport = true
): string[] {
  return splitTagList(
    song.albumTitle,
    multiArtistSupport,
    DEFAULT_ALBUM_SEPARATORS
  );
}

export function songHasArtist(
  song: Pick<Song, 'artistId' | 'artistName'>,
  artistId: string,
  artistName: string,
  multiArtistSupport = true,
  artistSeparators: string[] = DEFAULT_ARTIST_SEPARATORS
): boolean {
  if (song.artistId === artistId) return true;
  if (!multiArtistSupport) {
    return toTagKey(song.artistName) === toTagKey(artistName);
  }
  const targetKey = toTagKey(artistName);
  return getSongArtistNames(song, multiArtistSupport, artistSeparators).some(
    (name) => toTagKey(name) === targetKey
  );
}

export function songHasAlbum(
  song: Pick<Song, 'albumId' | 'albumTitle'>,
  albumId: string,
  albumTitle: string,
  multiArtistSupport = true
): boolean {
  if (song.albumId === albumId) return true;
  if (!multiArtistSupport) {
    return toTagKey(song.albumTitle) === toTagKey(albumTitle);
  }
  const targetKey = toTagKey(albumTitle);
  return getSongAlbumNames(song, multiArtistSupport).some(
    (title) => toTagKey(title) === targetKey
  );
}

export function albumHasArtist(
  album: Pick<Album, 'artistId' | 'artistName'>,
  artistId: string,
  artistName: string,
  multiArtistSupport = true,
  artistSeparators: string[] = DEFAULT_ARTIST_SEPARATORS
): boolean {
  if (album.artistId === artistId) return true;
  if (!multiArtistSupport) {
    return toTagKey(album.artistName) === toTagKey(artistName);
  }
  const targetKey = toTagKey(artistName);
  return splitTagList(
    album.artistName,
    multiArtistSupport,
    artistSeparators
  ).some((name) => toTagKey(name) === targetKey);
}
