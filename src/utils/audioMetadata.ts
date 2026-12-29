import { AudioMeta, LyricLine } from '@/src/types/music';
import { parseLyricsInput } from '@/src/data/lyrics';

export interface ExtractedAudioMetadata {
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: number;
  trackNumber: number;
  duration: number;
  coverUrl: string;
  coverBlob?: Blob;
  lyricsText: string;
  lyricsLines: LyricLine[];
  audioMeta: AudioMeta;
}

const HEAD_SLICE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_ID3_SLICE_BYTES = 8 * 1024 * 1024; // 8 MB safety cap
const MAX_COVER_BYTES = 6 * 1024 * 1024; // 6 MB safety cap
const MAX_LYRICS_CHARS = 30_000;

function cleanFileName(fileName: string): string {
  return fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeText(raw: string, maxLen = 200): string {
  return raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/\uFFFD+/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeLyrics(raw: string): string {
  const cleaned = raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > MAX_LYRICS_CHARS ? cleaned.slice(0, MAX_LYRICS_CHARS) : cleaned;
}

function detectFormatLabel(file: File): string {
  const ext = file.name.split('.').pop()?.toUpperCase();
  if (
    ext &&
    ['MP3', 'M4A', 'AAC', 'FLAC', 'OGG', 'OPUS', 'WAV', 'AIFF', 'WEBM'].includes(ext)
  ) {
    return ext;
  }
  if (file.type.startsWith('audio/')) {
    return file.type.replace('audio/', '').split(';')[0].toUpperCase();
  }
  return 'AUDIO';
}

function readSynchsafe(view: DataView, offset: number): number {
  return (
    ((view.getUint8(offset) & 0x7f) << 21) |
    ((view.getUint8(offset + 1) & 0x7f) << 14) |
    ((view.getUint8(offset + 2) & 0x7f) << 7) |
    (view.getUint8(offset + 3) & 0x7f)
  );
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let out = '';
  const end = Math.min(bytes.length, start + len);
  for (let i = start; i < end; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function stripNulls(str: string): string {
  return str.replace(/\0+/g, '').trim();
}

function decodeTextWithEncoding(bytes: Uint8Array, encoding: number): string {
  if (bytes.length === 0) return '';
  try {
    if (encoding === 0) {
      return stripNulls(new TextDecoder('iso-8859-1').decode(bytes));
    }
    if (encoding === 1) {
      if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
        return stripNulls(new TextDecoder('utf-16be').decode(bytes.subarray(2)));
      }
      if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
        return stripNulls(new TextDecoder('utf-16le').decode(bytes.subarray(2)));
      }
      return stripNulls(new TextDecoder('utf-16le').decode(bytes));
    }
    if (encoding === 2) {
      return stripNulls(new TextDecoder('utf-16be').decode(bytes));
    }
    return stripNulls(new TextDecoder('utf-8', { fatal: false }).decode(bytes));
  } catch {
    return stripNulls(new TextDecoder('utf-8', { fatal: false }).decode(bytes));
  }
}

function findTerminator(bytes: Uint8Array, start: number, isDoubleByte: boolean): number {
  if (isDoubleByte) {
    for (let i = start; i + 1 < bytes.length; i += 2) {
      if (bytes[i] === 0 && bytes[i + 1] === 0) return i;
    }
    return bytes.length;
  }
  for (let i = start; i < bytes.length; i += 1) {
    if (bytes[i] === 0) return i;
  }
  return bytes.length;
}

function removeUnsync(bytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(bytes.length);
  let writeIdx = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    out[writeIdx++] = bytes[i];
    if (bytes[i] === 0xff && i + 1 < bytes.length && bytes[i + 1] === 0x00) {
      i += 1;
    }
  }
  return out.subarray(0, writeIdx);
}

interface CoverAsset {
  url: string;
  blob: Blob;
}

function bytesToCoverAsset(bytes: Uint8Array, mime: string): CoverAsset | null {
  if (bytes.length < 64 || bytes.length > MAX_COVER_BYTES) return null;
  const safeMime = mime && mime.startsWith('image/') ? mime : 'image/jpeg';
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: safeMime });
  return {
    url: URL.createObjectURL(blob),
    blob,
  };
}

function parseGenreValue(raw: string): string {
  const cleaned = sanitizeText(raw, 60);
  if (!cleaned) return '';
  return cleaned.replace(/^\(\d+\)\s*/, '').trim() || cleaned;
}

function parseTrackNumber(raw: string): number {
  const match = raw.match(/\d+/);
  const parsed = match ? parseInt(match[0], 10) : 1;
  return Number.isFinite(parsed) && parsed > 0 && parsed < 1000 ? parsed : 1;
}

function parseYear(raw: string): number | null {
  const match = raw.match(/(19\d{2}|20\d{2})/);
  if (!match) return null;
  return parseInt(match[1], 10);
}

interface ParsedFields {
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  year?: number;
  trackNumber?: number;
  coverUrl?: string;
  coverBlob?: Blob;
  lyricsText?: string;
  sampleRate?: number;
}

function mergeFields(target: ParsedFields, source: ParsedFields) {
  if (!target.title && source.title) target.title = source.title;
  if (!target.artist && source.artist) target.artist = source.artist;
  if (!target.album && source.album) target.album = source.album;
  if (!target.genre && source.genre) target.genre = source.genre;
  if (!target.year && source.year) target.year = source.year;
  if (!target.trackNumber && source.trackNumber) target.trackNumber = source.trackNumber;
  if (!target.coverUrl && source.coverUrl) {
    target.coverUrl = source.coverUrl;
    target.coverBlob = source.coverBlob;
  }
  if (!target.lyricsText && source.lyricsText) target.lyricsText = source.lyricsText;
  if (!target.sampleRate && source.sampleRate) target.sampleRate = source.sampleRate;
}

// =========================================================================
// ID3v2 Parser (v2.2, v2.3, v2.4)
// =========================================================================
function parseID3v2(rawBytes: Uint8Array, startOffset = 0): ParsedFields {
  const result: ParsedFields = {};
  if (rawBytes.length < startOffset + 10) return result;
  if (readAscii(rawBytes, startOffset, 3) !== 'ID3') return result;

  const view = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
  const major = view.getUint8(startOffset + 3);
  if (major < 2 || major > 4) return result;

  const flags = view.getUint8(startOffset + 5);
  const tagSize = readSynchsafe(view, startOffset + 6);
  const tagEnd = Math.min(rawBytes.length, startOffset + 10 + tagSize);

  const isUnsyncAll = (flags & 0x80) !== 0;
  let body = rawBytes.subarray(startOffset + 10, tagEnd);
  if (major <= 3 && isUnsyncAll) {
    body = removeUnsync(body);
  }

  let offset = 0;
  if ((flags & 0x40) !== 0 && body.length >= 4) {
    const bodyView = new DataView(body.buffer, body.byteOffset, body.byteLength);
    const extSize =
      major === 4 ? readSynchsafe(bodyView, 0) : bodyView.getUint32(0, false) + 4;
    if (extSize > 0 && extSize < body.length) {
      offset += extSize;
    }
  }

  const bodyView = new DataView(body.buffer, body.byteOffset, body.byteLength);
  let frameGuard = 0;

  while (offset < body.length && frameGuard < 500) {
    frameGuard += 1;
    const headerSize = major === 2 ? 6 : 10;
    if (offset + headerSize > body.length) break;

    const frameId = readAscii(body, offset, major === 2 ? 3 : 4);
    if (!frameId || frameId.charCodeAt(0) === 0) break;

    let frameSize = 0;
    let frameFlags = 0;

    if (major === 2) {
      frameSize = (body[offset + 3] << 16) | (body[offset + 4] << 8) | body[offset + 5];
    } else if (major === 4) {
      frameSize = readSynchsafe(bodyView, offset + 4);
      frameFlags = bodyView.getUint16(offset + 8, false);
    } else {
      frameSize = bodyView.getUint32(offset + 4, false);
      frameFlags = bodyView.getUint16(offset + 8, false);
    }

    if (frameSize <= 0 || offset + headerSize + frameSize > body.length) break;

    let payload = body.subarray(offset + headerSize, offset + headerSize + frameSize);
    offset += headerSize + frameSize;

    if (major === 4 && (frameFlags & 0x0002) !== 0) {
      payload = removeUnsync(payload);
    }
    if (major === 4 && (frameFlags & 0x0001) !== 0 && payload.length > 4) {
      payload = payload.subarray(4);
    }

    if (payload.length === 0) continue;

    // Text frames
    if (
      frameId === 'TIT2' || frameId === 'TT2' ||
      frameId === 'TPE1' || frameId === 'TP1' ||
      frameId === 'TALB' || frameId === 'TAL' ||
      frameId === 'TCON' || frameId === 'TCO' ||
      frameId === 'TYER' || frameId === 'TYE' || frameId === 'TDRC' ||
      frameId === 'TRCK' || frameId === 'TRK'
    ) {
      const encoding = payload[0];
      const text = sanitizeText(decodeTextWithEncoding(payload.subarray(1), encoding));
      if (!text) continue;
      if (frameId === 'TIT2' || frameId === 'TT2') result.title = text;
      else if (frameId === 'TPE1' || frameId === 'TP1') result.artist = text;
      else if (frameId === 'TALB' || frameId === 'TAL') result.album = text;
      else if (frameId === 'TCON' || frameId === 'TCO') result.genre = parseGenreValue(text);
      else if (frameId === 'TYER' || frameId === 'TYE' || frameId === 'TDRC') {
        const y = parseYear(text);
        if (y) result.year = y;
      } else if (frameId === 'TRCK' || frameId === 'TRK') {
        result.trackNumber = parseTrackNumber(text);
      }
    }

    // Embedded Picture (APIC / PIC)
    if ((frameId === 'APIC' || frameId === 'PIC') && !result.coverUrl && payload.length > 10) {
      const encoding = payload[0];
      const isDouble = encoding === 1 || encoding === 2;
      let pos = 1;
      let mime = 'image/jpeg';

      if (frameId === 'PIC') {
        const fmt = readAscii(payload, pos, 3).toUpperCase();
        pos += 3;
        mime = fmt === 'PNG' ? 'image/png' : fmt === 'GIF' ? 'image/gif' : 'image/jpeg';
      } else {
        const mimeEnd = findTerminator(payload, pos, false);
        const parsedMime = readAscii(payload, pos, mimeEnd - pos).trim();
        if (parsedMime) {
          mime = parsedMime.includes('/') ? parsedMime : `image/${parsedMime.toLowerCase()}`;
        }
        pos = mimeEnd + 1;
      }

      if (pos < payload.length) {
        pos += 1; // picture type byte
        const descEnd = findTerminator(payload, pos, isDouble);
        pos = descEnd + (isDouble ? 2 : 1);
        if (pos < payload.length) {
          const asset = bytesToCoverAsset(payload.subarray(pos), mime);
          if (asset) {
            result.coverUrl = asset.url;
            result.coverBlob = asset.blob;
          }
        }
      }
    }

    // Unsynchronized Lyrics (USLT / ULT)
    if ((frameId === 'USLT' || frameId === 'ULT') && payload.length > 4) {
      const encoding = payload[0];
      const isDouble = encoding === 1 || encoding === 2;
      let pos = 4;
      const descEnd = findTerminator(payload, pos, isDouble);
      pos = descEnd + (isDouble ? 2 : 1);
      if (pos < payload.length) {
        const lyrics = sanitizeLyrics(decodeTextWithEncoding(payload.subarray(pos), encoding));
        if (lyrics) result.lyricsText = lyrics;
      }
    }

    // Synchronized Lyrics (SYLT) fallback if no USLT present
    if (frameId === 'SYLT' && !result.lyricsText && payload.length > 6) {
      const encoding = payload[0];
      const isDouble = encoding === 1 || encoding === 2;
      const timestampFmt = payload[4];
      let pos = 6;
      const descEnd = findTerminator(payload, pos, isDouble);
      pos = descEnd + (isDouble ? 2 : 1);

      const lines: string[] = [];
      let lineGuard = 0;
      while (pos < payload.length && lineGuard < 600) {
        lineGuard += 1;
        const textEnd = findTerminator(payload, pos, isDouble);
        const text = sanitizeText(
          decodeTextWithEncoding(payload.subarray(pos, textEnd), encoding),
          240
        );
        pos = textEnd + (isDouble ? 2 : 1);
        if (pos + 4 > payload.length) break;
        const tsView = new DataView(payload.buffer, payload.byteOffset + pos, 4);
        const tsRaw = tsView.getUint32(0, false);
        pos += 4;

        if (text) {
          if (timestampFmt === 2) {
            const totalSec = tsRaw / 1000;
            const mm = Math.floor(totalSec / 60).toString().padStart(2, '0');
            const ss = Math.floor(totalSec % 60).toString().padStart(2, '0');
            lines.push(`[${mm}:${ss}] ${text}`);
          } else {
            lines.push(text);
          }
        }
      }
      if (lines.length > 0) result.lyricsText = sanitizeLyrics(lines.join('\n'));
    }
  }

  return result;
}

// =========================================================================
// ID3v1 fallback (last 128 bytes)
// =========================================================================
function parseID3v1(bytes: Uint8Array): ParsedFields {
  const result: ParsedFields = {};
  if (bytes.length < 128) return result;
  const start = bytes.length - 128;
  if (readAscii(bytes, start, 3) !== 'TAG') return result;

  const decoder = new TextDecoder('iso-8859-1');
  const readStr = (s: number, len: number) =>
    sanitizeText(stripNulls(decoder.decode(bytes.subarray(start + s, start + s + len))), len);

  const title = readStr(3, 30);
  const artist = readStr(33, 30);
  const album = readStr(63, 30);
  const year = parseYear(readStr(93, 4));

  if (title) result.title = title;
  if (artist) result.artist = artist;
  if (album) result.album = album;
  if (year) result.year = year;
  if (bytes[start + 125] === 0 && bytes[start + 126] > 0) {
    result.trackNumber = bytes[start + 126];
  }
  return result;
}

// =========================================================================
// FLAC & Vorbis Comments Parser
// =========================================================================
function parseFlacPictureBlock(bytes: Uint8Array): CoverAsset | null {
  if (bytes.length < 32) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 4;
  const mimeLen = view.getUint32(pos, false);
  pos += 4;
  if (mimeLen > 128 || pos + mimeLen > bytes.length) return null;
  const mime = readAscii(bytes, pos, mimeLen) || 'image/jpeg';
  pos += mimeLen;

  if (pos + 4 > bytes.length) return null;
  const descLen = view.getUint32(pos, false);
  pos += 4 + descLen + 16;
  if (pos + 4 > bytes.length) return null;
  const dataLen = view.getUint32(pos, false);
  pos += 4;
  if (dataLen < 64 || dataLen > MAX_COVER_BYTES || pos + dataLen > bytes.length) return null;
  return bytesToCoverAsset(bytes.subarray(pos, pos + dataLen), mime);
}

function parseVorbisComments(bytes: Uint8Array, target: ParsedFields) {
  if (bytes.length < 8) return;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const utf8 = new TextDecoder('utf-8', { fatal: false });

  let pos = 0;
  const vendorLen = view.getUint32(pos, true);
  if (vendorLen > bytes.length) return;
  pos += 4 + vendorLen;
  if (pos + 4 > bytes.length) return;

  const count = Math.min(view.getUint32(pos, true), 200);
  pos += 4;

  for (let i = 0; i < count && pos + 4 <= bytes.length; i += 1) {
    const len = view.getUint32(pos, true);
    pos += 4;
    if (len === 0 || pos + len > bytes.length) break;
    const entry = utf8.decode(bytes.subarray(pos, pos + len));
    pos += len;

    const eq = entry.indexOf('=');
    if (eq === -1) continue;
    const key = entry.slice(0, eq).toUpperCase();
    const val = entry.slice(eq + 1).trim();
    if (!val) continue;

    if (key === 'TITLE' && !target.title) target.title = sanitizeText(val);
    else if (key === 'ARTIST' && !target.artist) target.artist = sanitizeText(val);
    else if (key === 'ALBUM' && !target.album) target.album = sanitizeText(val);
    else if (key === 'GENRE' && !target.genre) target.genre = parseGenreValue(val);
    else if ((key === 'DATE' || key === 'YEAR') && !target.year) {
      const y = parseYear(val);
      if (y) target.year = y;
    } else if (key === 'TRACKNUMBER' && !target.trackNumber) {
      target.trackNumber = parseTrackNumber(val);
    } else if ((key === 'LYRICS' || key === 'UNSYNCEDLYRICS') && !target.lyricsText) {
      target.lyricsText = sanitizeLyrics(val);
    } else if (
      key === 'METADATA_BLOCK_PICTURE' &&
      !target.coverUrl &&
      val.length < MAX_COVER_BYTES * 1.4
    ) {
      try {
        const binStr = atob(val);
        const picBytes = new Uint8Array(binStr.length);
        for (let b = 0; b < binStr.length; b += 1) picBytes[b] = binStr.charCodeAt(b);
        const picAsset = parseFlacPictureBlock(picBytes);
        if (picAsset) {
          target.coverUrl = picAsset.url;
          target.coverBlob = picAsset.blob;
        }
      } catch {
        // Ignore invalid base64 picture
      }
    }
  }
}

function parseFLAC(bytes: Uint8Array): ParsedFields {
  const result: ParsedFields = {};
  if (bytes.length < 8 || readAscii(bytes, 0, 4) !== 'fLaC') return result;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 4;
  let guard = 0;

  while (pos + 4 <= bytes.length && guard < 64) {
    guard += 1;
    const header = view.getUint8(pos);
    const isLast = (header & 0x80) !== 0;
    const blockType = header & 0x7f;
    const blockLen = (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3];
    pos += 4;
    if (pos + blockLen > bytes.length) break;

    const block = bytes.subarray(pos, pos + blockLen);
    if (blockType === 0 && block.length >= 18) {
      result.sampleRate = (block[10] << 12) | (block[11] << 4) | (block[12] >> 4);
    } else if (blockType === 4) {
      parseVorbisComments(block, result);
    } else if (blockType === 6 && !result.coverUrl) {
      const picAsset = parseFlacPictureBlock(block);
      if (picAsset) {
        result.coverUrl = picAsset.url;
        result.coverBlob = picAsset.blob;
      }
    }

    pos += blockLen;
    if (isLast) break;
  }

  return result;
}

// =========================================================================
// OGG Vorbis / Opus Parser
// =========================================================================
function parseOGG(bytes: Uint8Array): ParsedFields {
  const result: ParsedFields = {};
  if (bytes.length < 32 || readAscii(bytes, 0, 4) !== 'OggS') return result;

  const chunks: Uint8Array[] = [];
  let total = 0;
  let pos = 0;

  while (pos + 27 <= bytes.length && total < 500_000) {
    if (readAscii(bytes, pos, 4) !== 'OggS') break;
    const segCount = bytes[pos + 26];
    const segTableStart = pos + 27;
    if (segTableStart + segCount > bytes.length) break;

    let bodySize = 0;
    for (let s = 0; s < segCount; s += 1) bodySize += bytes[segTableStart + s];
    const bodyStart = segTableStart + segCount;
    if (bodyStart + bodySize > bytes.length) break;

    chunks.push(bytes.subarray(bodyStart, bodyStart + bodySize));
    total += bodySize;
    pos = bodyStart + bodySize;
  }

  const combined = new Uint8Array(total);
  let cursor = 0;
  for (const c of chunks) {
    combined.set(c, cursor);
    cursor += c.length;
  }

  const vorbisSig = [0x03, 0x76, 0x6f, 0x72, 0x62, 0x69, 0x73];
  for (let i = 0; i + vorbisSig.length < combined.length; i += 1) {
    let ok = true;
    for (let j = 0; j < vorbisSig.length; j += 1) {
      if (combined[i + j] !== vorbisSig[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      parseVorbisComments(combined.subarray(i + vorbisSig.length), result);
      return result;
    }
  }

  for (let i = 0; i + 8 < combined.length; i += 1) {
    if (readAscii(combined, i, 8) === 'OpusTags') {
      parseVorbisComments(combined.subarray(i + 8), result);
      return result;
    }
  }

  return result;
}

// =========================================================================
// MP4 / M4A (`ilst` atom) Parser
// =========================================================================
function parseMP4Buffer(bytes: Uint8Array): ParsedFields {
  const result: ParsedFields = {};
  if (bytes.length < 16) return result;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const utf8 = new TextDecoder('utf-8', { fatal: false });

  const walk = (start: number, end: number, depth: number) => {
    if (depth > 8) return;
    let pos = start;
    let guard = 0;
    while (pos + 8 <= end && guard < 200) {
      guard += 1;
      let size = view.getUint32(pos, false);
      const type = readAscii(bytes, pos + 4, 4);
      let headerSize = 8;

      if (size === 1 && pos + 16 <= end) {
        size = Number(view.getBigUint64(pos + 8, false));
        headerSize = 16;
      } else if (size === 0) {
        size = end - pos;
      }
      if (size < headerSize || pos + size > end) break;

      const bodyStart = pos + headerSize;
      const bodyEnd = pos + size;

      if (type === 'moov' || type === 'udta' || type === 'ilst') {
        walk(bodyStart, bodyEnd, depth + 1);
      } else if (type === 'meta') {
        walk(bodyStart + 4, bodyEnd, depth + 1);
      } else if (
        type === '\xa9nam' ||
        type === '\xa9ART' ||
        type === '\xa9alb' ||
        type === '\xa9gen' ||
        type === '\xa9day' ||
        type === '\xa9lyr' ||
        type === 'trkn' ||
        type === 'covr'
      ) {
        let dPos = bodyStart;
        while (dPos + 8 <= bodyEnd) {
          const dSize = view.getUint32(dPos, false);
          const dType = readAscii(bytes, dPos + 4, 4);
          if (dSize < 16 || dPos + dSize > bodyEnd) break;
          if (dType === 'data') {
            const flag = view.getUint32(dPos + 8, false);
            const payload = bytes.subarray(dPos + 16, dPos + dSize);
            if (type === 'covr' && !result.coverUrl && payload.length > 64) {
              const mime = flag === 14 ? 'image/png' : 'image/jpeg';
              const asset = bytesToCoverAsset(payload, mime);
              if (asset) {
                result.coverUrl = asset.url;
                result.coverBlob = asset.blob;
              }
            } else if (type === 'trkn' && payload.length >= 4) {
              const trkView = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
              const num = trkView.getUint16(2, false);
              if (num > 0) result.trackNumber = num;
            } else if (type !== 'covr' && type !== 'trkn') {
              const rawText = stripNulls(utf8.decode(payload));
              if (rawText) {
                if (type === '\xa9nam') result.title = sanitizeText(rawText);
                else if (type === '\xa9ART') result.artist = sanitizeText(rawText);
                else if (type === '\xa9alb') result.album = sanitizeText(rawText);
                else if (type === '\xa9gen') result.genre = parseGenreValue(rawText);
                else if (type === '\xa9day') {
                  const y = parseYear(rawText);
                  if (y) result.year = y;
                } else if (type === '\xa9lyr') {
                  result.lyricsText = sanitizeLyrics(rawText);
                }
              }
            }
          }
          dPos += dSize;
        }
      }

      pos += size;
    }
  };

  walk(0, bytes.length, 0);
  return result;
}

// =========================================================================
// WAV (`RIFF`/`WAVE`) Parser
// =========================================================================
function parseWAV(bytes: Uint8Array): ParsedFields {
  const result: ParsedFields = {};
  if (
    bytes.length < 44 ||
    readAscii(bytes, 0, 4) !== 'RIFF' ||
    readAscii(bytes, 8, 4) !== 'WAVE'
  ) {
    return result;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let pos = 12;
  let guard = 0;

  while (pos + 8 <= bytes.length && guard < 120) {
    guard += 1;
    const id = readAscii(bytes, pos, 4);
    const size = view.getUint32(pos + 4, true);
    const dataStart = pos + 8;
    const dataEnd = Math.min(bytes.length, dataStart + size);

    if (id === 'fmt ' && size >= 16) {
      result.sampleRate = view.getUint32(dataStart + 4, true);
    } else if (id === 'id3 ' || id === 'ID3 ') {
      mergeFields(result, parseID3v2(bytes.subarray(dataStart, dataEnd), 0));
    } else if (id === 'LIST' && size >= 4 && readAscii(bytes, dataStart, 4) === 'INFO') {
      let iPos = dataStart + 4;
      while (iPos + 8 <= dataEnd) {
        const subId = readAscii(bytes, iPos, 4);
        const subLen = view.getUint32(iPos + 4, true);
        const subStart = iPos + 8;
        if (subStart + subLen > dataEnd) break;
        const subVal = sanitizeText(
          stripNulls(decoder.decode(bytes.subarray(subStart, subStart + subLen)))
        );
        if (subVal) {
          if (subId === 'INAM' && !result.title) result.title = subVal;
          else if (subId === 'IART' && !result.artist) result.artist = subVal;
          else if (subId === 'IPRD' && !result.album) result.album = subVal;
          else if (subId === 'IGNR' && !result.genre) result.genre = parseGenreValue(subVal);
          else if (subId === 'ICRD' && !result.year) {
            const y = parseYear(subVal);
            if (y) result.year = y;
          }
        }
        iPos = subStart + subLen + (subLen % 2);
      }
    }

    pos = dataStart + size + (size % 2);
  }

  return result;
}

// =========================================================================
// Safe Audio Duration Probe
// =========================================================================
function probeDuration(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    let settled = false;

    const done = (val: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch {
        // Ignore cleanup errors
      }
      resolve(val);
    };

    const timer = window.setTimeout(() => done(180), 3000);
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        done(Math.round(audio.duration));
      } else {
        done(180);
      }
    };
    audio.onerror = () => done(180);
    audio.src = objectUrl;
  });
}

// =========================================================================
// Public Memory-Safe API (reads only bounded header/tail slices!)
// =========================================================================
export async function extractAudioMetadata(
  file: File,
  objectUrl: string
): Promise<ExtractedAudioMetadata> {
  const format = detectFormatLabel(file);
  let parsed: ParsedFields = {};

  try {
    // 1. Read bounded head slice first (never loads full huge files into RAM)
    const headBuf = await file.slice(0, Math.min(file.size, HEAD_SLICE_BYTES)).arrayBuffer();
    let headBytes = new Uint8Array(headBuf);

    if (headBytes.length >= 10 && readAscii(headBytes, 0, 3) === 'ID3') {
      const view = new DataView(headBytes.buffer, headBytes.byteOffset, headBytes.byteLength);
      const declaredSize = 10 + readSynchsafe(view, 6);
      // If ID3 tag exceeds 2MB (e.g. high-res embedded album art), expand safely up to 8MB
      if (declaredSize > headBytes.length && declaredSize <= MAX_ID3_SLICE_BYTES) {
        const expandedBuf = await file
          .slice(0, Math.min(file.size, declaredSize))
          .arrayBuffer();
        headBytes = new Uint8Array(expandedBuf);
      }
      parsed = parseID3v2(headBytes, 0);
    } else if (headBytes.length >= 8 && readAscii(headBytes, 0, 4) === 'fLaC') {
      parsed = parseFLAC(headBytes);
    } else if (headBytes.length >= 32 && readAscii(headBytes, 0, 4) === 'OggS') {
      parsed = parseOGG(headBytes);
    } else if (headBytes.length > 12 && readAscii(headBytes, 4, 4) === 'ftyp') {
      parsed = parseMP4Buffer(headBytes);
      // Some M4A files place `moov`/`ilst` at the end of the file
      if (!parsed.title && file.size > HEAD_SLICE_BYTES) {
        const tailStart = Math.max(0, file.size - HEAD_SLICE_BYTES);
        const tailBuf = await file.slice(tailStart, file.size).arrayBuffer();
        mergeFields(parsed, parseMP4Buffer(new Uint8Array(tailBuf)));
      }
    } else if (
      headBytes.length >= 44 &&
      readAscii(headBytes, 0, 4) === 'RIFF' &&
      readAscii(headBytes, 8, 4) === 'WAVE'
    ) {
      parsed = parseWAV(headBytes);
    }

    // 2. Tiny 128-byte tail slice for ID3v1 fallback
    if (file.size >= 128 && (!parsed.title || !parsed.artist || !parsed.album)) {
      const v1Buf = await file.slice(file.size - 128, file.size).arrayBuffer();
      mergeFields(parsed, parseID3v1(new Uint8Array(v1Buf)));
    }
  } catch {
    // Gracefully fallback to filename metadata
  }

  const duration = await probeDuration(objectUrl);
  const bitrateKbps =
    duration > 0 ? Math.round((file.size * 8) / (duration * 1000)) : undefined;

  const lyricsText = parsed.lyricsText ? sanitizeLyrics(parsed.lyricsText) : '';
  let lyricsLines: LyricLine[] = [];
  if (lyricsText) {
    try {
      lyricsLines = parseLyricsInput(lyricsText);
    } catch {
      lyricsLines = [];
    }
  }

  return {
    title: parsed.title || cleanFileName(file.name),
    artist: parsed.artist || 'Artista desconocido',
    album: parsed.album || 'Importadas',
    genre: parsed.genre || 'Local',
    year: parsed.year || new Date().getFullYear(),
    trackNumber: parsed.trackNumber || 1,
    duration,
    coverUrl: parsed.coverUrl || '',
    coverBlob: parsed.coverBlob,
    lyricsText,
    lyricsLines,
    audioMeta: {
      format,
      sampleRate: parsed.sampleRate,
      bitrateKbps,
      fileSizeBytes: file.size,
      fileName: file.name,
    },
  };
}
